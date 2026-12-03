"use client"

import dynamic from "next/dynamic"

function MapSkeleton() {
  return <div className="h-72 animate-pulse rounded-lg border bg-muted" />
}

export const LocationPicker = dynamic(() => import("./location-picker"), {
  ssr: false,
  loading: MapSkeleton,
})

export const ProvidersMap = dynamic(() => import("./providers-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-muted" />,
})

export const RouteMap = dynamic(() => import("./route-map"), {
  ssr: false,
  loading: MapSkeleton,
})
