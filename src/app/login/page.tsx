"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Coffee } from "lucide-react";
import { toast, Toaster } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function submit(formData: FormData) {
    setLoading(true);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password"),
      }),
    });
    setLoading(false);
    if (!response.ok) {
      const data = await response.json();
      toast.error(data.message ?? "Giris basarisiz.");
      return;
    }
    toast.success("Giris basarili.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#06100c] text-white">
      <Toaster richColors position="top-right" />
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,197,94,.28),transparent_34%),radial-gradient(circle_at_80%_0%,rgba(250,204,21,.2),transparent_36%)]" />
          <div className="relative flex items-center gap-3 text-lg font-semibold">
            <span className="grid size-11 place-items-center rounded-lg bg-emerald-400 text-slate-950">
              <Coffee className="size-6" />
            </span>
            Loca Cafe
          </div>
          <div className="relative max-w-2xl py-16">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[.2em] text-amber-300">Cafe adisyon demo sistemi</p>
            <h1 className="text-4xl font-black leading-tight sm:text-6xl">
              Masa, siparis, stok ve kasa tek panelde.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-200">
              Dokunmatik ekrana uygun modern ROP akisi, QR menu ve gercek PostgreSQL islemleriyle calisan demo.
            </p>
          </div>
          <div className="relative grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
            {["Stok transaction", "Yazdirilabilir fis", "QR menu"].map((item) => (
              <div key={item} className="rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur">
                {item}
              </div>
            ))}
          </div>
        </section>
        <section className="flex items-center justify-center bg-white px-6 py-12 text-slate-950">
          <form action={submit} className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-2xl shadow-emerald-950/20">
            <h2 className="text-2xl font-black">Panele giris</h2>
            <p className="mt-2 text-sm text-slate-500">Demo hesap: admin@demo.com / Demo123!</p>
            <label className="mt-8 block text-sm font-semibold">
              E-posta
              <input name="email" type="email" defaultValue="admin@demo.com" className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4" />
            </label>
            <label className="mt-4 block text-sm font-semibold">
              Sifre
              <input name="password" type="password" defaultValue="Demo123!" className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4" />
            </label>
            <button disabled={loading} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60">
              {loading ? "Giris yapiliyor" : "Giris yap"}
              <ArrowRight className="size-5" />
            </button>
            <div className="mt-6 grid gap-2 text-xs text-slate-500">
              <span>Admin: admin@demo.com</span>
              <span>Kasa: kasa@demo.com</span>
              <span>Garson: garson@demo.com</span>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
