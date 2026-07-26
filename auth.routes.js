const express = require("express");
const bcrypt = require("bcryptjs");
const prisma = require("../utils/prisma");
const { signToken } = require("../utils/jwt");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
const VALID_ROLES = ["CUSTOMER", "SELLER", "SHG", "DISTRICT_COORDINATOR", "FIELD_COORDINATOR", "TRAINER", "LOGISTICS", "FINANCE", "MONITORING", "TRIBAL_DEPT_ADMIN", "SUPER_ADMIN"];

// POST /api/auth/register — corresponds to API doc "Authentication & Users"
router.post("/register", async (req, res) => {
  try {
    const { name, email, phone, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "name, email and password are required" } });
    }
    const finalRole = VALID_ROLES.includes(role) ? role : "CUSTOMER";
    // Staff-only roles should be created by a Super Admin via PUT /api/users, not self-registration.
    const restrictedSelfSignup = ["SUPER_ADMIN", "TRIBAL_DEPT_ADMIN", "DISTRICT_COORDINATOR", "FIELD_COORDINATOR", "FINANCE", "LOGISTICS", "MONITORING"];
    if (restrictedSelfSignup.includes(finalRole)) {
      return res.status(403).json({ error: { code: "FORBIDDEN_ROLE", message: "This role must be created by a Super Admin" } });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: { code: "VALIDATION_ERROR", message: "Email already registered" } });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, phone, passwordHash, role: finalRole },
    });

    const token = signToken(user);
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { code: "SERVER_ERROR", message: "Registration failed" } });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: { code: "VALIDATION_ERROR", message: "Invalid email or password" } });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: { code: "VALIDATION_ERROR", message: "Invalid email or password" } });
    }
    const token = signToken(user);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { code: "SERVER_ERROR", message: "Login failed" } });
  }
});

// GET /api/auth/me
router.get("/me", authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, name: true, email: true, phone: true, role: true, language: true, createdAt: true },
  });
  res.json(user);
});

module.exports = router;
