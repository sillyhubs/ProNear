# Phase 1: Setup, Roles & Route Guards

**Goal:** each role (client / provider / admin) can sign up or log in and lands on its own dashboard. Nobody can open another role's pages.

Reference: [PROJECT_PLAN.md](PROJECT_PLAN.md) §3 and §11 (milestone 1).

---

## Already done
- [x] Remove deprecated `baseUrl` from `tsconfig.json`
- [x] Switch from pnpm to npm (lockfile removed, docs updated)
- [x] Create `.env` with placeholders
- [x] Remove the Google sign-in/sign-up buttons
- [x] Write the full ProNear schema in `prisma/schema.prisma`
- [x] Set `admin({ defaultRole: "client", adminRoles: ["admin"] })` in `lib/auth.ts`

## 1. Project setup
- [ ] Fill in `.env`: a real `DATABASE_URL` (local Postgres or Neon/Supabase) and a `BETTER_AUTH_SECRET` from `openssl rand -base64 32`
- [ ] `npm install`
- [ ] `npx prisma migrate dev --name init` (also generates the client into `generated/prisma`)
- [ ] `npm run dev` starts with no errors

## 2. Clean up the starter code
- [ ] `app/layout.tsx`: change `min-h-sceen` to `min-h-screen`
- [ ] `package.json`: change `"name": "litcentral"` to `"pronear"`
- [ ] `app/page.tsx`: replace the "Project ready!" placeholder with a simple ProNear landing page (hero, "Find a service" and "Become a provider" buttons)
- [ ] `README.md`: fix "`npm run dev`and", remove the Google placeholder line, and rename the title to ProNear

## 3. Choose a role at signup
- [ ] `lib/validations/auth.ts`: add `accountType: z.enum(["client", "provider"])` to `signupSchema`
- [ ] `components/signup-form.tsx`: add a Client / Provider toggle (two cards or radio buttons), defaulting to Client
- [ ] `lib/auth/email.ts`: send `accountType` with `authClient.signUp.email(...)`
- [ ] `lib/auth.ts`: in `databaseHooks.user.create.before`, read `accountType` from the request and set `role` to `"provider"` or `"client"`. **Never** allow `"admin"` from the client side.
- [ ] Support `/signup?as=provider` so the landing-page button selects Provider in advance

## 4. Create the admin account
- [ ] `scripts/create-admin.ts`: creates the user with `auth.api.signUpEmail`, then sets `role = "admin"` through Prisma. Read the email and password from env or CLI args.
- [ ] Add `"create-admin": "tsx scripts/create-admin.ts"` to the scripts in `package.json` (install `tsx` as a dev dependency)

## 5. Session and role helpers
- [ ] `lib/routes.ts`: add `clientDashboard: "/client/dashboard"`, `providerDashboard: "/provider/dashboard"`, `providerOnboarding: "/provider/onboarding"` and `dashboard: "/dashboard"`
- [ ] `lib/auth/session.ts`:
  - `getSession()` wraps `auth.api.getSession({ headers: await headers() })`
  - `requireUser()` redirects to `/login` when there is no session
  - `requireRole(role | role[])` redirects to the user's own dashboard when the role is wrong
  - `dashboardPathFor(role)` returns the dashboard path for admin, provider or client
- [ ] `app/dashboard/page.tsx`: server-only. Reads the session and redirects to `dashboardPathFor(role)`. This is the single "where do I go after login" route.

## 6. Layouts and guards
- [ ] `app/(auth)/layout.tsx`: send logged-in users to `dashboardPathFor(role)`, not always to `/admin/dashboard`
- [ ] `app/(admin)/layout.tsx`: use `requireRole("admin")`
- [ ] `app/(admin)/admin/dashboard/page.tsx`: remove the duplicate session check
- [ ] New: `app/(client)/layout.tsx` with `requireRole("client")`, and `app/(client)/client/dashboard/page.tsx` as a placeholder
- [ ] New: `app/(provider)/layout.tsx` with `requireRole("provider")`, `app/(provider)/provider/dashboard/page.tsx` and `app/(provider)/provider/onboarding/page.tsx`, both placeholders
- [ ] Provider dashboard: redirect to `/provider/onboarding` when the provider has no `ProviderProfile` yet. The real onboarding form comes in Phase 3.
- [ ] `proxy.ts` (Next 16 middleware): when the session cookie is missing on `/admin/*`, `/client/*`, `/provider/*` or `/dashboard`, redirect to `/login?next=...`. This is only a quick check; the layouts still check the role on the server.

## 7. Login and logout flow
- [ ] `components/login-form.tsx`: after logging in, go to the `next` param or `/dashboard`, then call `router.refresh()`
- [ ] `components/signup-form.tsx`: after signing up (auto sign-in), go to `/dashboard`. Providers then end up on onboarding.
- [ ] `components/landing/Navbar.tsx`: add a styled bar with the logo, a Dashboard link and the user's name or avatar when logged in, and Login / Sign up when logged out. Logout runs `signOut` and then sends the user to `/`.
- [ ] Show a toast for errors such as a wrong password, an email that already exists, or a banned user

## 8. Done-check
- [ ] `npm run typecheck` and `npm run lint` pass
- [ ] Manual test:
  - [ ] Sign up as a client → lands on `/client/dashboard`
  - [ ] Sign up as a provider → lands on `/provider/onboarding`
  - [ ] Log in as admin (from the script) → lands on `/admin/dashboard`
  - [ ] A client opening `/admin/...` or `/provider/...` is redirected away
  - [ ] Logged out, opening `/client/dashboard` → `/login?next=/client/dashboard` → after login, returns there
  - [ ] A logged-in user opening `/login` is redirected to their dashboard
  - [ ] Logout works from every page
