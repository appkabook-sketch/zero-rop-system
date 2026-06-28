"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Flame } from "lucide-react";
import { toast } from "sonner";

type KitchenItem = {
  id: string;
  productName: string;
  quantity: number;
  note: string | null;
  status: string;
  tableName: string;
  orderNo: string;
  createdAt: string;
};

const columns = [
  { key: "PREPARING", title: "Hazirlaniyor", icon: Flame, className: "border-amber-300/30 bg-amber-300/10" },
  { key: "READY", title: "Hazir", icon: Clock, className: "border-emerald-300/30 bg-emerald-300/10" },
  { key: "SERVED", title: "Servis edildi", icon: CheckCircle2, className: "border-cyan-300/30 bg-cyan-300/10" },
];

export function KitchenBoard({ items }: { items: KitchenItem[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const id = window.setInterval(() => startTransition(() => router.refresh()), 15000);
    return () => window.clearInterval(id);
  }, [router]);

  async function setStatus(item: KitchenItem, status: string) {
    const response = await fetch(`/api/kitchen/items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      const data = await response.json();
      toast.error(data.message ?? "Durum guncellenemedi.");
      return;
    }
    toast.success(`${item.productName} guncellendi.`);
    startTransition(() => router.refresh());
  }

  return (
    <div className="grid gap-5">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[.2em] text-amber-300">Kitchen Display</p>
        <h1 className="mt-2 text-3xl font-black">Mutfak ekrani</h1>
        {pending ? <p className="mt-1 text-sm text-slate-400">Yenileniyor...</p> : null}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        {columns.map((column) => {
          const Icon = column.icon;
          const filtered = items.filter((item) => item.status === column.key);
          return (
            <section key={column.key} className={`min-h-[520px] rounded-lg border p-4 ${column.className}`}>
              <h2 className="mb-4 flex items-center gap-2 text-xl font-black">
                <Icon className="size-6" /> {column.title}
              </h2>
              <div className="grid gap-3">
                {filtered.map((item) => (
                  <div key={item.id} className="rounded-lg bg-black/25 p-4">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="text-lg font-black">{item.quantity}x {item.productName}</p>
                        <p className="text-sm text-slate-300">{item.tableName} · {item.orderNo}</p>
                      </div>
                      <span className="text-xs text-slate-400">{new Date(item.createdAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                    {item.note ? <p className="mt-3 rounded-lg bg-amber-300/15 p-2 text-sm text-amber-100">Not: {item.note}</p> : null}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {column.key !== "READY" ? <button onClick={() => setStatus(item, "READY")} className="h-10 rounded-lg bg-emerald-400 font-bold text-slate-950">Hazir</button> : null}
                      {column.key !== "SERVED" ? <button onClick={() => setStatus(item, "SERVED")} className="h-10 rounded-lg bg-white/10 font-bold">Servis</button> : null}
                    </div>
                  </div>
                ))}
                {filtered.length === 0 ? <div className="rounded-lg border border-dashed border-white/20 p-8 text-center text-sm text-slate-400">Bekleyen kalem yok.</div> : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
