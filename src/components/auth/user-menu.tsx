"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchSession, logout } from "@/lib/api-client";

export function UserMenu() {
  const [username, setUsername] = useState<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname === "/login") return;

    let cancelled = false;
    fetchSession()
      .then((session) => {
        if (!cancelled) setUsername(session?.username ?? null);
      })
      .catch(() => {
        if (!cancelled) setUsername(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (!username || pathname === "/login") return null;

  async function handleLogout() {
    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("No se pudo cerrar la sesión");
    }
  }

  return (
    <div className="ml-auto flex items-center gap-1 text-sm">
      <Link
        href="/cuenta"
        className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-muted-foreground transition-colors hover:text-foreground"
      >
        <UserRound className="size-4" />
        {username}
      </Link>
      <Button variant="ghost" size="sm" onClick={handleLogout}>
        <LogOut />
        Salir
      </Button>
    </div>
  );
}
