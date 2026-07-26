import React from "react";
import { Routes, Route, NavLink, Navigate } from "react-router-dom";
import { useAuth } from "./api/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Marketplace from "./pages/Marketplace";
import SellerDashboard from "./pages/SellerDashboard";
import CoordinatorDashboard from "./pages/CoordinatorDashboard";
import AdminDashboard from "./pages/AdminDashboard";

function RequireRole({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <div className="container">या पानासाठी परवानगी नाही (role: {user.role}).</div>;
  return children;
}

export default function App() {
  const { user, logout } = useAuth();

  return (
    <div>
      <nav className="topbar">
        <NavLink to="/" end>Marketplace</NavLink>
        {(user?.role === "SELLER" || user?.role === "SHG") && <NavLink to="/seller">Seller</NavLink>}
        {user?.role === "DISTRICT_COORDINATOR" && <NavLink to="/coordinator">Coordinator</NavLink>}
        {(user?.role === "SUPER_ADMIN" || user?.role === "TRIBAL_DEPT_ADMIN") && <NavLink to="/admin">Admin</NavLink>}
        <span className="spacer" />
        {user ? (
          <>
            <span>{user.name} ({user.role})</span>
            <button className="btn" onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </nav>

      <Routes>
        <Route path="/" element={<Marketplace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/seller" element={<RequireRole roles={["SELLER", "SHG"]}><SellerDashboard /></RequireRole>} />
        <Route path="/coordinator" element={<RequireRole roles={["DISTRICT_COORDINATOR"]}><CoordinatorDashboard /></RequireRole>} />
        <Route path="/admin" element={<RequireRole roles={["SUPER_ADMIN", "TRIBAL_DEPT_ADMIN"]}><AdminDashboard /></RequireRole>} />
      </Routes>
    </div>
  );
}
