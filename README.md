# Melghat Bazaar — Full-Stack Starter

Tribal E-Commerce & Digital Entrepreneurship Platform
Technology Partner: INXGdata Pvt. Ltd. · Incubation Partner: SRIF

## What this is

A **working reference implementation** of the platform's core workflow —
registration → KYC approval → vendor setup → product listing → approval →
marketplace purchase — built with a real database, real authentication,
and a real REST API. It is meant to be the foundation a development team
builds the rest of the SRS on top of, not the finished ₹50L system.

**Covered in this starter:**
- JWT authentication with role-based access control (11 roles from the SRS)
- Beneficiary registration & KYC approval workflow
- Vendor profile creation & approval
- Product listing, approval, and public marketplace browsing
- Order placement with stock deduction (DB transaction) and status updates
- Super Admin analytics overview endpoint
- Frontend: public marketplace + cart + checkout, Seller dashboard, District
  Coordinator approval queue, Super Admin KPI view

**Not yet built (see the SRS and API documentation delivered earlier for
the full spec) — the next milestones for the dev team:**
- Real payment gateway integration (Razorpay/PhonePe/UPI) — currently orders
  are recorded without a payment step; wire `/api/payments/*` before go-live
- Courier/logistics API integration and shipment tracking
- Training management (sessions, attendance, certificates, quizzes)
- Government scheme mapping & budget-utilisation reporting
- SMS/WhatsApp/Email notifications
- Barcode/QR generation (GS1-compatible) — currently a placeholder string
- Field Coordinator offline-sync mobile app (Flutter, per the SRS tech stack)
- Remaining 7 portals' dashboards (Field Coordinator, SHG, Trainer,
  Logistics, Finance, Monitoring & Evaluation) — follow the same
  route/page pattern used for Seller and District Coordinator here
- File/image upload to S3 for product photos and KYC documents
- Audit logging, rate limiting, and the full security hardening in SRS §5.2

Cross-reference: `prisma/schema.prisma` implements a working subset of the
full **Entity-Relationship Diagram** delivered separately
(`melghat-bazaar-ER-diagram.mermaid`) — extend it with the remaining
entities (Training, Scheme, Exhibition, Shipment, Payment, Notification,
AuditLog, etc.) as those modules are built, following the same relations.

## Project structure

```
melghat-bazaar-fullstack/
  backend/            Node.js + Express + Prisma REST API
    prisma/schema.prisma   Database schema
    prisma/seed.js         Seeds categories, districts, a default admin
    src/routes/             One file per resource (auth, beneficiaries, ...)
    src/middleware/auth.js  JWT verification + role-based authorize()
  frontend/           React (Vite) app
    src/pages/               One page per portal/flow
    src/api/client.js        Typed fetch wrapper for every backend endpoint
```

## Running it locally

**Requirements:** Node.js 18+, npm. (Uses SQLite by default — zero database
setup needed for local development.)

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env        # edit JWT_SECRET at minimum
npx prisma migrate dev --name init
npm run seed                 # creates categories, districts, a default admin
npm run dev                  # http://localhost:4000

# 2. Frontend (separate terminal)
cd frontend
npm install
npm run dev                  # http://localhost:5173 (proxies /api to :4000)
```

Default seeded login: `admin@melghatbazaar.in` / `ChangeMe@123` — **change
this password immediately**, it is a placeholder for local development only.

## Trying the core workflow end-to-end

1. Register a new account choosing role **Seller** or **SHG**.
2. Go to the **Seller** tab → register as a beneficiary (village, type).
3. Log in as the seeded admin, promote a user to `DISTRICT_COORDINATOR`
   via Prisma Studio (`npx prisma studio`) for now (a proper admin UI for
   user/role management is on the "not yet built" list above).
4. Log in as that District Coordinator → **Coordinator** tab → approve the
   beneficiary's KYC.
5. Log back in as the seller → create a vendor profile, then list a
   product. Log in as the coordinator again to approve the product
   (extend the Coordinator page with a product-approval table using
   `PUT /api/products/:id/approve`, following the same pattern as the
   beneficiary queue).
6. Register/log in as a **Customer** → the approved product now appears
   on the public Marketplace → add to cart → checkout → an order is created
   and stock decreases.
7. Log in as the Super Admin → **Admin** tab shows live KPIs.

## Moving to production

- Switch `datasource provider` in `prisma/schema.prisma` from `sqlite` to
  `postgresql`, point `DATABASE_URL` at a managed Postgres instance (AWS
  RDS / Azure Database for PostgreSQL), and re-run
  `npx prisma migrate deploy`.
- Set a strong, unique `JWT_SECRET` and restrict `CORS_ORIGIN` to the real
  frontend domain.
- Put the backend behind HTTPS (SRS §4.4 / §5.2) — e.g. an AWS ALB or
  Nginx reverse proxy with a Let's Encrypt or ACM certificate.
- Move product/KYC-document uploads to AWS S3 rather than local disk.
- Add the integrations and modules listed under "Not yet built" above,
  following the endpoint list in the API documentation.
- Set up automated daily database backups and the disaster-recovery
  procedure described in SRS §5.3 before go-live.
- Run the Test Plan & UAT Checklist (delivered separately) before handing
  over to the Tribal Development Department for sign-off.
