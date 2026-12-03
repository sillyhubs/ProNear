"use client"

import "leaflet/dist/leaflet.css"

import { Loader2, LocateFixed, Search } from "lucide-react"
import { useEffect, useState } from "react"
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NEPAL_CENTER, type LatLng } from "@/lib/geo"

import { pinIcon, TILE_ATTRIBUTION, TILE_URL } from "./map-pin"

type SearchResult = { display_name: string; lat: string; lon: string }

function ClickToMove({ onChange }: { onChange: (v: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onChange({ lat: round(e.latlng.lat), lng: round(e.latlng.lng) })
    },
  })
  return null
}

function FollowValue({ value }: { value: LatLng | null }) {
  const map = useMap()
  useEffect(() => {
    if (value && !map.getBounds().pad(-0.2).contains([value.lat, value.lng])) {
      map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15))
    }
  }, [map, value])
  return null
}

function round(n: number) {
  return Number(n.toFixed(6))
}

export default function LocationPicker({
  value,
  onChange,
  onAddressPick,
  invalid,
}: {
  value: LatLng | null
  onChange: (v: LatLng) => void
  onAddressPick?: (address: string) => void
  invalid?: boolean
}) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [locating, setLocating] = useState(false)

  async function search() {
    if (query.trim().length < 3) return
    setSearching(true)
    try {
      const params = new URLSearchParams({
        q: query,
        format: "jsonv2",
        countrycodes: "np",
        limit: "5",
      })
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`)
      const data: SearchResult[] = await res.json()
      setResults(data)
      if (data.length === 0) toast.error("No places found. Try a nearby town or landmark.")
    } catch {
      toast.error("Place search failed. Click on the map instead.")
    } finally {
      setSearching(false)
    }
  }

  function pick(r: SearchResult) {
    onChange({ lat: round(Number(r.lat)), lng: round(Number(r.lon)) })
    onAddressPick?.(r.display_name.split(",").slice(0, 3).join(",").trim())
    setResults([])
    setQuery("")
  }

  function locate() {
    if (!navigator.geolocation) {
      toast.error("Your browser does not support location")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) })
        setLocating(false)
      },
      () => {
        toast.error("Could not get your location. Search or click on the map.")
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const center = value ?? NEPAL_CENTER

  return (
    <div className="flex flex-col gap-2">
      <div className="relative flex gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              search()
            }
          }}
          placeholder="Search a place, e.g. Gaidakot"
          aria-label="Search a place"
        />
        <Button type="button" variant="outline" onClick={search} disabled={searching} aria-label="Search">
          {searching ? <Loader2 className="animate-spin" aria-hidden /> : <Search aria-hidden />}
        </Button>
        <Button type="button" variant="outline" onClick={locate} disabled={locating}>
          {locating ? <Loader2 className="animate-spin" aria-hidden /> : <LocateFixed aria-hidden />}
          <span className="hidden sm:inline">My location</span>
        </Button>
        {results.length > 0 && (
          <ul className="absolute top-full right-0 left-0 z-1000 mt-1 overflow-hidden rounded-lg border bg-popover text-sm shadow-lg">
            {results.map((r) => (
              <li key={`${r.lat},${r.lon}`}>
                <button
                  type="button"
                  onClick={() => pick(r)}
                  className="w-full px-3 py-2 text-left hover:bg-muted"
                >
                  {r.display_name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div
        className={
          invalid
            ? "h-72 overflow-hidden rounded-lg border border-destructive"
            : "h-72 overflow-hidden rounded-lg border"
        }
      >
        <MapContainer
          center={[center.lat, center.lng]}
          zoom={value ? 15 : 8}
          scrollWheelZoom
          className="size-full"
        >
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
          <ClickToMove onChange={onChange} />
          <FollowValue value={value} />
          {value && (
            <Marker
              position={[value.lat, value.lng]}
              icon={pinIcon()}
              draggable
              eventHandlers={{
                dragend(e) {
                  const p = e.target.getLatLng()
                  onChange({ lat: round(p.lat), lng: round(p.lng) })
                },
              }}
            />
          )}
        </MapContainer>
      </div>
      <p className="text-xs text-muted-foreground">
        {value
          ? `Pinned at ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}. Drag the pin or click the map to adjust.`
          : "Search a place, use your location, or click on the map to drop a pin."}
      </p>
    </div>
  )
}
