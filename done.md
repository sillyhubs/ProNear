# ProNear — Completed Work Summary

## Project Overview

**ProNear** is a local service marketplace for Nepal built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Prisma/PostgreSQL, and Better Auth. It connects clients with service providers (plumbers, electricians, equipment rental, etc.) with transparent pricing, real-time chat, and eSewa payments.

---

## Milestones Completed (1–8)

### Milestone 1: Setup & Role-Based Auth
- Next.js 16 + React 19 + TypeScript + Tailwind v4 project scaffold
- Prisma schema with full domain models (User, ProviderProfile, ClientProfile, ServiceCategory, ProviderService, Availability, Booking, CustomRequest, PickupRequest, Message, Attachment, Payment, Review, Notification, Complaint)
- Better Auth with email/password, Prisma adapter, admin plugin
- Role-based signup (client / provider) with `accountType` field
- Admin creation script (`npm run create-admin`)
- Session helpers: `getSession()`, `requireUser()`, `requireRole()`, `dashboardPathFor(role)`
- Route groups with guards: `(auth)`, `(client)`, `(provider)`, `(admin)`
- Middleware (`proxy.ts`) redirects unauthenticated users to login
- Login/signup forms with React Hook Form + Zod validation
- Navbar with user avatar, dropdown, logout; toast notifications via Sonner

### Milestone 2: Database & Core Models
- Complete Prisma schema with enums: `ProviderType`, `VerifyStatus`, `PricingModel`, `BookingStatus`, `PaymentStatus`, `PickupStatus`, `QuoteStatus`, `ComplaintStatus`, `NotificationType`
- Relations: User ↔ ClientProfile/ProviderProfile, ProviderService ↔ Category/Availability/Booking, Booking ↔ Payment/Review/Message/Pickup/Complaint
- Migration applied (`0_init`), seed script for categories

### Milestone 3: Provider Onboarding
- `/provider/onboarding` multi-step form: type, business name, bio, phone, address (with Leaflet map picker), service radius, verification document upload
- Provider profile page (`/provider/profile`) with edit form
- Availability editor: weekly recurring slots per day
- Service management: CRUD for services (title, description, pricing model, rate, min hours, category)
- Verification banner showing status (PENDING/VERIFIED/REJECTED) on provider dashboard
- Admin provider review: list with filters, detail page, verify/reject actions with reason

### Milestone 4: Maps & Search
- Leaflet + React Leaflet map components
- Provider map (`/providers/[id]`) showing provider location and service radius
- Search page (`/search`) with filters: query, category, location (lat/lng/radius), date/time, pricing model
- Provider result cards with distance, rating placeholder, verification badge
- Geolocation helper (`lib/viewer-location.ts`) for browser location
- Distance calculation and "available today" logic

### Milestone 5: Booking Flow
- Booking creation from search results (`/client/bookings/new`) with date/time picker, address, notes
- Booking list for client, provider, admin with status badges
- Booking detail pages with actions per role:
  - Client: cancel, chat, pay (when accepted/completed)
  - Provider: accept, reject (with reason), start, complete
  - Admin: view, cancel, refund
- Status transitions: PENDING → ACCEPTED/REJECTED → IN_PROGRESS → COMPLETED → (PAID) or CANCELLED
- Booking rules (`lib/booking-rules.ts`): overlap check, working-hours validation, minimum hours, half-hour rounding
- Custom quote requests: client creates request → provider quotes → client accepts → creates booking

### Milestone 6: Chat & File Sharing
- Real-time chat on booking detail page (TanStack Query polling)
- Message list with sender, timestamp, read status
- File attachments: upload via `/api/attachments/[id]`, stored locally (`.uploads/`), served with range requests
- Supported types: images, PDFs, docs; size limit enforced

### Milestone 7: eSewa Payments & Receipts
- eSewa integration (`lib/esewa.ts`): signature generation, verification, sandbox/production URLs
- Payment flow: client clicks Pay → redirected to eSewa → success/failure callbacks update Payment record
- Payment panel on booking detail shows status, amount, transaction ID
- Receipt page (`/receipts/[id]`) with print button: booking info, provider/client details, itemized charges, eSewa transaction ID
- Client payments page listing all payments with status and receipt links

### Milestone 8: Custom Quotes & Pickup
- Custom request flow: client submits request → provider quotes price/hours → client accepts → booking created
- Provider requests page: list incoming requests, quote form, accept/decline
- Pickup request: client adds pickup/dropoff addresses, optional schedule, fee
- Pickup status tracking: REQUESTED → SCHEDULED → PICKED_UP → DELIVERED
- Pickup fee added to booking total

---

## Admin Area
- Dashboard: stats cards (pending verification, verified providers, clients, categories, active/total bookings, revenue this month/total), latest bookings
- Users management: list with role filter, ban/unban, role change
- Providers management: list with verification status filter, detail page with verify/reject
- Categories management: CRUD for service categories (name, slug, description, icon, active)
- Bookings management: list with status filter, detail with cancel/refund
- Payments management: list with status filter, view receipts

---

## Technical Stack & Patterns

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4, shadcn-style UI primitives |
| Database | PostgreSQL via Prisma (generated to `generated/prisma`) |
| Auth | Better Auth (email/password, admin plugin) |
| State | TanStack Query v5 (server state), React Hook Form + Zod (forms) |
| Maps | Leaflet + React Leaflet |
| Payments | eSewa (sandbox/production) |
| Notifications | Sonner toasts |
| Theming | next-themes (dark/light) |

---

## File Structure Highlights

```
app/
├── (auth)/login, signup
├── (client)/
│   ├── client/dashboard, profile, bookings, requests, payments
│   └── layout (requireRole client)
├── (provider)/
│   ├── provider/dashboard, onboarding, profile, services, availability, bookings, requests
│   └── layout (requireRole provider)
├── (admin)/
│   ├── admin/dashboard, users, providers, categories, bookings, payments
│   └── layout (requireRole admin)
├── api/
│   ├── auth/[...all] (Better Auth)
│   ├── attachments/[id] (file serve)
│   ├── bookings/[id]/messages (chat)
│   └── payments/esewa/success|failure (callbacks)
├── search, providers/[id], receipts/[id], dashboard (redirect)
components/
├── ui/ (Button, Card, Input, Field, Label, etc.)
├── booking/, chat/, map/, payment/, pickup/, provider/, request/, search/, admin/, landing/
lib/
├── auth/ (session.ts, email.ts, client.ts)
├── validations/ (auth, provider, client, booking, request, message, admin)
├── booking-rules.ts, esewa.ts, payments.ts, provider.ts, geo.ts, format.ts, scheduling.ts, notify.ts, chat.ts
prisma/
├── schema.prisma (full domain)
├── seed.ts (categories)
└── migrations/0_init/
```

---

## Current Status

**Done**: Core product — auth, roles, provider onboarding, search, booking, chat, payments, quotes, pickup, admin panel.

**Remaining (per TODO-AFTER-MID-DEFENCE.md)**:
- Milestone 9: Notifications (bell icon, reminders, cron)
- Milestone 10: Reviews, complaints, earnings charts, admin reports
- Milestone 11: Unit tests (Vitest), system tests (Playwright), deployment (move uploads off disk, Vercel + Neon)
- Landing page polish, UI/UX improvements, accessibility, mobile
- Fixes: ESLint config, migration baseline, provider booking permission, expired booking auto-cancel
- Report/presentation preparation