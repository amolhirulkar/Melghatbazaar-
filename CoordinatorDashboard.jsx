import React, { useEffect, useState } from "react";
import { api } from "../api/client";

export default function CoordinatorDashboard() {
  const [pending, setPending] = useState([]);

  function load() {
    api.listBeneficiaries("?status=PENDING").then((r) => setPending(r.results));
  }
  useEffect(load, []);

  async function decide(id, status) {
    await api.verifyBeneficiary(id, status);
    load();
  }

  return (
    <div className="container">
      <h2>District Coordinator — Approval Queue</h2>
      <div className="card">
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Village</th><th>Action</th></tr></thead>
          <tbody>
            {pending.map((b) => (
              <tr key={b.id}>
                <td>{b.user?.name}</td>
                <td>{b.type}</td>
                <td>{b.village}</td>
                <td>
                  <button className="btn" style={{ marginRight: 6 }} onClick={() => decide(b.id, "APPROVED")}>Approve</button>
                  <button className="btn" style={{ background: "#B5502C" }} onClick={() => decide(b.id, "REJECTED")}>Reject</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {pending.length === 0 && <p>प्रलंबित नोंदणी नाही.</p>}
      </div>
      <p style={{ fontSize: 12.5, color: "#777" }}>
        Note: this starter view covers beneficiary KYC approval. Extend it with vendor and product approval queues
        using the same pattern (see /api/vendors/:id/verify and /api/products/:id/approve in the API documentation).
      </p>
    </div>
  );
}
