import Link from "next/link";
import type React from "react";
import { Coffee, LayoutDashboard, Menu, Package, QrCode, ReceiptText, Settings, ShoppingBasket, Soup, Tags, WalletCards } from "lucide-react";
import { Role } from "@/generated/prisma/client";
import { SessionUser, canManage, canSeeReports } from "@/lib/auth";
import { LogoutButton } from "./logout-button";

const nav: { href: string; label: string; icon: React.ComponentType<{ className?: string }>; roles: Role[] }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["ADMIN", "CASHIER", "WAITER"] },
  { href: "/tables", label: "Masalar", icon: ReceiptText, roles: ["ADMIN", "CASHIER", "WAITER"] },
  { href: "/kitchen", label: "Mutfak", icon: Soup, roles: ["ADMIN", "CASHIER", "WAITER"] },
  { href: "/products", label: "Urunler", icon: ShoppingBasket, roles: ["ADMIN"] },
  { href: "/categories", label: "Kategoriler", icon: Tags, roles: ["ADMIN"] },
  { href: "/stock", label: "Stok", icon: Package, roles: ["ADMIN"] },
  { href: "/reports", label: "Raporlar", icon: WalletCards, roles: ["ADMIN", "CASHIER"] },
  { href: "/qr", label: "QR Masalar", icon: QrCode, roles: ["ADMIN"] },
  { href: "/settings", label: "Ayarlar", icon: Settings, roles: ["ADMIN"] },
  { href: "/menu", label: "Menu", icon: Menu, roles: ["ADMIN", "CASHIER", "WAITER"] },
];

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const visible = nav.filter((item) => item.roles.includes(user.role));
  return (
    <div className="min-h-screen bg-[#07110d] text-slate-50">
      <div className="fixed inset-0 bg-[linear-gradient(135deg,rgba(34,197,94,.16),transparent_32%),linear-gradient(315deg,rgba(245,158,11,.14),transparent_28%)]" />
      <div className="relative grid min-h-screen lg:grid-cols-[280px_1fr]">
        <aside className="border-b border-white/10 bg-black/25 p-4 backdrop-blur lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-3 rounded-lg bg-white/7 p-3">
            <span className="grid size-11 place-items-center rounded-lg bg-emerald-400 text-slate-950">
              <Coffee className="size-6" />
            </span>
            <div>
              <p className="font-black">Loca Cafe</p>
              <p className="text-xs text-slate-400">Adisyon / ROP</p>
            </div>
          </div>
          <nav className="mt-5 grid gap-2">
            {visible.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-slate-200 transition hover:bg-emerald-400 hover:text-slate-950">
                  <Icon className="size-5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="min-w-0 overflow-x-hidden">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-[#07110d]/80 px-4 py-3 backdrop-blur md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[.2em] text-amber-300">Canli Demo</p>
                <p className="text-sm text-slate-300">
                  {user.name} · {roleLabel(user.role)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input placeholder="Hizli arama..." className="h-10 w-44 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-slate-500 md:w-72" />
                <LogoutButton />
              </div>
            </div>
          </header>
          <div className="min-w-0 px-3 py-5 sm:px-4 md:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

function roleLabel(role: Role) {
  if (canManage(role)) return "Admin";
  if (canSeeReports(role)) return "Kasa";
  return "Garson";
}
