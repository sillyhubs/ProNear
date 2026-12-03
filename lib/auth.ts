import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { admin } from "better-auth/plugins"

import prisma from "./prisma"

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user, ctx) => {
          const accountType = (ctx?.body as { accountType?: unknown } | undefined)
            ?.accountType
          if (accountType === "provider") {
            await prisma.user.update({
              where: { id: user.id },
              data: { role: "provider" },
            })
          }
        },
      },
    },
  },
  plugins: [admin({ defaultRole: "client", adminRoles: ["admin"] })],
})
