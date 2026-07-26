const express = require("express");
const prisma = require("../utils/prisma");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

// GET /api/products — public marketplace browse (SRS FR-5.1); only approved, in-stock by default
router.get("/", async (req, res) => {
  const { category, search, district } = req.query;
  const where = { status: "APPROVED" };
  if (category) where.category = { nameEn: category };
  if (search) where.name = { contains: search };

  const products = await prisma.product.findMany({
    where,
    include: { category: true, vendor: { include: { beneficiary: { include: { taluka: { include: { district: true } } } } } } },
    orderBy: { createdAt: "desc" },
  });
  res.json({ total: products.length, results: products });
});

// GET /api/products/mine — seller's own listings (any status)
router.get("/mine", authenticate, authorize("SELLER", "SHG"), async (req, res) => {
  const beneficiary = await prisma.beneficiary.findUnique({ where: { userId: req.user.id }, include: { vendor: true } });
  if (!beneficiary?.vendor) return res.json({ total: 0, results: [] });
  const products = await prisma.product.findMany({ where: { vendorId: beneficiary.vendor.id }, include: { category: true } });
  res.json({ total: products.length, results: products });
});

// POST /api/products — create a listing (SRS FR-4.1); requires an approved vendor profile
router.post("/", authenticate, authorize("SELLER", "SHG"), async (req, res) => {
  const { categoryId, name, description, price, stock, gstRate } = req.body;

  const beneficiary = await prisma.beneficiary.findUnique({ where: { userId: req.user.id }, include: { vendor: true } });
  if (!beneficiary?.vendor) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Create a vendor profile first" } });
  }
  if (beneficiary.vendor.kycStatus !== "APPROVED") {
    return res.status(403).json({ error: { code: "KYC_PENDING", message: "Vendor KYC must be approved before listing products" } });
  }
  if (!name || !price) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "name and price are required" } });
  }

  const product = await prisma.product.create({
    data: {
      vendorId: beneficiary.vendor.id,
      categoryId: Number(categoryId),
      name,
      description,
      price: Number(price),
      stock: Number(stock) || 0,
      gstRate: Number(gstRate) || 0,
      barcode: `MB-${Date.now()}`, // placeholder; replace with a real GS1-compatible generator (SRS FR-4.2)
    },
  });
  res.status(201).json(product);
});

// PUT /api/products/:id — seller updates own product (price/stock/etc.)
router.put("/:id", authenticate, authorize("SELLER", "SHG"), async (req, res) => {
  const beneficiary = await prisma.beneficiary.findUnique({ where: { userId: req.user.id }, include: { vendor: true } });
  const product = await prisma.product.findUnique({ where: { id: Number(req.params.id) } });
  if (!product || !beneficiary?.vendor || product.vendorId !== beneficiary.vendor.id) {
    return res.status(404).json({ error: { code: "NOT_FOUND", message: "Product not found" } });
  }
  const { name, description, price, stock, gstRate } = req.body;
  const updated = await prisma.product.update({
    where: { id: product.id },
    data: {
      name: name ?? product.name,
      description: description ?? product.description,
      price: price !== undefined ? Number(price) : product.price,
      stock: stock !== undefined ? Number(stock) : product.stock,
      gstRate: gstRate !== undefined ? Number(gstRate) : product.gstRate,
      status: "PENDING", // re-approval required after edits (SRS FR-4.3)
    },
  });
  res.json(updated);
});

// PUT /api/products/:id/approve — District Coordinator approves/rejects a listing (SRS FR-4.3)
router.put("/:id/approve", authenticate, authorize("DISTRICT_COORDINATOR"), async (req, res) => {
  const { status } = req.body;
  if (!["APPROVED", "REJECTED"].includes(status)) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "status must be APPROVED or REJECTED" } });
  }
  try {
    const product = await prisma.product.update({ where: { id: Number(req.params.id) }, data: { status } });
    res.json(product);
  } catch {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Product not found" } });
  }
});

// GET /api/categories — public reference data
router.get("/categories/all", async (req, res) => {
  const categories = await prisma.productCategory.findMany();
  res.json(categories);
});

module.exports = router;
