# ProNear: To Do After the Mid Defence

Everything left before the final defence. The milestone numbers match [PROJECT_PLAN.md](PROJECT_PLAN.md) §11.

## Where we are

**Done**
- **Milestones 1–8:** setup and roles, database, provider onboarding, maps and search, booking, chat with file sharing, eSewa payment and receipts, custom quotes and pickup.
- **Admin pages:** dashboard, users, providers, categories, bookings, payments.

**Left**
- **Milestone 9:** notifications.
- **Milestone 10:** reviews, complaints, earnings and reports.
- **Milestone 11:** tests and deployment.
- Landing page and UI/UX polish.
- The fixes listed below.

---

## 1. Milestone 9: Notifications

- [ ] `lib/notify.ts`: `notify(userId, type, title, body, link)` writes a `Notification` row.
- [ ] Call it on every event:
  - [ ] Booking: created, accepted, rejected, cancelled, started, completed
  - [ ] New chat message (one notification per conversation burst, not one per message)
  - [ ] Payment: success, failed
  - [ ] Custom request: received, quoted, declined, accepted
  - [ ] Pickup: scheduled, picked up, delivered
  - [ ] Provider verified or rejected (already writes a row, so move it to `notify()`)
- [ ] Bell icon in the navbar with an unread count, checked every 15–30 s with TanStack Query
- [ ] Notifications dropdown (latest 10) and a `/notifications` page with "Mark all as read"
- [ ] Reminders for bookings starting within 24 h. Option 1: check when the dashboard loads. Option 2: a Vercel Cron route at `app/api/cron/reminders`.

## 2. Milestone 10: Reviews, complaints, earnings, reports

**Reviews**
- [ ] Client can rate (1–5 stars) and comment once per booking, only after it is COMPLETED and paid
- [ ] Show reviews on the provider page, with the average rating already used in search ranking
- [ ] Provider can see their reviews on their dashboard

**Complaints**
- [ ] Client or provider can file a complaint (subject, details, optional booking)
- [ ] `/client/complaints` and `/provider/complaints` to track status
- [ ] Admin `/admin/complaints`: list, filter OPEN / IN_REVIEW / RESOLVED, add an admin note, change the status

**Provider earnings** (Chart.js: install `chart.js` and `react-chartjs-2`)
- [ ] `/provider/earnings`: total earned, this month, number of paid jobs, unpaid amount
- [ ] Monthly earnings bar chart
- [ ] Table of paid bookings with links to receipts

**Admin reports**
- [ ] `/admin/reports`: bookings over time, revenue by month, top categories, most active providers
- [ ] Date range filter (last 30 days, 6 months, 1 year)

## 3. Milestone 11: Tests and deployment

**Unit tests (Vitest)**
- [ ] `calculateAmount()`: fixed, hourly, minimum hours, half-hour rounding, pickup fee
- [ ] Scheduling: working-hours check, overlap check, open slots, Nepal time conversion
- [ ] Booking status rules (`lib/booking-rules.ts`)
- [ ] eSewa signature creation and verification, amount matching
- [ ] File type and size validation
- [ ] Login and signup Zod schemas
- [ ] `notify()`

**System tests (Playwright)**
- [ ] Full flow:
  1. Client and provider sign up
  2. Provider adds a service and working hours
  3. Admin verifies the provider
  4. Client searches and books
  5. Provider accepts
  6. They chat and send a file
  7. Provider starts and completes the job
  8. Client pays with eSewa (sandbox)
  9. Client leaves a review
  10. Admin sees it in reports
- [ ] Custom quote flow: request → quote → accept → booking

**Deployment**
- [ ] **Move file uploads off the local disk** (`.uploads/`) to UploadThing or Cloudinary. Vercel deletes local files. Only [lib/storage.ts](lib/storage.ts) needs to change.
- [ ] Deploy on Vercel with the Neon database
- [ ] Set every `.env` value on Vercel, including `APP_URL` (the live URL, used for eSewa return links)
- [ ] Test an eSewa sandbox payment on the live URL
- [ ] Seed demo data (categories, a few verified providers, one client) for the presentation

