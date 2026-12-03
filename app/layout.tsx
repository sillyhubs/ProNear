import { Bricolage_Grotesque } from "next/font/google"

import "./globals.css"
import { QueryProvider } from "@/components/query-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"
import { Toaster } from "@/components/ui/sonner"
import Navbar from "@/components/landing/Navbar"

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("min-h-screen antialiased", bricolage.className)}
    >
      <body>
        <ThemeProvider>
          <QueryProvider>
            <Navbar />
            {children}

            <Toaster position="top-right" richColors={true} />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
