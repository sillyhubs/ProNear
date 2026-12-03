import "dotenv/config"

import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"
import type { PricingModel, ProviderType, VerifyStatus } from "@/generated/prisma/client"

const DEMO_PASSWORD = "password123"

const categories = [
  { name: "Plumbing", slug: "plumbing", icon: "Droplets", description: "Pipes, taps, leaks and water tanks" },
  { name: "Electrical", slug: "electrical", icon: "Zap", description: "Wiring, fittings and electrical repairs" },
  { name: "Carpentry", slug: "carpentry", icon: "Hammer", description: "Furniture, doors and woodwork" },
  { name: "Painting", slug: "painting", icon: "PaintRoller", description: "Interior and exterior painting" },
  { name: "Appliance Repair", slug: "appliance-repair", icon: "Refrigerator", description: "Fridge, washing machine, TV and AC" },
  { name: "Cleaning", slug: "cleaning", icon: "Sparkles", description: "Home, office and deep cleaning" },
  { name: "Equipment Rental", slug: "equipment-rental", icon: "Tractor", description: "Machinery and tools with operators" },
  { name: "Vehicle Repair", slug: "vehicle-repair", icon: "Car", description: "Bike and car servicing" },
  { name: "Computer & Mobile", slug: "computer-mobile", icon: "Laptop", description: "Laptop, desktop and phone repair" },
  { name: "Masonry", slug: "masonry", icon: "BrickWall", description: "Construction, tiling and plastering" },
  { name: "Pest Control", slug: "pest-control", icon: "Bug", description: "Termite, insect and rodent control" },
  { name: "Moving & Logistics", slug: "moving-logistics", icon: "Truck", description: "Shifting, pickup and delivery" },
]

type SeedService = {
  category: string
  title: string
  description: string
  pricingModel: PricingModel
  rate: number
  minHours?: number
}

type SeedProvider = {
  name: string
  email: string
  type: ProviderType
  businessName?: string
  bio: string
  phone: string
  address: string
  lat: number
  lng: number
  verifyStatus: VerifyStatus
  services: SeedService[]
}

const providers: SeedProvider[] = [
  {
    name: "Ram Bahadur Thapa",
    email: "ram.plumber@pronear.test",
    type: "INDIVIDUAL",
    bio: "Licensed plumber with 10 years of experience in Chitwan and Nawalpur.",
    phone: "9845000001",
    address: "Gaidakot-04, Nawalpur",
    lat: 27.7005,
    lng: 84.3792,
    verifyStatus: "VERIFIED",
    services: [
      { category: "plumbing", title: "Leak repair", description: "Fix leaking taps, pipes and joints", pricingModel: "HOURLY", rate: 500, minHours: 1 },
      { category: "plumbing", title: "Water tank installation", description: "Install and connect a new rooftop tank", pricingModel: "FIXED", rate: 3500 },
    ],
  },
  {
    name: "Sita Sharma",
    email: "sita.electric@pronear.test",
    type: "INDIVIDUAL",
    bio: "Electrician for homes and small shops. Inverter and solar setup.",
    phone: "9845000002",
    address: "Narayangarh, Bharatpur-10, Chitwan",
    lat: 27.6866,
    lng: 84.4327,
    verifyStatus: "VERIFIED",
    services: [
      { category: "electrical", title: "House wiring check", description: "Inspect and repair faulty wiring", pricingModel: "HOURLY", rate: 600, minHours: 1 },
      { category: "electrical", title: "Inverter installation", description: "Install inverter with battery connection", pricingModel: "FIXED", rate: 2500 },
      { category: "appliance-repair", title: "Fan and light repair", description: "Ceiling fan, tube light and switch repair", pricingModel: "FIXED", rate: 400 },
    ],
  },
  {
    name: "Hari Gurung",
    email: "chitwan.services@pronear.test",
    type: "COMPANY",
    businessName: "Chitwan Home Services Pvt. Ltd.",
    bio: "Multi-service company: cleaning, painting, pest control and moving.",
    phone: "056-520001",
    address: "Bharatpur-02, Chitwan",
    lat: 27.6776,
    lng: 84.4351,
    verifyStatus: "VERIFIED",
    services: [
      { category: "cleaning", title: "Deep home cleaning", description: "Full house deep clean with equipment", pricingModel: "HOURLY", rate: 800, minHours: 3 },
      { category: "painting", title: "Room painting", description: "One room interior painting, paint excluded", pricingModel: "FIXED", rate: 6000 },
      { category: "pest-control", title: "Termite treatment", description: "Anti-termite treatment for one house", pricingModel: "FIXED", rate: 5000 },
      { category: "moving-logistics", title: "House shifting", description: "Mini truck with two helpers", pricingModel: "HOURLY", rate: 1500, minHours: 2 },
    ],
  },
  {
    name: "Bikash Adhikari",
    email: "bikash.rental@pronear.test",
    type: "COMPANY",
    businessName: "Nawalpur Equipment Rental",
    bio: "Tractor, JCB and mixer rental with experienced operators.",
    phone: "9845000004",
    address: "Kawasoti-05, Nawalpur",
    lat: 27.6433,
    lng: 84.1219,
    verifyStatus: "VERIFIED",
    services: [
      { category: "equipment-rental", title: "Tractor with operator", description: "Ploughing and hauling", pricingModel: "HOURLY", rate: 2000, minHours: 2 },
      { category: "equipment-rental", title: "Concrete mixer rental", description: "Mixer with operator for construction", pricingModel: "HOURLY", rate: 1200, minHours: 4 },
    ],
  },
  {
    name: "Suman KC",
    email: "suman.tech@pronear.test",
    type: "INDIVIDUAL",
    bio: "Laptop, desktop and mobile repair. Home visits available.",
    phone: "9845000005",
    address: "Ratnanagar-01, Chitwan",
    lat: 27.6195,
    lng: 84.5105,
    verifyStatus: "PENDING",
    services: [
      { category: "computer-mobile", title: "Laptop servicing", description: "Cleaning, thermal paste and OS reinstall", pricingModel: "FIXED", rate: 1500 },
      { category: "computer-mobile", title: "Mobile screen replacement", description: "Labour only, screen price extra", pricingModel: "FIXED", rate: 800 },
    ],
  },
]

