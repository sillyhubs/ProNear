export const SORTS = ["recommended", "distance", "price", "rating"] as const
export type Sort = (typeof SORTS)[number]
export const RADII = [5, 10, 25, 50, 100] as const
