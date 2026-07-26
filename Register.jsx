import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../api/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", role: "CUSTOMER" });
  const [error, setError] = useState("");

  function update(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      await register(form);
      nav("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 400 }}>
      <div className="card">
        <h2>Register</h2>
        {error && <div className="error-text">{error}</div>}
        <form onSubmit={submit}>
          <input className="input" placeholder="Full name" value={form.name} onChange={(e) => update("name", e.target.value)} required />
          <input className="input" type="email" placeholder="Email" value={form.email} onChange={(e) => update("email", e.target.value)} required />
          <input className="input" placeholder="Phone" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
          <input className="input" type="password" placeholder="Password" value={form.password} onChange={(e) => update("password", e.target.value)} required />
          <select className="input" value={form.role} onChange={(e) => update("role", e.target.value)}>
            <option value="CUSTOMER">Customer (buyer)</option>
            <option value="SELLER">Seller / Artisan</option>
            <option value="SHG">SHG</option>
          </select>
          <button className="btn wide" type="submit">Create account</button>
        </form>
        <p style={{ fontSize: 12, color: "#777", marginTop: 10 }}>
          Staff roles (District Coordinator, Super Admin, etc.) are created by a Super Admin, not via self-registration.
        </p>
      </div>
    </div>
  );
}
