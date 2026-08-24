# ShopSphere — Full-Stack Multi-Vendor E-Commerce Marketplace

ShopSphere is a complete multi-vendor marketplace (inspired by the functionality of platforms
like Flipkart/Amazon) where **customers** shop across many independent **sellers**, sellers
manage their own storefronts and orders, and **admins** oversee the whole platform — including
a configurable commission system on every sale.

Built with the MERN stack: **MongoDB, Express, React, Node.js**, plus Cloudinary for images and
Razorpay for payments (with an automatic demo-payment fallback so the whole app works end-to-end
even without live payment credentials).

---

## Table of Contents

1. [Features](#features)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Requirements](#requirements)
5. [Installation](#installation)
6. [Environment Setup](#environment-setup)
7. [MongoDB Atlas Setup](#mongodb-atlas-setup)
8. [Cloudinary Setup](#cloudinary-setup)
9. [Razorpay Setup](#razorpay-setup)
10. [Run Locally](#run-locally)
11. [Seed the Database](#seed-the-database)
12. [Demo Accounts](#demo-accounts)
13. [GitHub Upload](#github-upload)
14. [Deployment](#deployment)
15. [Testing Checklist](#testing-checklist)
16. [Common Errors & Fixes](#common-errors--fixes)

---

## Features

**Customer:** register/login, browse/search/filter/sort products, product details with
reviews, multi-seller cart, wishlist, address book, checkout with coupons, Razorpay or
Cash-on-Delivery payment, order tracking with per-item status, cancel/return requests,
verified-purchase reviews.

**Seller:** seller registration (pending admin approval), dashboard with revenue/orders/stock
stats and a 30-day sales chart, full product CRUD with multi-image upload, inventory & low-stock
tracking, order management scoped to their own items only, store-specific coupons, store profile
management.

**Admin:** platform dashboard (users, sellers, products, orders, gross sales, platform
commission, seller earnings), seller approval/rejection/suspension, per-seller commission
control, user activation/deactivation, product moderation (block/unblock), category management,
order oversight, review moderation.

**Marketplace commission system:** every order item stores its commission percentage and
computed split (`sellerEarning` + `commissionAmount`) at the time of purchase, so admin revenue
reporting is accurate even if a seller's commission rate changes later.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Recharts, Lucide icons
- **Backend:** Node.js, Express, JWT auth, bcryptjs, Helmet, CORS, express-rate-limit, Multer
- **Database:** MongoDB + Mongoose
- **Images:** Cloudinary (falls back to placeholder images in demo mode if not configured)
- **Payments:** Razorpay (falls back to an automatic demo-payment mode if not configured)

---

## Project Structure

```
shopsphere/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/     # Reusable UI (product cards, layout, common states)
│   │   ├── context/        # AuthContext, CartContext
│   │   ├── layouts/        # MainLayout (storefront), DashboardLayout (seller/admin)
│   │   ├── pages/          # customer/, seller/, admin/, auth/
│   │   ├── services/       # Axios API service modules
│   │   ├── routes/         # ProtectedRoute guard
│   │   └── utils/          # Formatting helpers
│   └── .env.example
├── server/                  # Express backend
│   ├── config/              # db, cloudinary, razorpay
│   ├── controllers/         # Business logic per resource
│   ├── middleware/          # auth, error handling, upload, rate limiting, validation
│   ├── models/              # Mongoose schemas
│   ├── routes/               # Express routers
│   ├── seed/                # Database seed script
│   ├── utils/                # ApiError, token, pagination, validators
│   ├── app.js
│   ├── server.js
│   └── .env.example
├── package.json              # Root scripts (concurrently runs both apps)
└── README.md
```

---

## Requirements

- **Node.js** v18 or later
- **npm** v9 or later
- A **MongoDB Atlas** account (free tier is enough) — or a local MongoDB instance
- A **Cloudinary** account (optional — demo mode works without it)
- A **Razorpay** account (optional — demo mode works without it)
- **Git**

---

## Installation

```bash
git clone <repository-url>
cd shopsphere
npm run install:all
```

This installs the root, `server/`, and `client/` dependencies. (You can also run
`npm install` inside `server/` and `client/` separately if you prefer.)

---

## Environment Setup

Copy the example env files and fill them in:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env`** — see the fully-commented `server/.env.example` for the complete list
(`PORT`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, Cloudinary keys, Razorpay keys,
`DEFAULT_COMMISSION_PERCENT`).

**`client/.env`** — just one variable:
```
VITE_API_URL=http://localhost:5000/api
```

> Cloudinary and Razorpay variables can be left blank. The app automatically runs in
> **demo mode** for images (placeholder photos) and payments (orders are instantly marked
> paid) so you can test the entire flow without external credentials.

---

## MongoDB Atlas Setup

1. Create a free account at mongodb.com/cloud/atlas.
2. Create a new **Cluster** (the free M0 tier is enough).
3. Under **Database Access**, create a database user with a username/password.
4. Under **Network Access**, add your IP address (or `0.0.0.0/0` for development/deployment
   convenience — restrict this in a real production setup).
5. Click **Connect → Drivers**, copy the connection string, and paste it into
   `server/.env` as `MONGODB_URI`, replacing `<username>`, `<password>`, and the database name
   (`shopsphere`).

---

## Cloudinary Setup

1. Create a free account at cloudinary.com.
2. From the Console dashboard, copy your **Cloud Name**, **API Key**, and **API Secret**.
3. Paste them into `server/.env` as `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
   `CLOUDINARY_API_SECRET`.

If skipped, product/category/store images will use picsum.photos placeholder URLs instead —
the app still works fully end-to-end.

---

## Razorpay Setup

1. Create an account at dashboard.razorpay.com.
2. Switch to **Test Mode** and go to **Settings → API Keys** to generate a test Key ID and
   Key Secret.
3. Paste them into `server/.env` as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
4. Use Razorpay's published test card/UPI numbers to complete test payments.

If skipped, checkout automatically completes in **demo payment mode** — the order is created and
instantly marked as paid so you can test the full order lifecycle without a gateway.

---

## Run Locally

From the project root (after completing installation and env setup):

```bash
npm run dev
```

This starts the backend on `http://localhost:5000` and the frontend on `http://localhost:5173`
concurrently. Or run them separately:

```bash
npm run server   # backend only
npm run client   # frontend only
```

---

## Seed the Database

Populate MongoDB with demo categories, products, sellers, customers, an admin, and coupons:

```bash
npm run seed
```

This **wipes and recreates** the Users, Sellers, Categories, Products, and Coupons collections —
safe to re-run anytime during development.

---

## Demo Accounts

All seeded accounts use these credentials:

| Role                          | Email                        | Password       |
|-------------------------------|-------------------------------|----------------|
| Admin                         | admin@shopsphere.test          | Admin@123      |
| Seller (approved)             | seller1@shopsphere.test        | Seller@123     |
| Seller (approved)             | seller2@shopsphere.test        | Seller@123     |
| Seller (approved)             | seller3@shopsphere.test        | Seller@123     |
| Seller (**pending approval**) | seller4@shopsphere.test        | Seller@123     |
| Customer                      | customer1@shopsphere.test      | Customer@123   |
| Customer                      | customer2@shopsphere.test      | Customer@123   |

Use `seller4@shopsphere.test` to demo the admin's seller-approval workflow — log in as admin,
approve it under **Admin → Sellers**, then log in as that seller to see it unlock.

---

## GitHub Upload

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```

The root `.gitignore` already excludes `node_modules/`, `.env` files, and build output, so no
secrets will be committed.

---

## Deployment

### 1. MongoDB Atlas
Already set up above — just make sure Network Access allows connections from your hosting
provider (`0.0.0.0/0` is simplest for a portfolio deployment).

### 2. Backend → Render or Railway

**Render:**
1. New → Web Service → connect your GitHub repo.
2. Root directory: `server`
3. Build command: `npm install`
4. Start command: `npm start`
5. Add all variables from `server/.env.example` under **Environment**, using your real
   MongoDB URI, a strong `JWT_SECRET`, and your Cloudinary/Razorpay credentials.
6. Set `CLIENT_URL` to your deployed frontend URL (e.g. `https://shopsphere.vercel.app`) —
   this is required for CORS to allow requests from your frontend.
7. Deploy, then verify `https://<your-backend>.onrender.com/api/health` returns
   `{"success":true,...}`.

**Railway:** same idea — set the root directory to `server`, add the same environment
variables, and use `npm start` as the start command.

### 3. Frontend → Vercel

1. New Project → import your GitHub repo.
2. Root directory: `client`
3. Framework preset: Vite (build command `npm run build`, output directory `dist` — Vercel
   detects these automatically).
4. Add environment variable: `VITE_API_URL=https://<your-backend>.onrender.com/api`
5. Deploy.

### 4. Final connection check
- Confirm `CLIENT_URL` on the backend exactly matches your deployed frontend origin (no
  trailing slash) — mismatches are the most common CORS error.
- Open the deployed frontend, register a test account, and walk through a full purchase to
  confirm the frontend, backend, database, and (demo or live) payment flow are all connected.

---

## Testing Checklist

**Customer flow:** register → login → browse/search/filter → product details → add to cart
→ checkout → address → coupon → payment (demo/Razorpay/COD) → order confirmation → order
history → track status → cancel/return → review a delivered item.

**Seller flow:** register as seller → (wait for/simulate) admin approval → login → dashboard
→ add product with images → product appears live in the marketplace → a customer purchases it
→ seller sees the order → seller advances its status → seller sees updated revenue on delivery.

**Admin flow:** login → dashboard → approve a pending seller → block an inappropriate product
→ manage categories → view all orders → view platform commission & gross sales → adjust a
seller's commission percentage.

---

## Common Errors & Fixes

| Problem | Fix |
|---|---|
| `MongoServerError: bad auth` | Double-check the username/password in `MONGODB_URI`; special characters in the password must be URL-encoded. |
| CORS error in browser console | Ensure `CLIENT_URL` in `server/.env` exactly matches the frontend origin you're browsing from (protocol + host, no trailing slash). |
| Images not uploading | Confirm all three `CLOUDINARY_*` variables are set — or ignore this and rely on the automatic placeholder-image demo mode. |
| Razorpay checkout doesn't open | Confirm `RAZORPAY_KEY_ID`/`SECRET` are valid **test** keys; otherwise checkout intentionally auto-completes in demo mode instead of opening a gateway. |
| `401 Unauthorized` right after login | Check that `JWT_SECRET` is set in `server/.env` and hasn't changed between requests (changing it invalidates all existing tokens). |
| Frontend can't reach backend | Confirm `VITE_API_URL` in `client/.env` points to the correct backend URL and includes `/api`. |
| `EADDRINUSE` on port 5000 | Another process is using the port — change `PORT` in `server/.env` or stop the other process. |
| Seed script fails to connect | Run `npm run seed` only after `MONGODB_URI` is correctly set and reachable. |

---

Built as a portfolio-grade full-stack marketplace project. All demo data (products, images,
sellers) is fictional and for demonstration purposes only.
