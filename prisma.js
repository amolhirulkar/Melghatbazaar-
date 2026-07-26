const { PrismaClient } = require("@prisma/client");

// Reuse a single Prisma client instance across the app (recommended pattern).
const prisma = new PrismaClient();

module.exports = prisma;
