"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

const LINKS = [
  { href: "/", label: "Postulaciones" },
  { href: "/estadisticas", label: "Estadísticas" },
  { href: "/admin", label: "Administración" },
];

export function NavLinks() {
  const pathname = usePathname();

  if (pathname === "/login") return null;

  return (
    <>
      {LINKS.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "relative py-1 transition-colors",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {link.label}
            {active && <span className="absolute -bottom-[13px] left-0 right-0 h-0.5 rounded-full bg-primary" />}
          </Link>
        );
      })}
    </>
  );
}
