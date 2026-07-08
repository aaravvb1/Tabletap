import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import CustomerMenu from "./pages/CustomerMenu";
import OrderTracker from "./pages/OrderTracker";
import Kitchen from "./pages/Kitchen";
import Admin from "./pages/Admin";
import Demo from "./pages/Demo";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/demo" element={<Demo />} />
            <Route path="/menu/:token" element={<CustomerMenu />} />
            <Route path="/order/:id" element={<OrderTracker />} />
            <Route path="/kitchen" element={<Kitchen />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </AuthProvider>
    </div>
  );
}

export default App;
