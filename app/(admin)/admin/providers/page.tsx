import Link from "next/link"

import { StatusBadge } from "@/components/status-badge"
import type { VerifyStatus } from "@/generated/prisma/client"
import { requireRole } from "@/lib/auth/session"
import { formatDate } from "@/lib/format"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { cn } from "@/lib/utils"

const tabs = ["PENDING", "VERIFIED", "REJECTED", "ALL"] as const
type Tab = (typeof tabs)[number]

export default async function AdminProvidersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  await requireRole("admin")
  const { status } = await searchParams
  const tab: Tab = tabs.includes(status as Tab) ? (status as Tab) : "PENDING"

  const providers = await prisma.providerProfile.findMany({
    where: tab === "ALL" ? {} : { verifyStatus: tab as VerifyStatus },
    include: {
      user: { select: { name: true, email: true } },
      _count: { select: { services: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Providers</h1>

      <div className="flex gap-1 rounded-lg bg-muted p-1 text-sm sm:w-fit">
        {tabs.map((t) => (
          <Link
            key={t}
            href={`${routes.adminProviders}?status=${t}`}
            className={cn(
              "flex-1 rounded-md px-3 py-1.5 text-center capitalize",
              t === tab ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.toLowerCase()}
          </Link>
        ))}
      </div>

      {providers.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          No {tab === "ALL" ? "" : tab.toLowerCase()} providers.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Provider</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Address</th>
                <th className="px-4 py-2.5 text-right font-medium">Services</th>
                <th className="px-4 py-2.5 font-medium">Joined</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {providers.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{p.businessName ?? p.user.name}</p>
                    <p className="text-muted-foreground">{p.user.email}</p>
                  </td>
                  <td className="px-4 py-3 capitalize">{p.type.toLowerCase()}</td>
                  <td className="px-4 py-3">{p.address}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{p._count.services}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(p.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.verifyStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`${routes.adminProviders}/${p.id}`}
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
