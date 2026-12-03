# ProNear: Build Plan

The **Web-Based Service Booking and Management System** from the project proposal (Lumbini I.C.T. Campus). This file turns the proposal into a build checklist for this codebase.

---

## 1. What we are building

Clients find nearby service providers (plumbers, electricians, equipment rental, and so on). They book a time slot, chat with the provider and share files, and pay through **eSewa** when the job is done. Providers, who can be individuals or companies, manage their services, prices, availability and earnings. A **super admin** verifies providers and monitors everything.

**Roles:** `client`, `provider`, `admin`

## 2. Tech stack

| Need | Tool | Status |
|---|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript | ✅ done |
| Styling/UI | Tailwind v4, shadcn/ui, Sonner, next-themes | ✅ done |
| Database | PostgreSQL + Prisma 7 | ✅ set up (auth tables only) |
| Auth | Better Auth (email/password + admin plugin) | ✅ partly done (roles not wired) |
| Forms | React Hook Form + Zod | ✅ done |
| Data fetching | TanStack Query | ✅ done |
| Maps | Google Maps JS API (`@vis.gl/react-google-maps`) | ⬜ todo |
| Payments | eSewa ePay v2 | ⬜ todo |
| Charts | Chart.js (`react-chartjs-2`) | ⬜ todo |
| File uploads | UploadThing or Cloudinary (free tier) | ⬜ todo |
| Testing | Vitest (unit) + Playwright (system) | ⬜ todo |

> If Google Maps billing setup is a problem, Leaflet + OpenStreetMap is a free fallback. The proposal names Google Maps, so try it first.

## 3. Fixes to the existing code first

- [ ] `app/(auth)/layout.tsx` sends **every** logged-in user to `/admin/dashboard`, and the admin layout then kicks non-admins to `/`. Redirect by role instead: admin → `/admin`, provider → `/provider`, client → `/client`.
- [ ] Typo `min-h-sceen` → `min-h-screen` in `app/layout.tsx`.
- [ ] Remove the placeholder `Post` model and the template home page.
- [ ] Rename `litcentral` → `pronear` in `package.json`.
- [ ] Add `.env` (see §9), then run `npm install`, `npx prisma generate` and `npx prisma migrate dev`.
- [ ] Add `proxy.ts` (Next 16 middleware) for fast role-based route guards. Keep the server-side checks in layouts and actions too.

## 4. Database schema (add to `prisma/schema.prisma`)

Keep the Better Auth models (`User`, `Session`, `Account`, `Verification`) and add relations to `User`. Store money as `Decimal(10,2)` in NPR.

