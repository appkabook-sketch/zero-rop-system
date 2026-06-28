"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { PackagePlus } from "lucide-react";
import { toast } from "sonner";

type Product = { id: string; name: string; categoryName: string; stockQuantity: number; criticalStock: number; unit: string };
type Movement = { id: string; productName: string; userName: string; type: string; quantity: number; beforeQty: number; afterQty: number; note: string | null; createdAt: string };

export function StockManager({ products, movements }: { products: Product[]; movements: Movement[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  async function submit(formData: FormData) {
    const response = await fetch("/api/stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(formData.entries())),
    });
    if (!response.ok) {
      const data = await response.json();
      toast.error(data.message ?? "Stok kaydedilemedi.");
      return;
    }
    toast.success("Stok hareketi islendi.");
    startTransition(() => router.refresh());
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
      <form action={submit} className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
        <h1 className="flex items-center gap-2 text-2xl font-black"><PackagePlus className="size-6" /> Stok hareketi</h1>
        <div className="mt-5 grid gap-3">
          <label className="text-sm font-semibold text-slate-300">
            Urun
            <select name="productId" className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 text-white">
              {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-300">
            Hareket tipi
            <select name="type" className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 text-white">
              <option value="PURCHASE">Stok girisi</option>
              <option value="WASTE">Fire / zayi</option>
              <option value="ADJUSTMENT">Manuel duzeltme</option>
              <option value="RETURN">Iade</option>
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-300">
            Adet / yeni stok
            <input name="quantity" type="number" min="1" defaultValue={1} className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 text-white" />
          </label>
          <label className="text-sm font-semibold text-slate-300">
            Not
            <input name="note" className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 text-white" />
          </label>
          <button className="h-11 rounded-lg bg-emerald-400 font-black text-slate-950">Kaydet</button>
        </div>
      </form>
      <section className="grid gap-4">
        <div className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
          <h2 className="mb-4 text-2xl font-black">Stok durumu</h2>
          <div className="grid gap-2 md:grid-cols-2">
            {products.map((product) => (
              <div key={product.id} className={`rounded-lg p-3 ${product.stockQuantity <= product.criticalStock ? "bg-red-500/15" : "bg-black/20"}`}>
                <div className="flex justify-between gap-3">
                  <span className="font-bold">{product.name}</span>
                  <span className="font-black">{product.stockQuantity} {product.unit}</span>
                </div>
                <p className="text-xs text-slate-400">{product.categoryName} · Kritik {product.criticalStock}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
          <h2 className="mb-4 text-2xl font-black">Stok hareketleri</h2>
          <div className="overflow-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-slate-400"><tr><th className="p-2">Tarih</th><th>Urun</th><th>Tip</th><th>Adet</th><th>Once</th><th>Sonra</th><th>Not</th></tr></thead>
              <tbody>
                {movements.map((move) => (
                  <tr key={move.id} className="border-t border-white/10">
                    <td className="p-2">{new Date(move.createdAt).toLocaleString("tr-TR")}</td>
                    <td>{move.productName}</td>
                    <td>{typeLabel(move.type)}</td>
                    <td>{move.quantity}</td>
                    <td>{move.beforeQty}</td>
                    <td>{move.afterQty}</td>
                    <td>{move.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

function typeLabel(type: string) {
  return ({ SALE: "Satis", PURCHASE: "Stok girisi", WASTE: "Fire", ADJUSTMENT: "Duzeltme", RETURN: "Iade" } as Record<string, string>)[type] ?? type;
}
