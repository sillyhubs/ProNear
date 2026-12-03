"use client"

import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import type { ActionResult } from "@/lib/action-result"
import { ROLES } from "@/lib/routes"
import { banUser, setUserRole, unbanUser } from "@/server/actions/admin"

export function UserActions({
  userId,
  name,
  role,
  banned,
}: {
  userId: string
  name: string
  role: string
  banned: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function run(action: () => Promise<ActionResult>, success: string) {
    startTransition(async () => {
      const result = await action()
      if (result.ok) {
        toast.success(success)
        router.refresh()
      } else {
        toast.error(result.error)
      }
    })
  }

  function changeRole(next: string) {
    if (next === role) return
    const warning =
      next === "admin"
        ? `Make ${name} an admin? They will get full access to the admin panel.`
        : `Change ${name}'s role to ${next}? They will be signed out.`
    if (!window.confirm(warning)) {
      router.refresh()
      return
    }
    run(() => setUserRole(userId, next), "Role updated")
  }

  function ban() {
    const reason = window.prompt(`Ban ${name}? They will be signed out and can't log in. Reason (optional):`)
    if (reason === null) return
    run(() => banUser(userId, reason), "User banned")
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <NativeSelect
        key={role}
        defaultValue={role}
        disabled={pending}
        onChange={(e) => changeRole(e.target.value)}
        aria-label={`Role for ${name}`}
        className="w-28 capitalize"
      >
        {ROLES.map((r) => (
          <option key={r} value={r} className="capitalize">
            {r}
          </option>
        ))}
      </NativeSelect>
      {banned ? (
        <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => unbanUser(userId), "User unbanned")}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          Unban
        </Button>
      ) : (
        <Button variant="destructive" size="sm" disabled={pending} onClick={ban}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          Ban
        </Button>
      )}
    </div>
  )
}