```prisma
enum ProviderType   { INDIVIDUAL COMPANY }
enum VerifyStatus   { PENDING VERIFIED REJECTED }
enum PricingModel   { FIXED HOURLY }
enum BookingStatus  { PENDING ACCEPTED REJECTED IN_PROGRESS COMPLETED CANCELLED }
enum PaymentStatus  { UNPAID PENDING PAID FAILED }
enum PickupStatus   { REQUESTED SCHEDULED PICKED_UP DELIVERED CANCELLED }
enum QuoteStatus    { REQUESTED QUOTED ACCEPTED DECLINED }
enum ComplaintStatus { OPEN IN_REVIEW RESOLVED }

model ClientProfile {
  id        String  @id @default(cuid())
  userId    String  @unique
  user      User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  phone     String?
  address   String?
  lat       Float?
  lng       Float?
}

model ProviderProfile {
  id           String       @id @default(cuid())
  userId       String       @unique
  user         User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  type         ProviderType @default(INDIVIDUAL)
  businessName String?
  bio          String?
  phone        String
  address      String
  lat          Float
  lng          Float
  serviceRadiusKm Int       @default(10)
  verifyStatus VerifyStatus @default(PENDING)
  documentUrl  String?      // citizenship / PAN for verification
  services     ProviderService[]
  availability Availability[]
  bookings     Booking[]
  createdAt    DateTime     @default(now())
}

model ServiceCategory {               // managed by admin
  id       String  @id @default(cuid())
  name     String  @unique
  icon     String?
  services ProviderService[]
}

model ProviderService {               // provider's multi-service catalog
  id           String          @id @default(cuid())
  providerId   String
  provider     ProviderProfile @relation(fields: [providerId], references: [id], onDelete: Cascade)
  categoryId   String
  category     ServiceCategory @relation(fields: [categoryId], references: [id])
  title        String
  description  String?
  pricingModel PricingModel
  rate         Decimal         @db.Decimal(10, 2) // fixed price OR per-hour rate
  minHours     Int             @default(1)
  isActive     Boolean         @default(true)
  bookings     Booking[]
}

model Availability {                  // weekly working hours
  id         String          @id @default(cuid())
  providerId String
  provider   ProviderProfile @relation(fields: [providerId], references: [id], onDelete: Cascade)
  dayOfWeek  Int             // 0 = Sunday
  startTime  String          // "09:00"
  endTime    String          // "17:00"
}

model Booking {
  id          String          @id @default(cuid())
  clientId    String
  client      User            @relation("ClientBookings", fields: [clientId], references: [id])
  providerId  String
  provider    ProviderProfile @relation(fields: [providerId], references: [id])
  serviceId   String
  service     ProviderService @relation(fields: [serviceId], references: [id])
  startAt     DateTime
  endAt       DateTime
  address     String
  lat         Float
  lng         Float
  notes       String?
  status      BookingStatus   @default(PENDING)
  amount      Decimal         @db.Decimal(10, 2) // calculated, see §6
  startedAt   DateTime?       // server timestamps
  completedAt DateTime?
  messages    Message[]
  payment     Payment?
  review      Review?
  pickup      PickupRequest?
  createdAt   DateTime        @default(now())
  @@index([providerId, startAt])
}

model CustomRequest {                 // "request a custom service" → provider quotes
  id          String      @id @default(cuid())
  clientId    String
  providerId  String
  description String
  materials   String?     // material quantities etc.
  quotedPrice Decimal?    @db.Decimal(10, 2)
  status      QuoteStatus @default(REQUESTED)
  bookingId   String?     @unique // set when the client accepts the quote
  createdAt   DateTime    @default(now())
}

model PickupRequest {                 // optional logistics
  id             String       @id @default(cuid())
  bookingId      String       @unique
  booking        Booking      @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  pickupAddress  String
  dropoffAddress String
  scheduledAt    DateTime?
  fee            Decimal      @default(0) @db.Decimal(10, 2)
  status         PickupStatus @default(REQUESTED)
}

model Message {
  id          String       @id @default(cuid())
  bookingId   String
  booking     Booking      @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  senderId    String
  body        String?
  attachments Attachment[]
  readAt      DateTime?
  createdAt   DateTime     @default(now())
  @@index([bookingId, createdAt])
}

model Attachment {
  id        String  @id @default(cuid())
  messageId String
  message   Message @relation(fields: [messageId], references: [id], onDelete: Cascade)
  url       String
  fileName  String
  mimeType  String
  size      Int
}

model Payment {
  id              String        @id @default(cuid())
  bookingId       String        @unique
  booking         Booking       @relation(fields: [bookingId], references: [id])
  amount          Decimal       @db.Decimal(10, 2)
  transactionUuid String        @unique // sent to eSewa
  esewaRefId      String?       // returned by eSewa
  status          PaymentStatus @default(PENDING)
  rawResponse     Json?
  paidAt          DateTime?
  createdAt       DateTime      @default(now())
}

model Review {
  id        String   @id @default(cuid())
  bookingId String   @unique
  booking   Booking  @relation(fields: [bookingId], references: [id])
  rating    Int      // 1–5
  comment   String?
  createdAt DateTime @default(now())
}

model Notification {
  id        String   @id @default(cuid())
  userId    String
  type      String   // BOOKING_ACCEPTED, PAYMENT_SUCCESS, NEW_MESSAGE, ...
  title     String
  body      String
  link      String?
  readAt    DateTime?
  createdAt DateTime @default(now())
  @@index([userId, readAt])
}

model Complaint {
  id         String          @id @default(cuid())
  userId     String
  bookingId  String?
  subject    String
  body       String
  status     ComplaintStatus @default(OPEN)
  adminNote  String?
  createdAt  DateTime        @default(now())
}
```

## 5. Modules and pages

### Module 1: Client (`app/(client)/client/...`)
- [ ] Register and log in. Choose **Client** or **Provider** on signup.
- [ ] Profile: phone, address, map pin
- [ ] **Search** nearby services by category, keyword and distance, with a list view and a map view
- [ ] Provider page: services, prices, ratings, location, available slots
- [ ] **Book** a slot. The price is shown before confirming.
- [ ] Request a **custom service** and accept or decline the quote
- [ ] Request optional **pickup/logistics**
- [ ] Booking list and detail page: status, chat, files, route to the provider
- [ ] View the bill → **pay with eSewa** → see the receipt
- [ ] Payment history
- [ ] Review and rating after completion
- [ ] File a complaint

