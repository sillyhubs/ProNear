# ProNear

Starter scaffold for a Next.js app. This file describes what the **current code** includes; it is not maintained as an evolving project changelog.

## What’s in the box

- **Next.js** (App Router) with **React 19**, **TypeScript**, and **Tailwind CSS v4**.
- **Prisma** with **PostgreSQL** (`pg` + Prisma adapter). Schema lives under `prisma/`; generated client output is configured in `schema.prisma`.
- **Better Auth** for authentication: email/password enabled, **Prisma adapter**, **admin** plugin on the server, **admin** client plugin on the client. The API is mounted at `app/api/auth/[...all]/route.ts`.
- **UI**: shadcn-style primitives under `components/ui/` (Button, Card, Field, Input, etc.), **Sonner** toasts, **next-themes** (see `components/theme-provider.tsx` and root layout).
- **Forms**: **React Hook Form** + **Zod** (`@hookform/resolvers`). Shared validation lives in `lib/validations/`. Login and signup forms use this pattern; email auth calls are wrapped in `lib/auth/email.ts`.
- **Routes**: path constants in `lib/routes.ts` (home, login, signup, admin dashboard).
- **Layouts**: route groups for auth (`app/(auth)/`) and a simple admin area (`app/(admin)/`) with a dashboard placeholder.
- **TanStack Query** (`@tanstack/react-query`): client-side fetching, caching, and server-state sync. The app root wraps content with `QueryClientProvider` via `components/query-provider.tsx`.


## Scripts


| Command          | Description                 |
| ---------------- | --------------------------- |
| `npm run dev`      | Dev server (Turbopack)      |
| `npm run build`    | Production build            |
| `npm run start`    | Run production server       |
| `npm run lint`     | ESLint                      |
| `npm run typecheck`| TypeScript (`tsc --noEmit`) |
| `npm run format`   | Prettier                    |



## Getting started

1. Install dependencies.
2. Set environment variables your app expects (at minimum a **PostgreSQL** URL for Prisma and whatever **Better Auth** needs for your deployment—often a public app URL for the client, e.g. `NEXT_PUBLIC_`*, depending on how you configure `lib/auth-client.ts`).
3. Run Prisma migrations or `db push` against your database.
4. `npm run dev` and open the app.

## shadcn components

To add more UI pieces from shadcn:

```bash
npx shadcn@latest add <component>
```

Components are added under `components/ui/` and imported with `@/components/ui/...`.