"use client"

import { Loader2, LocateFixed, Search } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import type { LatLng } from "@/lib/geo"
import { RADII, type Sort } from "@/lib/search-options"

const sortLabels: Record<Sort, string> = {
  recommended: "Recommended",
  distance: "Nearest",
  price: "Lowest price",
  rating: "Top rated",
}

export function SearchFilters({
  categories,
  values,
  location,
  locationSource,
}: {
  categories: { slug: string; name: string }[]
  values: { q: string; category: string; radius: number; sort: Sort }
  location: LatLng | null
  locationSource: "url" | "profile" | null
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const latRef = useRef<HTMLInputElement>(null)
  const lngRef = useRef<HTMLInputElement>(null)
  const [locating, setLocating] = useState(false)

  function submit() {
    formRef.current?.requestSubmit()
  }

  function locate() {
    if (!navigator.geolocation) {
      toast.error("Your browser does not support location")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (latRef.current) latRef.current.value = pos.coords.latitude.toFixed(6)
        if (lngRef.current) lngRef.current.value = pos.coords.longitude.toFixed(6)
        setLocating(false)
        submit()
      },
      () => {
        toast.error("Could not get your location")
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <form ref={formRef} action="/search" method="get" className="flex flex-col gap-3">
      <input ref={latRef} type="hidden" name="lat" defaultValue={locationSource === "url" ? location?.lat : undefined} />
      <input ref={lngRef} type="hidden" name="lng" defaultValue={locationSource === "url" ? location?.lng : undefined} />

      <div className="flex gap-2">
        <Input
          name="q"
          defaultValue={values.q}
          placeholder="What do you need? e.g. plumber, wiring, tractor"
          aria-label="Search services"
          className="h-10"
        />
        <Button type="submit" size="lg" className="h-10">
          <Search aria-hidden />
          <span className="hidden sm:inline">Search</span>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          name="category"
          defaultValue={values.category}
          onChange={submit}
          aria-label="Category"
          className="w-auto"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          name="radius"
          defaultValue={String(values.radius)}
          onChange={submit}
          aria-label="Distance"
          className="w-auto"
        >
          {RADII.map((r) => (
            <option key={r} value={r}>
              Within {r} km
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          name="sort"
          defaultValue={values.sort}
          onChange={submit}
          aria-label="Sort by"
          className="w-auto"
        >
          {(Object.keys(sortLabels) as Sort[]).map((s) => (
            <option key={s} value={s}>
              {sortLabels[s]}
            </option>
          ))}
        </NativeSelect>
        <Button type="button" variant="outline" size="sm" onClick={locate} disabled={locating}>
          {locating ? <Loader2 className="animate-spin" aria-hidden /> : <LocateFixed aria-hidden />}
          Use my location
        </Button>
        <span className="text-sm text-muted-foreground">
          {locationSource === "url"
            ? "Near your current location"
            : locationSource === "profile"
              ? "Near your saved address"
              : "Set a location to see distances"}
        </span>
      </div>
    </form>
  )
}
