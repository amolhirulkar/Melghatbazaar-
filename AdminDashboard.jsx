import React, { useEffect, useState } from "react";
import { api } from "../api/client";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => { api.overview().then(setStats); }, []);

  if (!stats) return <div className="container">Loading…</div>;

  const kpis = [
    ["Total Beneficiaries", stats.totalBeneficiaries],
    ["Approved", stats.approvedBeneficiaries],
    ["Pending", stats.pendingBeneficiaries],
    ["Products Listed", stats.totalProducts],
    ["Approved Products", stats.approvedProducts],
    ["Total Orders", stats.totalOrders],
    ["Revenue", `₹${stats.revenue}`],
  ];

  return (
    <div className="container">
      <h2>Super Admin — Overview</h2>
      <div className="kpi-grid">
        {kpis.map(([label, val]) => (
          <div key={label} className="card kpi">
            <div className="kpi-val">{val}</div>
            <div className="kpi-label">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
