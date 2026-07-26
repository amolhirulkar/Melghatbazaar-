const express = require("express");
const prisma = require("../utils/prisma");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

// POST /api/vendors — create a vendor (selling) profile for an approved beneficiary (SRS FR-3.1)
router.post("/", authenticate, authorize("SELLER", "SHG"), async (req, res) => {
  const { businessName, gstNumber, bankAccountRef } = req.body;

  const beneficiary = await prisma.beneficiary.findUnique({ where: { userId: req.user.id } });
  if (!beneficiary) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Register as a beneficiary first" } });
  }
  if (beneficiary.kycStatus !== "APPROVED") {
    return res.status(403).json({ error: { code: "KYC_PENDING", message: "Beneficiary KYC must be approved before creating a vendor profile" } });
  }

  const existing = await prisma.vendor.findUnique({ where: { beneficiaryId: beneficiary.id } });
  if (existing) return res.status(409).json({ error: { code: "VALIDATION_ERROR", message: "Vendor profile already exists" } });

  const vendor = await prisma.vendor.create({
    data: { beneficiaryId: beneficiary.id, businessName, gstNumber, bankAccountRef },
  });
  res.status(201).json(vendor);
});

// PUT /api/vendors/:id/verify — District Coordinator / Tribal Dept approves vendor KYC (SRS FR-3.3 gate)
router.put("/:id/verify", authenticate, authorize("DISTRICT_COORDINATOR", "TRIBAL_DEPT_ADMIN"), async (req, res) => {
  const { status } = req.body;
  if (!["APPROVED", "REJECTED"].includes(status)) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "status must be APPROVED or REJECTED" } });
  }
  try {
    const vendor = await prisma.vendor.update({ where: { id: Number(req.params.id) }, data: { kycStatus: status } });
    res.json(vendor);
  } catch {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Vendor not found" } });
  }
});

module.exports = router;
