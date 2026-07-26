import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../api/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      nav("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 380 }}>
      <div className="card">
        <h2>Login</h2>
        {error && <div className="error-text">{error}</div>}
        <form onSubmit={submit}>
          <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className="btn wide" type="submit">Login</button>
        </form>
        <p style={{ fontSize: 12.5, color: "#777", marginTop: 12 }}>
          Default seeded admin: admin@melghatbazaar.in / ChangeMe@123 (change immediately)
        </p>
      </div>
    </div>
  );
}
