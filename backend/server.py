from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import logging
import uuid
import secrets
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# =========================================
# Mongo setup
# =========================================
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(
    mongo_url,
    tlsAllowInvalidCertificates=True,
    serverSelectionTimeoutMS=10000,
)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="TableTap QR API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO,
                    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("tabletap")

JWT_ALGORITHM = "HS256"


# =========================================
# Auth helpers (JWT + bcrypt) — per playbook
# =========================================
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=12),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def create_table_token(restaurant_id: str, table_id: str) -> str:
    """Signed table QR token. Long-lived, cryptographically signed."""
    payload = {
        "rid": restaurant_id,
        "tid": table_id,
        "type": "table",
        "iat": datetime.now(timezone.utc).timestamp(),
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def decode_table_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "table":
            raise HTTPException(status_code=400, detail="Invalid table token")
        return payload
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=400, detail="Invalid or tampered QR token")


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user.pop("_id", None)
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def require_role(user: dict, roles: List[str]):
    if user.get("role") not in roles:
        raise HTTPException(status_code=403, detail="Insufficient permissions")


# =========================================
# Pydantic models
# =========================================
class LoginBody(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: str


class MenuItemBase(BaseModel):
    name: str
    name_hi: Optional[str] = ""
    description: Optional[str] = ""
    price: float
    category: str
    is_veg: bool = True
    spice_level: int = Field(default=1, ge=0, le=3)
    in_stock: bool = True
    is_featured: bool = False
    image_url: Optional[str] = ""


class MenuItem(MenuItemBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class MenuItemUpdate(BaseModel):
    name: Optional[str] = None
    name_hi: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    is_veg: Optional[bool] = None
    spice_level: Optional[int] = None
    in_stock: Optional[bool] = None
    is_featured: Optional[bool] = None
    image_url: Optional[str] = None


class TableCreate(BaseModel):
    table_number: str


class TableOut(BaseModel):
    id: str
    table_number: str
    qr_token: str
    created_at: datetime


class OrderItem(BaseModel):
    menu_item_id: str
    name: str
    name_hi: Optional[str] = ""
    price: float
    quantity: int
    modifiers: List[str] = []
    is_veg: bool = True


class OrderCreate(BaseModel):
    table_token: str
    items: List[OrderItem]
    customer_phone: str
    customer_name: Optional[str] = ""
    payment_method: Literal["upi", "cash"] = "upi"


class OrderStatusUpdate(BaseModel):
    status: Literal["accepted", "preparing", "ready", "completed", "cancelled"]


# =========================================
# Startup: indexes + seed
# =========================================
DEFAULT_RESTAURANT_ID = "default-restaurant"

SEED_MENU = [
    {"name": "Paneer Butter Masala", "name_hi": "पनीर बटर मसाला", "description": "Cottage cheese cubes in rich creamy tomato-butter gravy", "price": 240, "category": "Main Course", "is_veg": True, "spice_level": 2, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&h=400&fit=crop"},
    {"name": "Chicken Tikka Masala", "name_hi": "चिकन टिक्का मसाला", "description": "Char-grilled chicken simmered in creamy spiced tomato sauce", "price": 320, "category": "Main Course", "is_veg": False, "spice_level": 3, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&h=400&fit=crop"},
    {"name": "Chicken Biryani", "name_hi": "चिकन बिरयानी", "description": "Fragrant basmati layered with spiced chicken, saffron & fried onions", "price": 280, "category": "Biryani & Rice", "is_veg": False, "spice_level": 3, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600&h=400&fit=crop"},
    {"name": "Veg Dum Biryani", "name_hi": "वेज दम बिरयानी", "description": "Aromatic basmati slow-cooked with mixed vegetables in a sealed clay handi", "price": 220, "category": "Biryani & Rice", "is_veg": True, "spice_level": 2, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1642821373181-696a54913e93?w=600&h=400&fit=crop"},
    {"name": "Masala Dosa", "name_hi": "मसाला डोसा", "description": "Crispy South Indian rice crepe stuffed with spiced potato, served with chutneys & sambar", "price": 140, "category": "South Indian", "is_veg": True, "spice_level": 1, "is_featured": False, "image_url": "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&h=400&fit=crop"},
    {"name": "Vegetable Samosa", "name_hi": "समोसा", "description": "Crispy golden triangles stuffed with spiced potato & peas, served with mint chutney", "price": 60, "category": "Starters", "is_veg": True, "spice_level": 1, "is_featured": False, "image_url": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&h=400&fit=crop"},
]


@app.on_event("startup")
async def on_startup():
    try:
        await db.users.create_index("email", unique=True)
        await db.menu_items.create_index("id", unique=True)
        await db.tables.create_index("id", unique=True)
        await db.tables.create_index("table_number", unique=True)
        await db.orders.create_index("id", unique=True)
        await db.orders.create_index("status")
    except Exception as e:
        logger.warning(f"DB index creation failed (will retry on first request): {e}")
        return

    # Seed admin
    admin_email = os.environ["ADMIN_EMAIL"].lower()
    admin_password = os.environ["ADMIN_PASSWORD"]
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Restaurant Owner",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin user")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}},
        )

    # Seed kitchen user
    kitchen_email = os.environ.get("KITCHEN_EMAIL", "kitchen@tabletap.in").lower()
    kitchen_password = os.environ.get("KITCHEN_PASSWORD", "kitchen123")
    existing_kitchen = await db.users.find_one({"role": "kitchen"})
    if not existing_kitchen:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": kitchen_email,
            "password_hash": hash_password(kitchen_password),
            "name": "Kitchen Staff",
            "role": "kitchen",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded kitchen user")
    else:
        # Update email and/or password if env vars changed
        await db.users.update_one(
            {"role": "kitchen"},
            {"$set": {
                "email": kitchen_email,
                "password_hash": hash_password(kitchen_password),
            }},
        )
        logger.info("Updated kitchen user credentials")

    # Seed menu — always resync to the curated Indian dishes with correct images
    seed_names = {m["name"] for m in SEED_MENU}
    # Remove any legacy items not in the curated seed list (they may have stale/wrong images)
    legacy_names = {"Butter Naan", "Veg Biryani", "Masala Chai", "Gulab Jamun"}
    await db.menu_items.delete_many({"name": {"$in": list(legacy_names)}})
    await db.menu_items.delete_many({"name": {"$nin": list(seed_names)}, "is_seeded": True})
    for m in SEED_MENU:
        item = MenuItem(**m)
        doc = item.model_dump()
        doc["created_at"] = doc["created_at"].isoformat()
        doc["is_seeded"] = True
        existing = await db.menu_items.find_one({"name": m["name"]})
        if existing:
            # Keep stock/featured toggled by user but sync image + price + description
            await db.menu_items.update_one(
                {"id": existing["id"]},
                {"$set": {
                    "image_url": m["image_url"],
                    "description": m["description"],
                    "name_hi": m["name_hi"],
                    "category": m["category"],
                    "is_veg": m["is_veg"],
                    "spice_level": m["spice_level"],
                    "is_featured": m["is_featured"],
                    "is_seeded": True,
                }},
            )
        else:
            await db.menu_items.insert_one(doc)
    logger.info("Menu synced (%d curated items)", len(SEED_MENU))

    # Seed a few tables if none
    if await db.tables.count_documents({}) == 0:
        for i in range(1, 6):
            table_id = str(uuid.uuid4())
            token = create_table_token(DEFAULT_RESTAURANT_ID, table_id)
            await db.tables.insert_one({
                "id": table_id,
                "table_number": f"T{i}",
                "qr_token": token,
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
        logger.info("Seeded 5 tables")


# =========================================
# Auth routes
# =========================================
def _set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=60 * 60 * 12,
        path="/",
    )


def _format_user(u: dict) -> dict:
    return {"id": u["id"], "email": u["email"], "name": u["name"], "role": u["role"]}


@api_router.post("/auth/login")
async def login(body: LoginBody, response: Response):
    email = body.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"], user["role"])
    _set_auth_cookie(response, token)
    return {"user": _format_user(user), "access_token": token}


@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return _format_user(user)


# =========================================
# Public: menu by table token
# =========================================
@api_router.get("/public/table/{token}")
async def get_table_menu(token: str):
    payload = decode_table_token(token)
    table = await db.tables.find_one({"id": payload["tid"]}, {"_id": 0})
    if not table:
        raise HTTPException(status_code=404, detail="Table not found")
    items = await db.menu_items.find({}, {"_id": 0}).to_list(1000)
    return {"table": table, "menu": items}


@api_router.get("/public/demo-table")
async def public_demo_table():
    """Returns the QR token for the first table so the landing demo works."""
    table = await db.tables.find_one({}, {"_id": 0}, sort=[("table_number", 1)])
    if not table:
        raise HTTPException(status_code=404, detail="No tables configured")
    return {"table_number": table["table_number"], "qr_token": table["qr_token"]}


@api_router.get("/public/featured")
async def public_featured():
    items = await db.menu_items.find({"is_featured": True, "in_stock": True}, {"_id": 0}).to_list(20)
    return items


@api_router.get("/public/menu")
async def public_menu():
    """Fallback public menu (used for demo landing)."""
    items = await db.menu_items.find({}, {"_id": 0}).to_list(1000)
    return items


# =========================================
# Menu (admin) CRUD
# =========================================
@api_router.get("/menu")
async def list_menu(user: dict = Depends(get_current_user)):
    await require_role(user, ["admin", "kitchen"])
    return await db.menu_items.find({}, {"_id": 0}).to_list(1000)


@api_router.post("/menu")
async def create_menu_item(item: MenuItemBase, user: dict = Depends(get_current_user)):
    await require_role(user, ["admin"])
    obj = MenuItem(**item.model_dump())
    doc = obj.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.menu_items.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.put("/menu/{item_id}")
async def update_menu_item(item_id: str, patch: MenuItemUpdate, user: dict = Depends(get_current_user)):
    await require_role(user, ["admin"])
    updates = {k: v for k, v in patch.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    res = await db.menu_items.update_one({"id": item_id}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    doc = await db.menu_items.find_one({"id": item_id}, {"_id": 0})
    return doc


@api_router.delete("/menu/{item_id}")
async def delete_menu_item(item_id: str, user: dict = Depends(get_current_user)):
    await require_role(user, ["admin"])
    res = await db.menu_items.delete_one({"id": item_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"ok": True}


# =========================================
# Tables (admin)
# =========================================
@api_router.get("/tables")
async def list_tables(user: dict = Depends(get_current_user)):
    await require_role(user, ["admin"])
    return await db.tables.find({}, {"_id": 0}).to_list(1000)


@api_router.post("/tables")
async def create_table(body: TableCreate, user: dict = Depends(get_current_user)):
    await require_role(user, ["admin"])
    if await db.tables.find_one({"table_number": body.table_number}):
        raise HTTPException(status_code=400, detail="Table number already exists")
    tid = str(uuid.uuid4())
    token = create_table_token(DEFAULT_RESTAURANT_ID, tid)
    doc = {
        "id": tid,
        "table_number": body.table_number,
        "qr_token": token,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.tables.insert_one(doc)
    return doc


@api_router.delete("/tables/{table_id}")
async def delete_table(table_id: str, user: dict = Depends(get_current_user)):
    await require_role(user, ["admin"])
    res = await db.tables.delete_one({"id": table_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Table not found")
    return {"ok": True}


# =========================================
# Orders
# =========================================
@api_router.post("/orders")
async def place_order(body: OrderCreate):
    """Public endpoint used by customer PWA after verifying signed table token."""
    payload = decode_table_token(body.table_token)
    table = await db.tables.find_one({"id": payload["tid"]}, {"_id": 0})
    if not table:
        raise HTTPException(status_code=404, detail="Table not found")
    if not body.items:
        raise HTTPException(status_code=400, detail="Order must contain items")
    total = sum(i.price * i.quantity for i in body.items)
    now = datetime.now(timezone.utc).isoformat()
    order = {
        "id": str(uuid.uuid4()),
        "table_id": table["id"],
        "table_number": table["table_number"],
        "items": [i.model_dump() for i in body.items],
        "customer_phone": body.customer_phone,
        "customer_name": body.customer_name or "",
        "payment_method": body.payment_method,
        "status": "accepted",
        "total": round(total, 2),
        "created_at": now,
        "status_updated_at": now,
    }
    await db.orders.insert_one(order)
    order.pop("_id", None)
    return order


@api_router.get("/orders/active")
async def active_orders(user: dict = Depends(get_current_user)):
    """KDS: all not-yet-completed orders."""
    await require_role(user, ["admin", "kitchen"])
    orders = await db.orders.find(
        {"status": {"$in": ["accepted", "preparing", "ready"]}},
        {"_id": 0},
    ).sort("created_at", 1).to_list(500)
    return orders


@api_router.get("/orders")
async def list_orders(user: dict = Depends(get_current_user)):
    await require_role(user, ["admin"])
    orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return orders


@api_router.get("/orders/{order_id}")
async def get_order(order_id: str):
    """Public order tracking by id (customer can poll their order)."""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@api_router.patch("/orders/{order_id}/status")
async def update_order_status(order_id: str, body: OrderStatusUpdate,
                              user: dict = Depends(get_current_user)):
    await require_role(user, ["admin", "kitchen"])
    res = await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "status": body.status,
            "status_updated_at": datetime.now(timezone.utc).isoformat(),
        }},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    return await db.orders.find_one({"id": order_id}, {"_id": 0})


# =========================================
# Analytics
# =========================================
@api_router.get("/analytics/daily")
async def daily_analytics(user: dict = Depends(get_current_user)):
    await require_role(user, ["admin"])
    today = datetime.now(timezone.utc).date().isoformat()
    all_orders = await db.orders.find({}, {"_id": 0}).to_list(2000)
    today_orders = [o for o in all_orders if o["created_at"].startswith(today)]
    completed = [o for o in today_orders if o["status"] == "completed"]
    # Gross sales include all placed orders that haven't been cancelled
    billable = [o for o in today_orders if o["status"] != "cancelled"]
    upi_total = sum(o["total"] for o in billable if o["payment_method"] == "upi")
    cash_total = sum(o["total"] for o in billable if o["payment_method"] == "cash")
    return {
        "date": today,
        "total_orders": len(today_orders),
        "completed_orders": len(completed),
        "active_orders": len([o for o in today_orders if o["status"] in ("accepted", "preparing", "ready")]),
        "gross_sales": round(upi_total + cash_total, 2),
        "upi_sales": round(upi_total, 2),
        "cash_sales": round(cash_total, 2),
        "recent_orders": sorted(today_orders, key=lambda o: o["created_at"], reverse=True)[:10],
    }


@api_router.get("/")
async def root():
    return {"app": "TableTap QR", "status": "ok"}


# CORS
app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