### Module 2: Provider (`app/(provider)/provider/...`)
- [ ] Onboarding: individual or company, business name, location pin, verification document
- [ ] **Service catalog** CRUD: category, title, FIXED or HOURLY, rate
- [ ] **Weekly availability** editor
- [ ] Incoming bookings: **accept or reject**. Overlapping bookings are blocked.
- [ ] Booking detail: client location and route, chat, files, **Start** and **Complete** buttons with confirmation prompts
- [ ] Custom requests: send a quote with materials and price. Update pickup status.
- [ ] **Earnings dashboard** (Chart.js): totals and a monthly chart

### Module 3: Super Admin (`app/(admin)/admin/...`)
- [ ] Manage users: list, ban/unban, set role (Better Auth admin plugin)
- [ ] **Verify providers**: view the document, approve or reject
- [ ] Manage service categories
- [ ] View all bookings and payments
- [ ] Complaints: review and resolve
- [ ] **Reports** (Chart.js): bookings over time, revenue, top categories, provider activity

### Module 4: Scheduling and billing (`lib/billing.ts`, `lib/scheduling.ts`), see §6
### Module 5: Maps and location (`components/map/*`, `lib/geo.ts`), see §7
### Module 6: Payment (`lib/esewa.ts`, `app/api/payments/esewa/*`), see §8
### Module 7: Notifications (`lib/notify.ts`)
- [ ] `notify(userId, type, title, body, link)` writes a `Notification` row. Call it on every event: booking created, accepted or rejected, reminder, started, completed, pickup scheduled, new message, payment due, payment success.
- [ ] Bell icon in the navbar with an unread count. Poll every 15–30 s with TanStack Query.
- [ ] Reminders: send them when the dashboard loads (simple), or from a Vercel Cron route (`app/api/cron/reminders`) for bookings starting within 24 h.

## 6. Core business rules

**Billing (`lib/billing.ts`):**
```
FIXED  → amount = rate
HOURLY → amount = rate × max(minHours, ceil((endAt − startAt) in hours, to 0.5h))
total  = amount + pickup.fee (if any)
custom → amount = accepted quotedPrice
```
Always calculate on the **server**. Never trust a price sent by the client.

**Booking lifecycle:**
```
PENDING ──accept──▶ ACCEPTED ──start──▶ IN_PROGRESS ──complete──▶ COMPLETED ──pay──▶ (payment PAID)
   └─reject─▶ REJECTED        └─cancel─▶ CANCELLED
```
- Only the provider can accept, reject, start or complete. Only the client can cancel while the booking is PENDING or ACCEPTED.
- **No overlap:** on create and on accept, check inside a `prisma.$transaction` that no ACCEPTED or IN_PROGRESS booking for the provider overlaps `[startAt, endAt)`.
- The slot must fall inside the provider's `Availability` and must be in the future.
- `startedAt` and `completedAt` use server time, so a booking can only be started once.
- A review is allowed only once per booking, only after it is COMPLETED, and only by its client.

**Provider recommendation (search ranking):**
```
score = 0.4·(1 − distance/maxDistance) + 0.3·(avgRating/5) + 0.2·(1 − price/maxPrice) + 0.1·(availableSoon ? 1 : 0)
```
Show only providers that are `VERIFIED` and have an active service.

## 7. Maps

- Env: `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. Enable the Maps JavaScript, Geocoding, Places and Routes (or Distance Matrix) APIs.
- `LocationPicker`: draggable pin with address autocomplete. Used in the client profile, provider onboarding and booking.
- `ProvidersMap`: markers for search results.
- `RouteMap`: shown on the booking detail page with route, distance and ETA. **Show the exact client location to the provider only after the booking is accepted.**
- Server-side distance filtering uses Haversine in `lib/geo.ts`, so search costs no API calls.
- Fallback: when the map fails to load, show the address text and a "Open in Google Maps" link.

## 8. eSewa payment (ePay v2)

Test credentials (sandbox): product code `EPAYTEST`, secret key `8gBm/:&EnhH.1/q`. Verify these on developer.esewa.com.np.

Flow:
1. Client clicks **Pay** → the server action creates a `Payment` (PENDING) with a unique `transactionUuid`.
2. Build the signature: `HMAC-SHA256(secret, "total_amount=X,transaction_uuid=Y,product_code=Z")`, base64-encoded.
3. Auto-submit a form POST to `https://rc-epay.esewa.com.np/api/epay/main/v2/form` with: `amount, tax_amount, total_amount, transaction_uuid, product_code, product_service_charge, product_delivery_charge, success_url, failure_url, signed_field_names, signature`.
4. Success → eSewa redirects to `success_url?data=<base64 JSON>`. Decode it, **verify its signature**, then **also call the status API**: `GET https://rc.esewa.com.np/api/epay/transaction/status/?product_code=…&total_amount=…&transaction_uuid=…`.
5. Mark the payment PAID only if the status is `COMPLETE` and the amount matches. Save the `ref_id`, notify both sides and show the receipt.
6. Failure → set the payment to FAILED and let the client retry. A retry needs a new `transactionUuid`.

