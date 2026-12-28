# Vishal Gallery

<p align="center">
  <img src="assets/hero.svg" alt="Vishal Gallery furniture showroom in Faridabad" width="100%">
</p>

<p align="center">
  <strong>Furniture for the way you live.</strong><br>
  A warm, premium showroom experience for sofas, beds, dining sets, wardrobes and chairs.
</p>

<p align="center">
  <a href="https://vishal-gallery.netlify.app">Live website</a> ·
  <a href="https://vishal-gallery.netlify.app/admin/login">Admin panel</a> ·
  <a href="https://supabase.com/dashboard/project/ihbjoggxitlogtfdfvbm">Supabase project</a>
</p>

## What is inside

- A mobile-first Next.js storefront for Vishal Gallery, Faridabad
- Product collections and detail pages with photo fallback and optional GLB viewers
- Scroll-led 3D scenes with reduced-motion and low-end-device fallbacks
- Owner-only admin panel for products, media, collections, enquiries and site content
- Supabase PostgreSQL, Auth, Storage, row-level security and migrations
- Validated enquiry flow with rate limiting, product snapshots and retryable email alerts
- Local SEO for Faridabad and Delhi NCR with sitemap, robots and FurnitureStore structured data

## Architecture

<pre>
Customer ──► Next.js storefront ──► Server routes and actions
Owner ─────► Protected admin ─────► Zod validation and auth
                                      ├── Supabase PostgreSQL
                                      ├── Private Supabase Storage
                                      └── Retryable email alerts
Storefront ─► Three.js + GSAP + Lenis
</pre>

## Run locally

Requirements are Node.js 22 and npm.

<pre>
npm ci
.\scripts\connected.ps1 dev
</pre>

Open <code>http://localhost:3000</code>.

The connected script reads the approved Supabase project keys through the local Supabase CLI session. It does not save or print the keys.

## Project commands

<pre>
npm run typecheck
npm run lint
npm run build
npm test
.\scripts\connected.ps1 audit
.\scripts\connected.ps1 performance
</pre>

## Deployment

The repository is connected to Netlify. Every push to the default branch triggers a production build through <code>netlify.toml</code>.

![Netlify deployment](https://api.netlify.com/api/v1/badges/ae3e34e6-a241-4267-be34-5764a70604af/deploy-status)

The deployment uses Netlify environment variables for the public Supabase configuration and server-only secrets. Never commit <code>.env.local</code>, Supabase secret keys, Resend keys or cron tokens.

## Content and 3D assets

The repository contains labelled placeholders until approved furniture photography and models are supplied. Add hand-authored or supplied assets through the admin panel where possible.

For the full chair sequence, supply a self-contained GLB with top-level parts named <code>Seat</code>, <code>Backrest</code>, <code>Frame</code>, <code>LeftArm</code> and <code>RightArm</code>. The model viewer falls back to photos on devices with reduced motion, limited memory or unavailable WebGL.

## Business details

Vishal Gallery  
6, Aryasamaj Road, Nehru Ground, NIT, Faridabad, Haryana 121001  
Phone and WhatsApp: +91 7015786709  
Opening hours: 10:00 AM – 8:00 PM

## Documentation

- [Owner manual](docs/OWNER.md)
- [Testing report](docs/TESTS.md)
- [Deployment guide](README.md)

## License

Private business project for Vishal Gallery.
