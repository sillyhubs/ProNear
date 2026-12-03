import { Plus } from "lucide-react"
import Link from "next/link"

import { ActionButton } from "@/components/action-button"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { formatNpr } from "@/lib/format"
import { requireProviderProfile } from "@/lib/provider"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { deleteService, setServiceActive } from "@/server/actions/provider"

export default async function ProviderServicesPage() {
  const { profile } = await requireProviderProfile()
  const services = await prisma.providerService.findMany({
    where: { providerId: profile.id },
    include: { category: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  })

  return (
    <main className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Services</h1>
        <Button asChild>
          <Link href={`${routes.providerServices}/new`}>
            <Plus aria-hidden />
            Add service
          </Link>
        </Button>
      </div>

      {services.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          No services yet. Add what you offer, with a fixed price or an hourly rate.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Service</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 text-right font-medium">Price</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {services.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{s.title}</p>
                    {s.description && <p className="line-clamp-1 text-muted-foreground">{s.description}</p>}
                  </td>
                  <td className="px-4 py-3">{s.category.name}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                    {formatNpr(s.rate.toString())}
                    {s.pricingModel === "HOURLY" && (
                      <span className="text-muted-foreground"> /hr · min {s.minHours}h</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.isActive ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`${routes.providerServices}/${s.id}/edit`}>Edit</Link>
                      </Button>
                      <ActionButton
                        action={setServiceActive.bind(null, s.id, !s.isActive)}
                        successMessage={s.isActive ? "Service deactivated" : "Service activated"}
                      >
                        {s.isActive ? "Deactivate" : "Activate"}
                      </ActionButton>
                      <ActionButton
                        action={deleteService.bind(null, s.id)}
                        confirmMessage={`Delete "${s.title}"?`}
                        successMessage="Service deleted"
                        variant="destructive"
                      >
                        Delete
                      </ActionButton>
                    </div>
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
