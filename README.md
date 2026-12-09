# SHAKIL STORE

<p align="center">
  <strong>Premium, mobile-first e-commerce for Bangladesh</strong><br/>
  Next.js · React · TypeScript · Supabase · PostgreSQL · Vercel
</p>

<p align="center">
  <a href="https://shakil-ecommerce-bd.vercel.app">Live Store</a> ·
  <a href="https://shakil-ecommerce-bd.vercel.app/admin">Admin Dashboard</a> ·
  <a href="https://github.com/CYBER-SHAKIL/E-commerce">GitHub Repository</a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-black?logo=next.js" />
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript" />
  <img alt="Supabase" src="https://img.shields.io/badge/Backend-Supabase-3ecf8e?logo=supabase" />
  <img alt="Deployment-Vercel" src="https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel" />
</p>

> **Last updated:** 9 December 2026 · Security & coupon update

---

## 1. Project overview

SHAKIL STORE is a Bangladesh-focused online shopping project. The customer storefront and admin workspace use Next.js App Router, React, TypeScript, Tailwind CSS and a Supabase PostgreSQL backend.

The production site is hosted on Vercel. Product, category, banner, cart, customer, order and payment data are stored in Supabase. Manual bKash/Nagad payments require admin verification; the site does not automatically mark a manually submitted transaction as paid.

**Production readiness:** This project is still being configured and tested. Do not treat the current deployment as fully production-ready until the environment checklist and real checkout/notification tests below are completed.

## 2. Project links

| Resource | URL |
| --- | --- |
| Customer website | https://shakil-ecommerce-bd.vercel.app |
| Admin dashboard | https://shakil-ecommerce-bd.vercel.app/admin |
| Customer login / registration | https://shakil-ecommerce-bd.vercel.app/auth |
| Order tracking | https://shakil-ecommerce-bd.vercel.app/tracking |
| GitHub source | https://github.com/CYBER-SHAKIL/E-commerce |
| Telegram bot | https://t.me/Shakil_Store_Ecomarce_Bot |
| Vercel project | https://vercel.com/cyber-shakils-projects/shakil-ecommerce-bd |
| Supabase project | https://supabase.com/dashboard/project/ehqjzirfzbuyevqcecnm |

**Production branch:** `main`  
**Hosting project:** `shakil-ecommerce-bd`  
**Primary market:** Bangladesh · **Currency:** BDT (৳)

## 3. Implemented application features

### Customer storefront
- Responsive homepage with promotional banners and product collections.
- Products loaded from Supabase, with category filtering and product search.
- Product details, images, prices, stock status and reviews.
- Cart quantity controls and stock-aware cart limits.
- Signed-in customer accounts and saved delivery addresses.
- Checkout for authenticated customers.
- Cash on Delivery, plus manual bKash/Nagad payment submission.
- Manual payment form asks for Transaction ID and the sender phone number's last 3 digits.
- Order success confirmation with a generated order number.
- Order history and order tracking pages.

### Admin workspace
- Coupon usage cap can be set to a number, or left blank for unlimited uses. Database checkout validation enforces the same limit atomically.\n- Product deletion removes the catalogue entry permanently while preserving historical order item snapshots (name, quantity and price).\n- If all custom homepage banners are deleted or disabled, the built-in default banner slides appear automatically.\n- Admin access is checked against the active record in the Supabase `admins` table.
- Product creation/editing, image uploads, prices, categories and stock.
- Order list and order status updates.
- Manual payment review: transaction ID, sender number suffix, verify as paid or mark failed.
- Courier and tracking information fields.
- Customer, review, coupon, banner and store settings sections.

### Database and security
- All 20 public application tables have Row Level Security enabled; customer-owned rows are scoped to the signed-in user and admin writes require an active admin record.\n- Product images are publicly readable but uploads, replacements and deletion require an authenticated active admin.\n- Telegram webhook checks Telegram's secret-token header and the configured admin Telegram ID; the order notification endpoint requires a signed-in user and verifies that the order belongs to that user.\n- Production response headers now include HSTS, frame protection, MIME sniffing protection, strict referrer policy and a restrictive permissions policy.\n- Supabase Auth and PostgreSQL.
- Row Level Security policies on application tables.
- Server-side order creation through the `place_order_with_payment_details` database function.
- Stock transition and order status history triggers.
- Manual payment verification guard.
- Customer data is scoped by account; admin access is checked separately.

## 4. Payment and delivery configuration

### Manual advance payment

When a customer chooses bKash or Nagad, checkout displays the Send Money number:

`01602892579`

The customer must provide:
1. Transaction ID.
2. Last 3 digits of the phone number used to send the money.

The payment stays **Pending Verification** until an admin checks it. This is a manual payment flow, not an automatic merchant API integration.

### Delivery charges

Separate district-based rates are configured in Supabase and used by the server-side order function: Dhaka ৳90 / outside Dhaka ৳120. Admin can edit both rates in Settings.

### Courier

Pathao, Steadfast and RedX are represented in the admin courier workflow for manual booking/tracking. Official courier API credentials and automatic booking are not configured.

## 5. Telegram bot integration

