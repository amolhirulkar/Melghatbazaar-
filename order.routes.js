const express = require("express");
const prisma = require("../utils/prisma");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

// POST /api/orders — checkout (SRS FR-5.2). body: { items: [{ productId, quantity }] }
// NOTE: this is a simplified order flow without a real payment-gateway
// integration. Wire /api/payments/initiate + /api/payments/webhook (see
// the API documentation) before relying on this in production — funds
// should not be considered received until the gateway confirms payment.
router.post("/", authenticate, authorize("CUSTOMER"), async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "items[] is required" } });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      let total = 0;
      const orderItemsData = [];

      for (const { productId, quantity } of items) {
        const product = await tx.product.findUnique({ where: { id: Number(productId) } });
        if (!product || product.status !== "APPROVED") {
          throw new Error(`Product ${productId} is not available`);
        }
        if (product.stock < quantity) {
          throw new Error(`Insufficient stock for product ${productId}`);
        }
        total += product.price * quantity;
        orderItemsData.push({ productId: product.id, quantity, unitPrice: product.price });

        await tx.product.update({ where: { id: product.id }, data: { stock: product.stock - quantity } });
      }

      const order = await tx.order.create({
        data: {
          customerId: req.user.id,
          totalAmount: total,
          items: { create: orderItemsData },
        },
        include: { items: { include: { product: true } } },
      });

      return order;
    });

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: err.message || "Could not place order" } });
  }
});

// GET /api/orders/mine — customer's own orders (SRS FR-5.5)
router.get("/mine", authenticate, authorize("CUSTOMER"), async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { customerId: req.user.id },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json({ total: orders.length, results: orders });
});

// GET /api/orders/seller — orders containing the logged-in seller's products
router.get("/seller", authenticate, authorize("SELLER", "SHG"), async (req, res) => {
  const beneficiary = await prisma.beneficiary.findUnique({ where: { userId: req.user.id }, include: { vendor: true } });
  if (!beneficiary?.vendor) return res.json({ total: 0, results: [] });

  const orders = await prisma.order.findMany({
    where: { items: { some: { product: { vendorId: beneficiary.vendor.id } } } },
    include: { items: { include: { product: true } }, customer: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json({ total: orders.length, results: orders });
});

// PUT /api/orders/:id/status — seller/logistics updates order status (SRS FR-6.x)
router.put("/:id/status", authenticate, authorize("SELLER", "SHG", "LOGISTICS", "SUPER_ADMIN"), async (req, res) => {
  const { status } = req.body;
  const valid = ["PLACED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "RETURNED", "CANCELLED"];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: `status must be one of ${valid.join(", ")}` } });
  }
  try {
    const order = await prisma.order.update({ where: { id: Number(req.params.id) }, data: { status } });
    res.json(order);
  } catch {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found" } });
  }
});

module.exports = router;
