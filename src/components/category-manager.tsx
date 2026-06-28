"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Tags } from "lucide-react";
import { toast } from "sonner";

type Category = { id: string; name: string; color: string; icon: string; sortOrder: number; active: boolean; productCount: number };

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Category | null>(null);
  const [, startTransition] = useTransition();
  const current = editing ?? { name: "", color: "#22c55e", icon: "coffee", sortOrder: categories.length + 1, active: true };

  async function submit(formData: FormData) {
    const body = { ...Object.fromEntries(formData.entries()), active: formData.get("active") === "on" };
    const response = await fetch("/api/categories", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { id: editing.id, ...body } : body),
    });
    if (!response.ok) {
      const data = await response.json();
      toast.error(data.message ?? "Kategori kaydedilemedi.");
      return;
    }
    toast.success("Kategori kaydedildi.");
    setEditing(null);
    startTransition(() => router.refresh());
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
      <form action={submit} className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
        <h1 className="flex items-center gap-2 text-2xl font-black"><Tags className="size-6" /> Kategori</h1>
        <div className="mt-5 grid gap-3">
          <Input name="name" label="Kategori adi" defaultValue={current.name} />
          <Input name="color" label="Renk" type="color" defaultValue={current.color} />
          <Input name="icon" label="Ikon" defaultValue={current.icon} />
          <Input name="sortOrder" label="Siralama" type="number" defaultValue={current.sortOrder} />
          <label className="flex items-center gap-2 text-sm text-slate-300"><input name="active" type="checkbox" defaultChecked={current.active} /> Aktif</label>
          <button className="flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-400 font-black text-slate-950"><Save className="size-5" /> Kaydet</button>
        </div>
      </form>
      <section className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
        <h2 className="mb-4 text-2xl font-black">Kategoriler</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {categories.map((category) => (
            <button key={category.id} onClick={() => setEditing(category)} className="rounded-lg border border-white/10 bg-black/20 p-4 text-left hover:border-amber-300">
              <div className="flex items-center justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-lg font-black text-slate-950" style={{ backgroundColor: category.color }}>{category.sortOrder}</span>
                <span className="text-xs text-slate-400">{category.productCount} urun</span>
              </div>
              <p className="mt-4 text-lg font-black">{category.name}</p>
              <p className="text-sm text-slate-400">{category.icon} · {category.active ? "Aktif" : "Pasif"}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string }) {
  const { label, ...inputProps } = props;
  return (
    <label className="text-sm font-semibold text-slate-300">
      {label}
      <input {...inputProps} className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 text-white" />
    </label>
  );
}
