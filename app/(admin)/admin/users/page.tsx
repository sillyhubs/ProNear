import { Search } from "lucide-react"
import Link from "next/link"

import { UserActions } from "@/components/admin/user-actions"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Prisma } from "@/generated/prisma/client"
import { requireRole } from "@/lib/auth/session"
import { formatDate } from "@/lib/format"
import prisma from "@/lib/prisma"
import { normalizeRole, routes } from "@/lib/routes"
import { cn } from "@/lib/utils"

const tabs = ["all", "client", "provider", "admin", "banned"] as const
type Tab = (typeof tabs)[number]

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; q?: string }>
}) {
  const { user: me } = await requireRole("admin")
  const { role, q = "" } = await searchParams
  const tab: Tab = tabs.includes(role as Tab) ? (role as Tab) : "all"
  const query = q.trim()

  const where: Prisma.UserWhereInput = {
    ...(tab === "banned" ? { banned: true } : tab === "all" ? {} : { role: tab }),
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  }

  const users = await prisma.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      banned: true,
      banReason: true,
      createdAt: true,
      providerProfile: { select: { id: true, verifyStatus: true } },
      _count: { select: { bookings: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  })

  const tabHref = (t: Tab) => {
    const params = new URLSearchParams({ role: t })
    if (query) params.set("q", query)
    return `${routes.adminUsers}?${params}`
  }

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Users</h1>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1 text-sm sm:w-fit">
          {tabs.map((t) => (
            <Link
              key={t}
              href={tabHref(t)}
              className={cn(
                "flex-1 rounded-md px-3 py-1.5 text-center capitalize",
                t === tab ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t}
            </Link>
          ))}
        </div>
        <form action={routes.adminUsers} className="flex gap-2">
          <input type="hidden" name="role" value={tab} />
          <Input name="q" defaultValue={query} placeholder="Search name or email" aria-label="Search users" className="h-9 sm:w-64" />
          <Button type="submit" variant="outline" size="icon-lg" aria-label="Search">
            <Search aria-hidden />
          </Button>
        </form>
      </div>

      {users.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">No users found.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">User</th>
                <th className="px-4 py-2.5 font-medium">Details</th>
                <th className="px-4 py-2.5 font-medium">Joined</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Role / actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((u) => {
                const r = normalizeRole(u.role)
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">
                        {u.name}
                        {u.id === me.id && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}
                      </p>
                      <p className="text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      {r === "provider" ? (
                        u.providerProfile ? (
                          <Link
                            href={`${routes.adminProviders}/${u.providerProfile.id}`}
                            className="inline-flex items-center gap-1.5 hover:underline"
                          >
                            Provider profile <StatusBadge status={u.providerProfile.verifyStatus} />
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">No profile yet</span>
                        )
                      ) : r === "client" ? (
                        <span className="tabular-nums">{u._count.bookings} bookings</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      {u.banned ? (
                        <span title={u.banReason ?? undefined}>
                          <StatusBadge status="BANNED" />
                        </span>
                      ) : (
                        <StatusBadge status="ACTIVE" />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {u.id === me.id ? (
                        <p className="text-right capitalize text-muted-foreground">{r}</p>
                      ) : (
                        <UserActions userId={u.id} name={u.name} role={r} banned={!!u.banned} />
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
