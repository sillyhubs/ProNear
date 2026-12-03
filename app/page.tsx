import { CalendarCheck, CreditCard, MapPin, MessageSquare } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { routes } from "@/lib/routes"

const features = [
  {
    Icon: MapPin,
    title: "Find nearby pros",
    text: "Plumbers, electricians, equipment rental and more, near you.",
  },
  {
    Icon: CalendarCheck,
    title: "Book a time slot",
    text: "Clear fixed or hourly pricing before you confirm.",
  },
  {
    Icon: MessageSquare,
    title: "Chat & share files",
    text: "Talk directly with your provider about the job.",
  },
  {
    Icon: CreditCard,
    title: "Pay with eSewa",
    text: "Digital bills and secure online payment.",
  },
]

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4">
      <section className="flex flex-col items-center gap-6 py-20 text-center md:py-28">
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
          Local services, booked in minutes.
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          ProNear connects you with trusted service providers across Nepal:
          transparent pricing, real-time updates and eSewa payments.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href={routes.search}>Find a service</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={`${routes.signup}?as=provider`}>Become a provider</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 pb-20 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ Icon, title, text }) => (
          <div key={title} className="rounded-xl border p-5">
            <Icon className="mb-3 size-6 text-primary" aria-hidden />
            <h2 className="font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>
    </main>
  )
}