## 4. Landing page

The current home page ([app/page.tsx](app/page.tsx)) has only a heading, two buttons and four feature cards.

- [ ] **Hero:** clear headline, short subtext, a search box (service + location), and "Find a service" and "Become a provider" buttons
- [ ] **Categories:** grid of active categories with icons, each linking to `/search?category=…`
- [ ] **How it works:** 3–4 steps for clients (search → book → chat → pay) and for providers (sign up → get verified → receive bookings → get paid)
- [ ] **Featured providers:** top-rated verified providers nearby
- [ ] **Trust section:** verified providers, eSewa payment, chat with the provider, receipts
- [ ] **Stats strip:** number of providers, categories, completed bookings (real numbers from the database)
- [ ] **Provider call to action:** "Earn with ProNear" section with a signup button
- [ ] **FAQ:** payment, cancellation, verification, pickup
- [ ] **Footer:** about, contact, links, the college project credit (Lumbini I.C.T. Campus)
- [ ] Logo and favicon (replace the default `favicon.ico`)
- [ ] Page title, meta description and Open Graph image for sharing

## 5. UI/UX polish

**Whole app**
- [ ] `app/not-found.tsx` and `app/error.tsx` with friendly messages and a way back
- [ ] `loading.tsx` skeletons for the dashboards, search, bookings and booking detail pages
- [ ] Replace browser `window.confirm` / `window.prompt` (reject reason, ban reason, decline quote) with styled dialogs (`npx shadcn@latest add alert-dialog dialog`)
- [ ] Empty states with an icon and a next step everywhere a list can be empty
- [ ] Check the dark mode colours on every page
- [ ] Mobile check at phone width: navbar menu, section navs, tables (admin and payments), booking form, chat
- [ ] Mobile navbar with a menu button
- [ ] Accessibility: keyboard focus, form labels, colour contrast, alt text on images

**Client**
- [ ] Dashboard: next booking at the top, quick links to bookings and requests, unpaid bills
- [ ] Search: show "available today" on result cards and remember the last filters
- [ ] Booking form: start on the first date that has open slots instead of always today
- [ ] Profile photo

**Provider**
- [ ] Dashboard: today's jobs, new requests, earnings this month in one view
- [ ] Profile photo, work photos (gallery) on the provider page
- [ ] Upload the verification document as a file instead of pasting a link

**Admin**
- [ ] Search and pagination on Users, Bookings, Payments
- [ ] Booking detail: buttons to cancel a booking or refund a payment when needed

## 6. Fixes and loose ends

- [ ] **Database migrations:** the Neon database has drifted from `prisma/migrations`, and `prisma migrate dev` asks to reset it. Use `npx prisma db push`. Before the final defence, create a clean baseline migration from the current schema.
- [ ] **ESLint:** the project has no `eslint.config.mjs`, so `npm run lint` fails. Add the Next.js flat config.
- [ ] **Providers can't book:** only client accounts can book. Decide whether a provider should be able to book other providers' services.
- [ ] Booking from a quote: if the provider rejects the booking, let the client pick a new time with the same quote.
- [ ] Expired pending bookings (no reply before the start time) could be auto-cancelled with a notification.
- [ ] Tick off finished items in [TODO-PHASE-1.md](TODO-PHASE-1.md)
- [ ] Update [README.md](README.md): features, setup steps, environment variables, test accounts, eSewa sandbox login

## 7. Report and presentation

- [ ] Fix the proposal leftovers (see [PROJECT_PLAN.md](PROJECT_PLAN.md) §14): "KrishiYatra", "farmer", "mill order", the phase list starting at 4
- [ ] Explain in the report that billing uses the scheduled duration; start and complete times are recorded for tracking only
- [ ] Screenshots of every main page for the report
- [ ] Diagrams: ER diagram from the Prisma schema, use case, booking state flow, payment sequence
- [ ] Test results (unit and system) and a list of test cases
- [ ] Demo script and demo accounts (admin, provider, client)
- [ ] Slides for the final defence
