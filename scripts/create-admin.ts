import "dotenv/config"

import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"

async function main() {
  const [argEmail, argPassword, argName] = process.argv.slice(2)
  const email = argEmail ?? process.env.ADMIN_EMAIL
  const password = argPassword ?? process.env.ADMIN_PASSWORD
  const name = argName ?? process.env.ADMIN_NAME ?? "Super Admin"

  if (!email || !password) {
    console.error("Usage: npm run create-admin -- <email> <password> [name]")
    process.exit(1)
  }

  let user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    await auth.api.signUpEmail({ body: { email, password, name } })
    user = await prisma.user.findUniqueOrThrow({ where: { email } })
  }

  await prisma.user.update({ where: { id: user.id }, data: { role: "admin" } })
  console.log(`✔ ${email} is now an admin`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
