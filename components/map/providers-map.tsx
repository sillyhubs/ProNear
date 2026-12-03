"use client"

import "leaflet/dist/leaflet.css"

import L from "leaflet"
import Link from "next/link"
import { useEffect } from "react"
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet"

import { NEPAL_CENTER, type LatLng } from "@/lib/geo"

import { pinIcon, TILE_ATTRIBUTION, TILE_URL } from "./map-pin"

export type MapProvider = {
  id: string
  name: string
  lat: number
  lng: number
  href: string
  subtitle?: string
}

function FitBounds({ points }: { points: LatLng[] }) {
  const map = useMap()
  const key = points.map((p) => `${p.lat},${p.lng}`).join("|")
  useEffect(() => {
    const list = key ? key.split("|").map((s) => s.split(",").map(Number) as [number, number]) : []
    if (list.length === 0) return
    if (list.length === 1) {
      map.setView(list[0], 14)
      return
    }
    map.fitBounds(L.latLngBounds(list), { padding: [32, 32] })
  }, [map, key])
  return null
}

export default function ProvidersMap({
  providers,
  userLocation,
}: {
  providers: MapProvider[]
  userLocation: LatLng | null
}) {
  const points = [...providers, ...(userLocation ? [userLocation] : [])]
  const center = userLocation ?? providers[0] ?? NEPAL_CENTER

  return (
    <MapContainer center={[center.lat, center.lng]} zoom={11} scrollWheelZoom className="size-full">
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
      <FitBounds points={points} />
      {userLocation && (
        <Marker position={[userLocation.lat, userLocation.lng]} icon={pinIcon("user")}>
          <Popup>You are here</Popup>
        </Marker>
      )}
      {providers.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={pinIcon()}>
          <Popup>
            <div className="flex flex-col gap-0.5">
              <Link href={p.href} className="font-semibold">
                {p.name}
              </Link>
              {p.subtitle && <span>{p.subtitle}</span>}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