Bot: [@Shakil_Store_Ecomarce_Bot](https://t.me/Shakil_Store_Ecomarce_Bot)

The repository includes:
- A webhook endpoint at `/api/telegram/webhook`.
- An authenticated new-order notification endpoint at `/api/telegram/order-notification`; after checkout, it reads only the signed-in customer's own order and sends order/customer/product/payment details to the configured admin chat.
- A protected setup endpoint at `/api/telegram/register`.
- Admin-only bot access using `TELEGRAM_ADMIN_ID`.
- Menu views for orders, products, categories, payments, customers, coupons, reviews, banners, delivery, reports and settings.
- Text commands for updating order status, stock, price, default delivery charge, categories, coupons and payment status.

**Important Telegram status:** The admin command interface and the new-order notification code are in the repository. However, the bot token and service-role key are currently empty in the Vercel project environment. Telegram messages cannot be delivered until those values are added, a new production deployment is ready, the webhook is registered, and a real test order is verified.

After setting the required environment variables and redeploying, register the webhook by sending a POST request to:

`https://shakil-ecommerce-bd.vercel.app/api/telegram/register`

with the header `x-setup-secret: YOUR_TELEGRAM_WEBHOOK_SECRET`. Never put the real secret in source code, README, screenshots or public chat.

## 6. Technology stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 App Router |
| Frontend | React 19, TypeScript 5 |
| Styling | Tailwind CSS |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Storage | Supabase Storage |
| Validation | Zod |
| Icons | Lucide React |
| Hosting | Vercel |
| Messaging integration | Telegram Bot API (webhook) |

## 7. Local development

### Requirements
- Node.js 22 (recommended for the current Vercel project)
- npm
- Supabase project credentials

### Install

```bash
git clone https://github.com/CYBER-SHAKIL/E-commerce.git
cd E-commerce
npm install
cp .env.example .env.local
```

Fill in `.env.local` with your own development credentials, then run:

```bash
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Variable | Purpose | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical production site URL | Public |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key | Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged server-side database access for protected server tasks | Secret — server only |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot API token | Secret — server only |
| `TELEGRAM_ADMIN_ID` | Telegram administrator chat/user ID | Server configuration |
| `TELEGRAM_WEBHOOK_SECRET` | Validates Telegram webhook requests and setup requests | Secret — server only |

Never prefix a secret with `NEXT_PUBLIC_`. Never commit `.env.local`, service-role keys, bot tokens or webhook secrets.

## 8. Security review — 9 December 2026

- Supabase's security checks report no critical security issue. They currently report one warning: leaked-password protection is disabled in Supabase Auth. Enable it in Supabase Dashboard → Authentication → Settings → Password Security. This dashboard-only setting was not changed by this repository update.\n- RLS is enabled on all 20 public tables. The `orders`, `payments`, `addresses`, `profiles`, `cart_items`, and order-history policies restrict customer access to their own records; admin operations use `private.is_admin()`.\n- The public tracking RPC returns only order status, total and courier tracking fields after matching both order number and phone. It is still a public endpoint and should be monitored for automated guessing; no dedicated rate limiter is currently configured.\n- The repository has no committed npm lockfile. Next.js and React are pinned to patched versions in `package.json`, but a lockfile and a full `npm audit` should be added/run in CI before calling the dependency supply chain fully verified.\n- GitHub code search found no obvious token-like strings or `SUPABASE_SERVICE_ROLE_KEY` usage committed in the searched source results. This is not a substitute for GitHub secret scanning or a complete secret scan of every historical commit.\n- This was a source/configuration and Supabase policy review, not a penetration test. No security guarantee can be made.\n\n## 9. Supabase notes\n
The connected Supabase project is:

- Project ref: `ehqjzirfzbuyevqcecnm`
- URL: `https://ehqjzirfzbuyevqcecnm.supabase.co`

The connected database currently contains the application tables and RPC functions used by the website, including `place_order_with_payment_details`, `public_order_tracking` and `submit_product_review`.

**Database migration files are not currently included in this repository.** A fresh Supabase project therefore needs a reviewed schema/policy migration before it can run this application. Do not assume that creating the frontend project alone creates the database structure.

Keep RLS enabled on exposed tables. Do not expose the service-role key in browser code. Review database policies and Supabase security advisories before production use.

## 9. Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local development |
| `npm run build` | Create a production build |
| `npm start` | Run the production server |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |

## 10. Production checklist

- [ ] Add a valid `TELEGRAM_BOT_TOKEN` to Vercel Production environment.
- [ ] Add the correct `SUPABASE_SERVICE_ROLE_KEY` to Vercel Production environment.
- [ ] Redeploy after adding server secrets.
- [ ] Register the Telegram webhook and test an admin `/start` command.
- [ ] Place a test order and confirm the complete order notification arrives in Telegram.
- [ ] Configure and verify delivery rates: Dhaka ৳90 and outside Dhaka ৳120.
- [ ] Test checkout for COD, bKash and Nagad with non-real/test transactions.
- [ ] Confirm manual payments remain Pending Verification until an admin approves them.
- [ ] Test stock limits, simultaneous orders, cancellations and stock restoration.
- [ ] Test customer registration, email confirmation, sign-in and order history.
- [ ] Review RLS, admin authorization, storage permissions and Supabase security issues.
- [ ] Verify courier workflow and tracking details.
- [ ] Configure production SMTP, domain, backups, monitoring and legal policies.
- [ ] Complete end-to-end testing before accepting real customer orders.

## 11. Deployment

The `main` branch is connected to the Vercel project. A successful push to `main` triggers a production deployment.

Before release, confirm:
1. The intended Vercel project is `shakil-ecommerce-bd`.
2. Production environment variables are set.
3. The latest deployment reaches **READY**.
4. The live storefront, admin sign-in, checkout and order flow are tested.

## 12. Project ownership

- **Store:** SHAKIL STORE
- **GitHub:** [@CYBER-SHAKIL](https://github.com/CYBER-SHAKIL)
- **Market:** Bangladesh

---

© 2026 SHAKIL STORE. All rights reserved.
