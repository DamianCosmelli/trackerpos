import type { Metadata } from "next";
import { Manrope, Space_Grotesk, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { NavLinks } from "@/components/nav-links";
import "./globals.css";

const bodyFont = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
});

const headingFont = Space_Grotesk({
  variable: "--font-heading",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tracker de Postulaciones",
  description: "Registro de postulaciones de empleo",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${bodyFont.variable} ${headingFont.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background">
        <div className="border-b bg-primary/10 px-4 py-1.5 text-center text-xs font-medium text-primary">
          Modo demo — datos de ejemplo, los cambios se guardan solo en memoria
        </div>
        <header className="sticky top-0 z-40 border-b-2 border-primary bg-card shadow-sm">
          <nav className="mx-auto flex max-w-7xl items-center gap-8 px-6 py-4 text-sm font-medium">
            <span className="flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight text-foreground">
              <span className="size-5 rounded-full bg-primary" />
              Tracker de Postulaciones
            </span>
            <div className="flex items-center gap-5">
              <NavLinks />
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">{children}</main>
        <Toaster />
      </body>
    </html>
  );
}
