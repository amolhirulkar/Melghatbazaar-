const express = require("express");
const prisma = require("../utils/prisma");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

// GET /api/analytics/overview — system-wide KPIs (SRS FR-12.1, Super Admin dashboard)
router.get("/overview", authenticate, authorize("SUPER_ADMIN", "TRIBAL_DEPT_ADMIN"), async (req, res) => {
  const [totalBeneficiaries, approvedBeneficiaries, totalProducts, approvedProducts, totalOrders, orders] = await Promise.all([
    prisma.beneficiary.count(),
    prisma.beneficiary.count({ where: { kycStatus: "APPROVED" } }),
    prisma.product.count(),
    prisma.product.count({ where: { status: "APPROVED" } }),
    prisma.order.count(),
    prisma.order.findMany({ select: { totalAmount: true } }),
  ]);

  const revenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  res.json({
    totalBeneficiaries,
    approvedBeneficiaries,
    pendingBeneficiaries: totalBeneficiaries - approvedBeneficiaries,
    totalProducts,
    approvedProducts,
    totalOrders,
    revenue,
  });
});

module.exports = router;
