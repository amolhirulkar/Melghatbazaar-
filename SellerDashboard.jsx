import React, { useEffect, useState } from "react";
import { api } from "../api/client";

export default function SellerDashboard() {
  const [beneficiary, setBeneficiary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [regForm, setRegForm] = useState({ type: "SHG", village: "" });
  const [vendorForm, setVendorForm] = useState({ businessName: "" });
  const [prodForm, setProdForm] = useState({ name: "", categoryId: "", price: "", stock: "" });

  async function loadAll() {
    api.categories().then(setCategories);
    api.myProducts().then((r) => setProducts(r.results)).catch(() => {});
    api.sellerOrders().then((r) => setOrders(r.results)).catch(() => {});
    try {
      const b = await api.myBeneficiary();
      setBeneficiary(b);
    } catch {
      setBeneficiary(null);
    }
  }

  useEffect(() => { loadAll(); }, []);

  async function submitRegistration(e) {
    e.preventDefault();
    setError("");
    try {
      const b = await api.registerBeneficiary(regForm);
      setBeneficiary(b);
    } catch (err) { setError(err.message); }
  }

  async function submitVendor(e) {
    e.preventDefault();
    setError("");
    try {
      await api.createVendor(vendorForm);
      loadAll();
    } catch (err) { setError(err.message); }
  }

  async function submitProduct(e) {
    e.preventDefault();
    setError("");
    try {
      await api.createProduct(prodForm);
      setProdForm({ name: "", categoryId: "", price: "", stock: "" });
      loadAll();
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="container">
      <h2>Seller Dashboard</h2>
      {error && <div className="error-text">{error}</div>}

      {!beneficiary ? (
        <div className="card">
          <h3>Step 1 — Register as a beneficiary</h3>
          <form onSubmit={submitRegistration}>
            <select className="input" value={regForm.type} onChange={(e) => setRegForm({ ...regForm, type: e.target.value })}>
              <option value="SHG">SHG</option>
              <option value="Artisan">Artisan</option>
              <option value="ForestProduceCollector">Forest Produce Collector</option>
              <option value="Farmer">Farmer</option>
              <option value="RuralStartup">Rural Startup</option>
            </select>
            <input className="input" placeholder="Village" value={regForm.village} onChange={(e) => setRegForm({ ...regForm, village: e.target.value })} required />
            <button className="btn wide" type="submit">Register</button>
          </form>
        </div>
      ) : beneficiary.kycStatus !== "APPROVED" ? (
        <div className="card">
          <h3>KYC status: <span className={`pill ${beneficiary.kycStatus}`}>{beneficiary.kycStatus}</span></h3>
          <p>District Coordinator कडून approval ची प्रतीक्षा करा.</p>
        </div>
      ) : !beneficiary.vendor ? (
        <div className="card">
          <h3>Step 2 — Create your vendor/business profile</h3>
          <form onSubmit={submitVendor}>
            <input className="input" placeholder="Business / group name" value={vendorForm.businessName} onChange={(e) => setVendorForm({ businessName: e.target.value })} required />
            <button className="btn wide" type="submit">Create vendor profile</button>
          </form>
        </div>
      ) : beneficiary.vendor.kycStatus !== "APPROVED" ? (
        <div className="card">
          <h3>Vendor status: <span className={`pill ${beneficiary.vendor.kycStatus}`}>{beneficiary.vendor.kycStatus}</span></h3>
          <p>District Coordinator कडून vendor approval ची प्रतीक्षा करा.</p>
        </div>
      ) : (
        <div className="card">
          <h3>Step 3 — List a product</h3>
          <form onSubmit={submitProduct}>
            <input className="input" placeholder="Product name" value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} required />
            <select className="input" value={prodForm.categoryId} onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })} required>
              <option value="">Select category…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
            </select>
            <input className="input" type="number" placeholder="Price (₹)" value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })} required />
            <input className="input" type="number" placeholder="Stock" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })} required />
            <button className="btn wide" type="submit">Submit for approval</button>
          </form>
        </div>
      )}

      <div className="card">
        <h3>My Products</h3>
        <table>
          <thead><tr><th>Name</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}><td>{p.name}</td><td>₹{p.price}</td><td>{p.stock}</td><td><span className={`pill ${p.status}`}>{p.status}</span></td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Orders containing my products</h3>
        <table>
          <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}><td>#{o.id}</td><td>{o.customer?.name}</td><td>₹{o.totalAmount}</td><td><span className="pill">{o.status}</span></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
