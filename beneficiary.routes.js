const express = require("express");
const prisma = require("../utils/prisma");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

// POST /api/beneficiaries — self-registration by a logged-in SELLER/SHG user
// (SRS FR-2.1). A Field Coordinator can also register on behalf of a
// beneficiary by passing userId explicitly (left as an extension point).
router.post("/", authenticate, authorize("SELLER", "SHG", "FIELD_COORDINATOR"), async (req, res) => {
  try {
    const { type, village, talukaId, aadhaarMasked, geoLat, geoLng, userId } = req.body;
    const targetUserId = req.user.role === "FIELD_COORDINATOR" && userId ? userId : req.user.id;

    const existing = await prisma.beneficiary.findUnique({ where: { userId: targetUserId } });
    if (existing) {
      return res.status(409).json({ error: { code: "VALIDATION_ERROR", message: "Beneficiary profile already exists for this user" } });
    }

    const beneficiary = await prisma.beneficiary.create({
      data: { userId: targetUserId, type, village, talukaId, aadhaarMasked, geoLat, geoLng },
    });
    res.status(201).json(beneficiary);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { code: "SERVER_ERROR", message: "Could not create beneficiary" } });
  }
});

// GET /api/beneficiaries — list/search (SRS FR: District Coordinator / Super Admin / M&E)
router.get("/", authenticate, authorize("SUPER_ADMIN", "TRIBAL_DEPT_ADMIN", "DISTRICT_COORDINATOR", "MONITORING"), async (req, res) => {
  const { status, district } = req.query;
  const where = {};
  if (status) where.kycStatus = status;
  if (district) where.taluka = { district: { name: district } };

  const list = await prisma.beneficiary.findMany({
    where,
    include: { user: { select: { name: true, email: true, phone: true } }, taluka: { include: { district: true } } },
    orderBy: { registeredOn: "desc" },
  });
  res.json({ total: list.length, results: list });
});

// GET /api/beneficiaries/me — current user's own beneficiary profile
router.get("/me", authenticate, async (req, res) => {
  const beneficiary = await prisma.beneficiary.findUnique({
    where: { userId: req.user.id },
    include: { vendor: true, taluka: { include: { district: true } } },
  });
  if (!beneficiary) return res.status(404).json({ error: { code: "NOT_FOUND", message: "No beneficiary profile found" } });
  res.json(beneficiary);
});

// PUT /api/beneficiaries/:id/kyc/verify — approve/reject (SRS FR-2.4)
router.put("/:id/kyc/verify", authenticate, authorize("DISTRICT_COORDINATOR", "TRIBAL_DEPT_ADMIN"), async (req, res) => {
  const { status } = req.body; // "APPROVED" | "REJECTED"
  if (!["APPROVED", "REJECTED"].includes(status)) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "status must be APPROVED or REJECTED" } });
  }
  try {
    const beneficiary = await prisma.beneficiary.update({
      where: { id: Number(req.params.id) },
      data: { kycStatus: status },
    });
    res.json(beneficiary);
  } catch (err) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Beneficiary not found" } });
  }
});

module.exports = router;