Production URLs: `epay.esewa.com.np/api/epay/main/v2/form` and `esewa.com.np/api/epay/transaction/status/`.

## 9. Environment variables (`.env`)

```
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=...            # openssl rand -base64 32
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=...
ESEWA_PRODUCT_CODE=EPAYTEST
ESEWA_SECRET_KEY=8gBm/:&EnhH.1/q
ESEWA_FORM_URL=https://rc-epay.esewa.com.np/api/epay/main/v2/form
ESEWA_STATUS_URL=https://rc.esewa.com.np/api/epay/transaction/status/
UPLOADTHING_TOKEN=...             # or CLOUDINARY_*
```

## 10. Folder layout

```
app/
  (auth)/login, signup
  (client)/client/{dashboard,search,providers/[id],bookings/[id],payments,complaints}
  (provider)/provider/{onboarding,dashboard,services,availability,bookings/[id],requests,earnings}
  (admin)/admin/{dashboard,users,providers,categories,bookings,payments,complaints,reports}
  payments/esewa/{success,failure}/page.tsx
  api/auth/[...all], api/uploadthing, api/cron/reminders
components/{ui,map,booking,chat,charts,notifications}
lib/{auth.ts,prisma.ts,billing.ts,scheduling.ts,geo.ts,esewa.ts,notify.ts,permissions.ts}
lib/validations/{auth,booking,service,provider,review}.ts
server/actions/{booking,service,provider,payment,message,review,admin}.ts
tests/{unit,e2e}
```
Use **server actions** for mutations, and check the session and role at the top of every action.

## 11. Build order (milestones)

| # | Milestone | Done when |
|---|---|---|
| 1 | Setup and fixes (§3), roles on signup, role-based redirects and guards | Each role lands on its own dashboard |
| 2 | Schema migration, seed script (categories, demo users) | `npx prisma db seed` works |
| 3 | Provider onboarding, service catalog, availability; admin verification and categories | A verified provider has live services |
| 4 | Maps: location picker, search with distance and ranking, provider page | A client finds providers near them |
| 5 | Booking: create, overlap check, accept/reject, start/complete, billing | Full lifecycle works and the price is correct |
| 6 | Chat and file sharing on bookings | Both sides chat and exchange files |
| 7 | eSewa payment and receipts, payment history | A sandbox payment marks the booking PAID |
| 8 | Custom requests/quotes and pickup logistics | A quote → booking flow works |
| 9 | Notifications (bell and reminders) | Every event in Module 7 creates a notification |
| 10 | Reviews, complaints, provider earnings and admin reports (Chart.js) | Charts show real data |
| 11 | Tests (§12), responsive polish, deploy (Vercel + Neon/Supabase Postgres) | Live URL and passing tests |

## 12. Testing (proposal §3.2)

**Unit (Vitest):** login and signup Zod validation, `calculateAmount()` for every pricing case, the overlap check, the availability check, booking status transitions, file-type and size validation, `notify()`, eSewa signature creation and verification, payment status updates.

**System (Playwright):** client and provider registration → provider adds a service → admin verifies it → client searches on the map and books → provider accepts → chat and file → start/complete → bill → eSewa sandbox payment → notification → review → admin report.

## 13. Risks and handling (proposal §3.3)

| Risk | Handling in code |
|---|---|
| eSewa fails or network drops | PENDING/PAID/FAILED states; verify with the status API before marking PAID; allow retries |
| Overlapping bookings | Transactional overlap check on create and on accept |
| Provider starts or stops at the wrong time | Confirmation dialogs, server timestamps, one active session per booking |
| Maps slow or failing | Text address fallback, lazy-load the map |
| Miscommunication | Chat and files tied to each booking |
| Low bandwidth | Server components, lazy-loaded maps and charts, compressed uploads |

## 14. Notes on the proposal text

The proposal has some copy-paste leftovers from another project. Fix them before submitting:
- §3.1 says "**KrishiYatra** system" instead of ProNear.
- §2.4.2 mentions "**farmer**" and "**mill order**". These should be client and service order.
- §3.3 mentions starting and stopping *service timing*, but billing is based on **scheduled duration**. This plan bills on the scheduled duration and records start and completion only for tracking.
- The numbered Waterfall phase list starts at 4 instead of 1.
