"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Edit3, ImagePlus, Plus, Save, XCircle } from "lucide-react";
import { toast } from "sonner";

type Product = {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  costPrice: number;
  stockQuantity: number;
  criticalStock: number;
  unit: string;
  image: string;
  active: boolean;
  showInQrMenu: boolean;
  soldOut: boolean;
  preparationMinutes: number;
  vatRate: number;
};

type Category = { id: string; name: string };

const emptyProduct = {
  name: "",
  categoryId: "",
  description: "",
  price: 0,
  costPrice: 0,
  stockQuantity: 0,
  criticalStock: 5,
  unit: "adet",
  image: "/products/coffee.svg",
  active: true,
  showInQrMenu: true,
  soldOut: false,
  preparationMinutes: 8,
  vatRate: 10,
};

export function ProductManager({ products, categories }: { products: Product[]; categories: Category[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<Product | null>(null);
  const current = editing ?? emptyProduct;
  const [imageValue, setImageValue] = useState(current.image);

  async function submit(formData: FormData) {
    const payload = Object.fromEntries(formData.entries());
    const body = {
      ...payload,
      image: imageValue,
      active: formData.get("active") === "on",
      showInQrMenu: formData.get("showInQrMenu") === "on",
      soldOut: formData.get("soldOut") === "on",
    };
    const response = await fetch("/api/products", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { id: editing.id, ...body } : body),
    });
    if (!response.ok) {
      const data = await response.json();
      toast.error(data.message ?? "Urun kaydedilemedi.");
      return;
    }
    toast.success(editing ? "Urun guncellendi." : "Urun eklendi.");
    setEditing(null);
    setImageValue(emptyProduct.image);
    startTransition(() => router.refresh());
  }

  async function deactivate(id: string) {
    const response = await fetch(`/api/products?id=${id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Urun pasiflestirilemedi.");
      return;
    }
    toast.success("Urun pasiflestirildi.");
    startTransition(() => router.refresh());
  }

  function chooseImage(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Lutfen bir gorsel dosyasi secin.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageValue(String(reader.result));
    reader.readAsDataURL(file);
  }

  function beginEdit(product: Product) {
    setEditing(product);
    setImageValue(product.image);
  }

  function cancelEdit() {
    setEditing(null);
    setImageValue(emptyProduct.image);
  }

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(320px,420px)_minmax(0,1fr)]">
      <form action={submit} className="min-w-0 rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
        <h1 className="flex items-center gap-2 text-2xl font-black">
          {editing ? <Edit3 className="size-6" /> : <Plus className="size-6" />}
          {editing ? "Urun guncelle" : "Urun ekle"}
        </h1>
        <div className="mt-5 grid gap-3">
          <Input name="name" label="Urun adi" defaultValue={current.name} />
          <label className="text-sm font-semibold text-slate-300">
            Kategori
            <select name="categoryId" defaultValue={current.categoryId || categories[0]?.id} className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 text-white">
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-300">
            Aciklama
            <textarea name="description" defaultValue={current.description} className="mt-1 min-h-20 w-full rounded-lg bg-black/30 p-3 text-white" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input name="price" label="Fiyat" type="number" step="0.01" defaultValue={current.price} />
            <Input name="costPrice" label="Maliyet" type="number" step="0.01" defaultValue={current.costPrice} />
            <Input name="stockQuantity" label="Stok" type="number" defaultValue={current.stockQuantity} />
            <Input name="criticalStock" label="Kritik stok" type="number" defaultValue={current.criticalStock} />
            <Input name="unit" label="Birim" defaultValue={current.unit} />
            <Input name="preparationMinutes" label="Hazirlik dk" type="number" defaultValue={current.preparationMinutes} />
          </div>
          <input type="hidden" name="image" value={imageValue} />
          <div className="rounded-lg border border-white/10 bg-black/20 p-3">
            <p className="text-sm font-semibold text-slate-300">Urun gorseli</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center">
              <img src={imageValue} alt="" className="size-24 rounded-lg object-cover" />
              <div className="grid min-w-0 gap-2">
                <label className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-white/10 px-3 text-sm font-bold transition hover:bg-white/15">
                  <ImagePlus className="size-5" />
                  Fotograf sec
                  <input type="file" accept="image/*" className="hidden" onChange={(event) => chooseImage(event.target.files?.[0])} />
                </label>
                <input value={imageValue} onChange={(event) => setImageValue(event.target.value)} className="h-10 w-full rounded-lg bg-black/30 px-3 text-xs text-white" />
              </div>
            </div>
          </div>
          <Input name="vatRate" label="KDV" type="number" step="0.01" defaultValue={current.vatRate} />
          <div className="grid gap-2 text-sm text-slate-300">
            <Check name="active" label="Aktif" defaultChecked={current.active} />
            <Check name="showInQrMenu" label="QR menude goster" defaultChecked={current.showInQrMenu} />
            <Check name="soldOut" label="Tukendi" defaultChecked={current.soldOut} />
          </div>
          <button disabled={pending} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-400 font-black text-slate-950">
            <Save className="size-5" /> Kaydet
          </button>
          {editing ? <button type="button" onClick={cancelEdit} className="h-10 rounded-lg bg-white/10 font-bold">Vazgec</button> : null}
        </div>
      </form>

      <section className="min-w-0 rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
        <h2 className="mb-4 text-2xl font-black">Urun listesi</h2>
        <div className="grid gap-3">
          {products.map((product) => (
            <div key={product.id} className="grid min-w-0 gap-3 rounded-lg bg-black/20 p-3 md:grid-cols-[72px_minmax(0,1fr)_auto] md:items-center">
              <img src={product.image} alt="" className="size-18 rounded-lg object-cover" />
              <div className="min-w-0">
                <p className="truncate font-black">{product.name} {!product.active ? <span className="text-xs text-red-300">Pasif</span> : null}</p>
                <p className="truncate text-sm text-slate-400">{product.categoryName} · Stok {product.stockQuantity} · Kritik {product.criticalStock}</p>
                <p className="text-sm font-bold text-amber-300">{formatTry(product.price)}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => beginEdit(product)} className="grid size-10 place-items-center rounded-lg bg-white/10" title="Guncelle"><Edit3 className="size-4" /></button>
                <button onClick={() => deactivate(product.id)} className="grid size-10 place-items-center rounded-lg bg-red-500/20 text-red-200" title="Pasiflestir"><XCircle className="size-4" /></button>
              </div>
            </div>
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

function Check({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" {...props} />
      {label}
    </label>
  );
}

function formatTry(value: number) {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value || 0);
}