const clients = [
  { name: "Ayush Sapkota", email: "ayush@pronear.test", phone: "9846000001", address: "Gaidakot-02, Nawalpur", lat: 27.7091, lng: 84.3901 },
  { name: "Gopi Nath Chalise", email: "gopi@pronear.test", phone: "9846000002", address: "Bharatpur-05, Chitwan", lat: 27.6831, lng: 84.4252 },
]

const workingHours = [0, 1, 2, 3, 4, 5].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: "09:00",
  endTime: "18:00",
}))

async function ensureUser(name: string, email: string, role: "client" | "provider" | "admin") {
  let user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    await auth.api.signUpEmail({ body: { name, email, password: DEMO_PASSWORD } })
    user = await prisma.user.findUniqueOrThrow({ where: { email } })
  }
  return prisma.user.update({
    where: { id: user.id },
    data: { role, emailVerified: true },
  })
}

async function main() {
  for (const c of categories) {
    await prisma.serviceCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon, description: c.description },
      create: c,
    })
  }
  const categoryIds = Object.fromEntries(
    (await prisma.serviceCategory.findMany()).map((c) => [c.slug, c.id])
  )
  console.log(`✔ ${categories.length} categories`)

  await ensureUser("Super Admin", "admin@pronear.test", "admin")
  console.log("✔ admin")

  for (const c of clients) {
    const user = await ensureUser(c.name, c.email, "client")
    const profile = { phone: c.phone, address: c.address, lat: c.lat, lng: c.lng }
    await prisma.clientProfile.upsert({
      where: { userId: user.id },
      update: profile,
      create: { userId: user.id, ...profile },
    })
  }
  console.log(`✔ ${clients.length} clients`)

  for (const p of providers) {
    const user = await ensureUser(p.name, p.email, "provider")
    const profile = {
      type: p.type,
      businessName: p.businessName ?? null,
      bio: p.bio,
      phone: p.phone,
      address: p.address,
      lat: p.lat,
      lng: p.lng,
      verifyStatus: p.verifyStatus,
      verifiedAt: p.verifyStatus === "VERIFIED" ? new Date() : null,
    }
    const provider = await prisma.providerProfile.upsert({
      where: { userId: user.id },
      update: profile,
      create: { userId: user.id, ...profile },
    })

    await prisma.availability.deleteMany({ where: { providerId: provider.id } })
    await prisma.availability.createMany({
      data: workingHours.map((h) => ({ providerId: provider.id, ...h })),
    })

    for (const s of p.services) {
      const existing = await prisma.providerService.findFirst({
        where: { providerId: provider.id, title: s.title },
      })
      const data = {
        categoryId: categoryIds[s.category],
        description: s.description,
        pricingModel: s.pricingModel,
        rate: s.rate,
        minHours: s.minHours ?? 1,
        isActive: true,
      }
      if (existing) {
        await prisma.providerService.update({ where: { id: existing.id }, data })
      } else {
        await prisma.providerService.create({
          data: { providerId: provider.id, title: s.title, ...data },
        })
      }
    }
  }
  console.log(`✔ ${providers.length} providers with services and availability`)

  console.log(`\nAll demo accounts use password: ${DEMO_PASSWORD}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
