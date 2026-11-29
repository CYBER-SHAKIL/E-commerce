![SHAKIL STORE animated banner](assets/shakil-store-banner.svg)

<p align="center">
  <img src="assets/shakil-store-logo.svg" alt="SHAKIL STORE logo" width="112" />
</p>

<h1 align="center">SHAKIL STORE</h1>
<p align="center"><strong>A modern, mobile-first ecommerce experience built for Bangladesh.</strong></p>

<p align="center">
  <a href="https://shakil-store.onrender.com"><strong>🛍️ Visit Live Store</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/CYBER-SHAKIL/E-commerce"><strong>📦 View Source</strong></a>
  &nbsp;·&nbsp;
  <a href="#getting-started"><strong>⚡ Get Started</strong></a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-black?logo=next.js" />
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript" />
  <img alt="Supabase" src="https://img.shields.io/badge/Backend-Supabase-3ecf8e?logo=supabase" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Styles-Tailwind-06b6d4?logo=tailwindcss" />
</p>

---

## ✨ About the project

**SHAKIL STORE** is a Bangladesh-focused online shopping platform built with Next.js, React, TypeScript, Tailwind CSS and Supabase. It provides a responsive storefront and an admin workspace for managing products, inventory, orders and store content.

The project is an evolving ecommerce foundation. Payment, messaging, courier and production operations must be configured and tested with the relevant providers before accepting real customer orders.

## 🚀 Highlights

- **Storefront:** responsive product browsing, category navigation, search, product details, image galleries and related products.
- **Customer accounts:** email/password authentication and phone OTP interface (SMS provider configuration required).
- **Shopping cart & checkout:** persistent signed-in cart, server-side order creation, stock reservations, coupon calculation and delivery charges.
- **Order experience:** order history, order tracking, cash on delivery and manual bKash/Nagad transaction submission.
- **Admin workspace:** product and image management, stock, categories, orders, payment verification, courier tracking, reviews, coupons, banners and store settings.
- **Data protection:** Supabase Row Level Security (RLS), account-scoped customer data and protected admin authorization.
- **SEO foundation:** metadata, sitemap, robots configuration and not-found page.

## 🧰 Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js App Router 15 |
| UI | React 19, TypeScript 5 |
| Styling | Tailwind CSS |
| Backend & database | Supabase Auth, PostgreSQL, RLS |
| File storage | Supabase Storage |
| Icons | Lucide React |
| Hosting | Render Node.js Web Service; Vercel Git deployment |

## 🌐 Live deployment

- **Render:** [https://shakil-store.onrender.com](https://shakil-store.onrender.com)
- **Vercel:** project is connected to this GitHub repository; a production domain is pending selection and configuration.

> Pushing changes to the connected production branch can trigger Vercel deployments automatically. Render will also update automatically only if its service is configured with this repository and the same production branch.

## ⚙️ Getting started

### Requirements

- Node.js 20+
- npm
- A Supabase project

### Install and run

```bash
git clone https://github.com/CYBER-SHAKIL/E-commerce.git
cd E-commerce
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

Add the following values to `.env.local` and to your hosting provider's environment settings:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key

# Optional server-only secret. Never expose it to the browser or commit it.
SUPABASE_SERVICE_ROLE_KEY=
```

Use the Supabase publishable key for browser-side access with RLS. Keep service-role keys, payment credentials and provider secrets server-side only.

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm start` | Start the production server |
| `npm run lint` | Run the TypeScript type check |

## 🗄️ Database & security foundation

The current database foundation includes public tables for profiles, admins, categories, products, product images, addresses, carts, cart items, orders, order items, order status history, payments, deliveries, stock reservations, coupons, coupon redemptions, reviews, wishlists, banners and website settings.

- Row Level Security is enabled on the public tables.
- Customer data is scoped to the authenticated account.
- Admin authorization is checked against the protected `admins` table.
- Product image storage supports public reads and admin-only writes.

Review and test the actual Supabase policies and schema migrations before production use.

## 🛠️ Production setup checklist

- [ ] Configure Supabase email confirmation and production SMTP.
- [ ] Configure an SMS provider before enabling phone OTP in production.
- [ ] Create the store owner's account and grant admin access through a trusted database session.
- [ ] Set a real delivery charge in the admin workspace.
- [ ] Add genuine products, categories, prices, inventory and product photos.
- [ ] Verify the displayed bKash/Nagad payment instructions and merchant details.
- [ ] Test checkout, order status transitions, stock concurrency, reservation expiry and cancellations.
- [ ] Review RLS policies, admin authorization and server-side validation.
- [ ] Configure courier credentials only after obtaining authorized provider access.
- [ ] Configure domain, SMTP, legal pages, analytics, monitoring and backups.
- [ ] Complete end-to-end testing before accepting real orders.

## 🚢 Deployment

### Render

For a Node.js Web Service connected to this repository:

- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`
- **Runtime:** Node.js 20+
- **Environment:** set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the Render dashboard.

The existing public Render URL is listed above. Confirm that the active service is the Next.js Node Web Service (not a legacy static preview) before changing production traffic.

### Vercel

The `CYBER-SHAKIL/E-commerce` GitHub repository is already linked to the Vercel project. Configure the correct production branch, environment variables and custom domain in Vercel. Git pushes to the production branch can then publish updates automatically.

## 📁 Project identity

- **Store name:** SHAKIL STORE
- **Repository:** [CYBER-SHAKIL/E-commerce](https://github.com/CYBER-SHAKIL/E-commerce)
- **Owner:** [@CYBER-SHAKIL](https://github.com/CYBER-SHAKIL)
- **Primary market:** Bangladesh

## 🤝 Contributing

1. Fork the repository.
2. Create a feature branch.
3. Make focused changes and test the build.
4. Open a pull request with a clear summary.

## 📄 License

No license file is currently declared in this repository. All rights remain with the repository owner unless a license is added.
