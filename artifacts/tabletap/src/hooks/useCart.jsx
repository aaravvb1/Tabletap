import { useMemo } from "react";
import { api } from "../lib/api";

export function useCart(menu) {
  // Cart state is intentionally lifted to the parent (URL-independent).
  // This hook offers pure helpers over an id→qty map.
  const helpers = useMemo(() => ({
    inc: (setCart) => (id) => setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 })),
    dec: (setCart) => (id) => setCart((c) => {
      const nextQty = (c[id] || 0) - 1;
      const next = { ...c };
      if (nextQty <= 0) delete next[id]; else next[id] = nextQty;
      return next;
    }),
    itemsOf: (cart) => Object.entries(cart)
      .map(([id, qty]) => ({ item: menu.find((m) => m.id === id), qty }))
      .filter((c) => c.item && c.qty > 0),
  }), [menu]);
  return helpers;
}

export async function placeOrderApi({ tableToken, cartItems, name, phone, payment }) {
  const items = cartItems.map(({ item, qty }) => ({
    menu_item_id: item.id,
    name: item.name,
    name_hi: item.name_hi || "",
    price: item.price,
    quantity: qty,
    modifiers: [],
    is_veg: item.is_veg,
  }));
  const { data } = await api.post("/orders", {
    table_token: tableToken,
    items,
    customer_phone: phone,
    customer_name: name,
    payment_method: payment,
  });
  return data;
}
