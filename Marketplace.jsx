import React, { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../api/AuthContext";

export default function Marketplace() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.listProducts().then((r) => setProducts(r.results)).finally(() => setLoading(false));
  }, []);

  function addToCart(p) {
    setCart((c) => {
      const existing = c.find((i) => i.productId === p.id);
      if (existing) return c.map((i) => (i.productId === p.id ? { ...i, quantity: i.quantity + 1 } : i));
      return [...c, { productId: p.id, name: p.name, price: p.price, quantity: 1 }];
    });
  }

  async function checkout() {
    setMessage("");
    if (!user) { setMessage("Checkout करण्यासाठी आधी login करा."); return; }
    if (user.role !== "CUSTOMER") { setMessage("फक्त Customer खाते खरेदी करू शकते."); return; }
    try {
      const order = await api.placeOrder(cart.map(({ productId, quantity }) => ({ productId, quantity })));
      setCart([]);
      setMessage(`ऑर्डर यशस्वी! Order #${order.id}`);
    } catch (err) {
      setMessage(err.message);
    }
  }

  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <div className="container">
      <h2>Marketplace</h2>
      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="grid">
          {products.map((p) => (
            <div key={p.id} className="card">
              <div style={{ fontWeight: 700 }}>{p.name}</div>
              <div style={{ fontSize: 12.5, color: "#777", margin: "4px 0" }}>{p.category?.nameEn} · stock {p.stock}</div>
              <div style={{ fontWeight: 700, color: "#B5502C" }}>₹{p.price}</div>
              <button className="btn wide" style={{ marginTop: 8 }} onClick={() => addToCart(p)}>Add to cart</button>
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ marginTop: 24 }}>
        <h3>Cart</h3>
        {cart.length === 0 ? <p>रिकामी आहे.</p> : (
          <>
            {cart.map((i) => (
              <div key={i.productId} style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, padding: "4px 0" }}>
                <span>{i.name} x{i.quantity}</span><span>₹{i.price * i.quantity}</span>
              </div>
            ))}
            <div style={{ fontWeight: 700, textAlign: "right", margin: "8px 0" }}>एकूण: ₹{total}</div>
            <button className="btn wide" onClick={checkout}>Checkout</button>
          </>
        )}
        {message && <p className="error-text">{message}</p>}
      </div>
    </div>
  );
}
