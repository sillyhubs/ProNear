"use client"

import "leaflet/dist/leaflet.css"

import L from "leaflet"
import { ExternalLink, Navigation } from "lucide-react"
import { useEffect, useState } from "react"
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet"

import {
  formatDuration,
  formatKm,
  googleMapsDirectionsUrl,
  haversineKm,
  type LatLng,
} from "@/lib/geo"

import { pinIcon, TILE_ATTRIBUTION, TILE_URL } from "./map-pin"

type Route = { path: [number, number][]; km: number; seconds: number | null; road: boolean }

function FitRoute({ path }: { path: [number, number][] }) {
  const map = useMap()
  useEffect(() => {
    map.fitBounds(L.latLngBounds(path), { padding: [32, 32] })
  }, [map, path])
  return null
}

export default function RouteMap({
  from,
  to,
  fromLabel = "You",
  toLabel,
}: {
  from: LatLng | null
  to: LatLng
  fromLabel?: string
  toLabel: string
}) {
  const [route, setRoute] = useState<Route | null>(null)

  useEffect(() => {
    if (!from) return
    const straight: Route = {
      path: [
        [from.lat, from.lng],
        [to.lat, to.lng],
      ],
      km: haversineKm(from, to),
      seconds: null,
      road: false,
    }
    const controller = new AbortController()
    fetch(
      `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`,
      { signal: controller.signal }
    )
      .then((r) => r.json())
      .then((data) => {
        const r = data?.routes?.[0]
        if (!r) return setRoute(straight)
        setRoute({
          path: r.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng]),
          km: r.distance / 1000,
          seconds: r.duration,
          road: true,
        })
      })
      .catch((e) => {
        if (e.name !== "AbortError") setRoute(straight)
      })
    return () => controller.abort()
  }, [from, to])

  return (
    <div className="flex flex-col gap-2">
      <div className="h-72 overflow-hidden rounded-lg border">
        <MapContainer center={[to.lat, to.lng]} zoom={14} scrollWheelZoom className="size-full">
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
          <Marker position={[to.lat, to.lng]} icon={pinIcon()}>
            <Popup>{toLabel}</Popup>
          </Marker>
          {from && (
            <Marker position={[from.lat, from.lng]} icon={pinIcon("user")}>
              <Popup>{fromLabel}</Popup>
            </Marker>
          )}
          {route && (
            <>
              <Polyline
                positions={route.path}
                pathOptions={{ color: "#2563eb", weight: 4, dashArray: route.road ? undefined : "6 8" }}
              />
              <FitRoute path={route.path} />
            </>
          )}
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Navigation className="size-4" aria-hidden />
          {!from
            ? "Set your location to see distance and route"
            : !route
              ? "Finding route…"
              : route.road
                ? `${formatKm(route.km)} by road · about ${formatDuration(route.seconds ?? 0)}`
                : `${formatKm(route.km)} straight-line distance`}
        </span>
        <a
          href={googleMapsDirectionsUrl(to, from)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
        >
          Open in Google Maps
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
    </div>
  )
}
