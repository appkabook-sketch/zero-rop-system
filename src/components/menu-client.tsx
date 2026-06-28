"use client";

import { useMemo, useState } from "react";
import { Coffee, Search } from "lucide-react";

type Category = { id: string; name: string; color: string };
type Product = { id: string; name: string; categoryId: string; categoryName: string; description: string; price: number; image: string; available: boolean };

export function MenuClient({ cafeName, table, categories, products }: { cafeName: string; table?: string; categories: Category[]; products: Product[] }) {
  const [categoryId, setCategoryId] = useState("all");
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => products.filter((product) => (categoryId === "all" || product.categoryId === categoryId) && product.name.toLocaleLowerCase("tr-TR").includes(query.toLocaleLowerCase("tr-TR"))), [products, categoryId, query]);

  return (
    <main className="min-h-screen bg-[#07110d] text-white">
      <section className="relative overflow-hidden px-5 py-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(34,197,94,.32),transparent_34%),radial-gradient(circle_at_84%_12%,rgba(245,158,11,.24),transparent_32%)]" />
        <div className="relative mx-auto max-w-5xl">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-lg bg-emerald-400 text-slate-950"><Coffee className="size-6" /></span>
              <div>
                <p className="text-sm text-amber-200">QR Menu</p>
                <h1 className="text-3xl font-black">{cafeName}</h1>
              </div>
            </div>
            {table ? <span className="rounded-lg bg-white/10 px-3 py-2 text-sm font-bold">Masa: {table}</span> : null}
          </div>
          <div className="mt-8 flex items-center gap-2 rounded-lg border border-white/10 bg-white/10 px-3 backdrop-blur">
            <Search className="size-5 text-slate-300" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Menude ara" className="h-12 flex-1 bg-transparent text-white placeholder:text-slate-400" />
          </div>
          <div className="mt-4 flex gap-2 overflow-auto pb-2">
            <button onClick={() => setCategoryId("all")} className={`h-10 shrink-0 rounded-lg px-4 text-sm font-bold ${categoryId === "all" ? "bg-amber-300 text-slate-950" : "bg-white/10"}`}>Tumu</button>
            {categories.map((category) => (
              <button key={category.id} onClick={() => setCategoryId(category.id)} className={`h-10 shrink-0 rounded-lg px-4 text-sm font-bold ${categoryId === category.id ? "bg-amber-300 text-slate-950" : "bg-white/10"}`}>{category.name}</button>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-5xl gap-4 px-5 pb-12 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((product) => (
          <article key={product.id} className={`overflow-hidden rounded-lg border border-white/10 bg-white/7 ${!product.available ? "opacity-55" : ""}`}>
            <div className="relative">
              <img src={product.image} alt="" className="h-44 w-full object-cover" />
              {!product.available ? <span className="absolute right-3 top-3 rounded-lg bg-red-500 px-3 py-1 text-sm font-black">Tukendi</span> : null}
            </div>
            <div className="p-4">
              <div className="flex justify-between gap-3">
                <h2 className="text-lg font-black">{product.name}</h2>
                <span className="font-black text-amber-300">{formatTry(product.price)}</span>
              </div>
              <p className="mt-1 text-xs text-emerald-200">{product.categoryName}</p>
              <p className="mt-3 text-sm leading-6 text-slate-300">{product.description}</p>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

function formatTry(value: number) {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value || 0);
}
