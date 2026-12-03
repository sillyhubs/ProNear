"use client"

import { LayoutDashboard, LogInIcon, LogOutIcon, MapPin, Search } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { routes } from "@/lib/routes"

const Navbar = () => {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()

  async function handleLogout() {
    await authClient.signOut()
    router.push(routes.home)
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur print:hidden">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link
          href={routes.home}
          className="flex items-center gap-1.5 text-lg font-bold"
        >
          <MapPin className="size-5 text-primary" aria-hidden />
          ProNear
        </Link>

        {isPending ? null : session ? (
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href={routes.search}>
                <Search aria-hidden />
                Find services
              </Link>
            </Button>
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {session.user.name}
            </span>
            <Button asChild variant="ghost" size="sm">
              <Link href={routes.dashboard}>
                <LayoutDashboard aria-hidden />
                Dashboard
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOutIcon aria-hidden />
              Log out
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href={routes.search}>
                <Search aria-hidden />
                Find services
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={routes.login}>
                <LogInIcon aria-hidden />
                Log in
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href={routes.signup}>Sign up</Link>
            </Button>
          </div>
        )}
      </nav>
    </header>
  )
}

export default Navbar
