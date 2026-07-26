const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Melghat Bazaar database...");

  // Districts & Talukas
  const amravati = await prisma.district.upsert({
    where: { name: "Amravati" },
    update: {},
    create: { name: "Amravati" },
  });
  for (const t of ["Chikhaldara", "Dharni", "Achalpur", "Chandur", "Amravati Rural", "Dhamangaon"]) {
    await prisma.taluka.upsert({
      where: { id: -1 }, // no unique constraint on name alone; use findFirst-then-create pattern instead
      update: {},
      create: { name: t, districtId: amravati.id },
    }).catch(async () => {
      const exists = await prisma.taluka.findFirst({ where: { name: t, districtId: amravati.id } });
      if (!exists) await prisma.taluka.create({ data: { name: t, districtId: amravati.id } });
    });
  }

  // Product categories
  const categories = [
    ["Forest Produce", "वनोपज"],
    ["Bamboo & Cane Craft", "बांबू हस्तकला"],
    ["Handloom & Textile", "हातमाग"],
    ["Herbal & Wellness", "औषधी वनस्पती"],
    ["Tribal Jewelry", "आदिवासी दागिने"],
  ];
  for (const [nameEn, nameMr] of categories) {
    const exists = await prisma.productCategory.findFirst({ where: { nameEn } });
    if (!exists) await prisma.productCategory.create({ data: { nameEn, nameMr } });
  }

  // Default Super Admin user (CHANGE THIS PASSWORD IMMEDIATELY AFTER FIRST LOGIN)
  const adminEmail = "admin@melghatbazaar.in";
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash("ChangeMe@123", 10);
    await prisma.user.create({
      data: {
        name: "Super Admin",
        email: adminEmail,
        passwordHash,
        role: "SUPER_ADMIN",
      },
    });
    console.log(`Created default Super Admin: ${adminEmail} / ChangeMe@123 (change this immediately)`);
  }

  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
