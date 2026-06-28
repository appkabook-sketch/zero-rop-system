"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Banknote, CreditCard, Minus, Plus, Printer, Save, Search, Split, Trash2 } from "lucide-react";
import { toast } from "sonner";

type TableData = {
  id: string;
  name: string;
  area: string;
  status: string;
  qrSlug: string;
  order: OrderData | null;
};

type OrderData = {
  id: string;
  orderNo: string;
  subtotal: number;
  discountType: string | null;
  discountValue: number;
  discountAmount: number;
  serviceCharge: number;
  total: number;
  paidTotal: number;
  items: OrderItemData[];
};

type OrderItemData = {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  paidQuantity: number;
  unitPrice: number;
  lineTotal: number;
  note: string | null;
};

type DraftItemData = {
  draftId: string;
  tableId: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  note: string | null;
};

type CategoryData = { id: string; name: string; color: string };
type ProductData = {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  stockQuantity: number;
  criticalStock: number;
  image: string;
  soldOut: boolean;
};

const statusClass: Record<string, string> = {
  EMPTY: "border-emerald-400/30 bg-emerald-400/10",
  OCCUPIED: "border-amber-300/40 bg-amber-300/15",
  RESERVED: "border-cyan-300/40 bg-cyan-300/15",
  CLEANING: "border-slate-300/30 bg-slate-300/10",
};

export function OrderBoard({
  tables,
  categories,
  products,
  serviceChargeRate,
}: {
  tables: TableData[];
  categories: CategoryData[];
  products: ProductData[];
  serviceChargeRate: number;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(tables.find((table) => table.order)?.id ?? tables[0]?.id);
  const [categoryId, setCategoryId] = useState("all");
  const [query, setQuery] = useState("");
  const [note, setNote] = useState("");
  const [cash, setCash] = useState("");
  const [card, setCard] = useState("");
  const [targetTableId, setTargetTableId] = useState("");
  const [draftItems, setDraftItems] = useState<DraftItemData[]>([]);
  const [paymentSelections, setPaymentSelections] = useState<Record<string, number>>({});
  const [pending, startTransition] = useTransition();

  const selected = tables.find((table) => table.id === selectedId) ?? tables[0];
  const order = selected?.order;
  const selectedDrafts = useMemo(() => draftItems.filter((item) => item.tableId === selected?.id), [draftItems, selected?.id]);
  const draftTotal = selectedDrafts.reduce((sum, item) => sum + item.lineTotal, 0);
  const remainingOrderTotal = order ? Math.max(0, order.total - order.paidTotal) : 0;
  const selectedPaymentTotal = order
    ? order.items.reduce((sum, item) => sum + (paymentSelections[item.id] ?? 0) * item.unitPrice, 0)
    : 0;
  const paymentDue = selectedPaymentTotal > 0 ? Math.min(selectedPaymentTotal, remainingOrderTotal || selectedPaymentTotal) : remainingOrderTotal;
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchCategory = categoryId === "all" || product.categoryId === categoryId;
      const matchQuery = product.name.toLocaleLowerCase("tr-TR").includes(query.toLocaleLowerCase("tr-TR"));
      return matchCategory && matchQuery;
    });
  }, [products, categoryId, query]);

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function api(url: string, init: RequestInit) {
    const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.message ?? "Islem basarisiz.");
    }
    refresh();
  }

  function addProduct(product: ProductData) {
    if (!selected) return;
    const cleanNote = note.trim() || null;
    const currentDraftQty = selectedDrafts
      .filter((item) => item.productId === product.id)
      .reduce((sum, item) => sum + item.quantity, 0);
    if (currentDraftQty + 1 > product.stockQuantity) {
      toast.error(`${product.name} icin stok yetersiz. Kalan: ${product.stockQuantity}`);
      return;
    }
    setDraftItems((items) => {
      const existing = items.find((item) => item.tableId === selected.id && item.productId === product.id && item.note === cleanNote);
      if (existing) {
        return items.map((item) =>
          item.draftId === existing.draftId
            ? { ...item, quantity: item.quantity + 1, lineTotal: (item.quantity + 1) * item.unitPrice }
            : item,
        );
      }
      return [
        ...items,
        {
          draftId: crypto.randomUUID(),
          tableId: selected.id,
          productId: product.id,
          name: product.name,
          quantity: 1,
          unitPrice: product.price,
          lineTotal: product.price,
          note: cleanNote,
        },
      ];
    });
    setNote("");
    toast.success(`${product.name} taslaga eklendi.`);
  }

  async function saveDrafts() {
    if (!selected || selectedDrafts.length === 0) return;
    const ok = window.confirm(`${selected.name} adisyonuna ${selectedDrafts.length} satir kaydedilsin mi? Stoklar bu islemde dusulecek.`);
    if (!ok) return;
    try {
      await api("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          tableId: selected.id,
          items: selectedDrafts.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            note: item.note ?? undefined,
          })),
        }),
      });
      setDraftItems((items) => items.filter((item) => item.tableId !== selected.id));
      toast.success("Adisyon kaydedildi.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Adisyon kaydedilemedi.");
    }
  }

  function updateDraft(item: DraftItemData, quantity: number) {
    if (quantity <= 0) {
      setDraftItems((items) => items.filter((draft) => draft.draftId !== item.draftId));
      return;
    }
    setDraftItems((items) =>
      items.map((draft) =>
        draft.draftId === item.draftId ? { ...draft, quantity, lineTotal: quantity * draft.unitPrice } : draft,
      ),
    );
  }

  async function updateItem(item: OrderItemData, quantity: number) {
    try {
      await api(`/api/order-items/${item.id}`, { method: "PATCH", body: JSON.stringify({ quantity }) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Satir guncellenemedi.");
    }
  }

  async function saveTotals(formData: FormData) {
    if (!order) return;
    try {
      await api(`/api/orders/${order.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          discountType: formData.get("discountType"),
          discountValue: formData.get("discountValue"),
          serviceCharge: formData.get("serviceCharge"),
        }),
      });
      toast.success("Adisyon guncellendi.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Adisyon guncellenemedi.");
    }
  }

  async function pay() {
    if (!order) return;
    try {
      await api(`/api/orders/${order.id}/payment`, {
        method: "POST",
        body: JSON.stringify({
          cash: Number(cash || 0),
          card: Number(card || 0),
          selections: Object.entries(paymentSelections).map(([itemId, quantity]) => ({ itemId, quantity })),
        }),
      });
      toast.success(paymentDue < remainingOrderTotal ? "Parcali odeme alindi." : "Odeme alindi.");
      setCash("");
      setCard("");
      setPaymentSelections({});
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Odeme alinamadi.");
    }
  }

  function addPaymentSelection(item: OrderItemData) {
    const remainingQty = item.quantity - item.paidQuantity;
    if (remainingQty <= 0) {
      toast.info("Bu satir tamamen odenmis.");
      return;
    }
    setPaymentSelections((current) => {
      const nextQty = Math.min((current[item.id] ?? 0) + 1, remainingQty);
      return { ...current, [item.id]: nextQty };
    });
  }

  function setSelection(item: OrderItemData, quantity: number) {
    const remainingQty = item.quantity - item.paidQuantity;
    setPaymentSelections((current) => {
      const next = { ...current };
      const safeQty = Math.max(0, Math.min(quantity, remainingQty));
      if (safeQty === 0) delete next[item.id];
      else next[item.id] = safeQty;
      return next;
    });
  }

  async function tableAction(action: "move" | "merge") {
    if (!order || !targetTableId) return;
    try {
      await api(`/api/orders/${order.id}/table`, { method: "POST", body: JSON.stringify({ action, targetTableId }) });
      toast.success(action === "move" ? "Masa tasindi." : "Masalar birlestirildi.");
      setTargetTableId("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Masa islemi basarisiz.");
    }
  }

  return (
    <div className="grid min-w-0 gap-4 2xl:grid-cols-[minmax(260px,340px)_minmax(0,1fr)_minmax(320px,420px)]">
      <section className="min-w-0 rounded-lg border border-white/10 bg-white/7 p-3 backdrop-blur sm:p-4">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-black">Masalar</h1>
          <span className="rounded-lg bg-emerald-400 px-3 py-1 text-xs font-bold text-slate-950">{tables.length} masa</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3 2xl:grid-cols-2">
          {tables.map((table) => (
            <button
              key={table.id}
              onClick={() => setSelectedId(table.id)}
              className={`min-h-28 rounded-lg border p-3 text-left transition ${statusClass[table.status]} ${selected?.id === table.id ? "ring-2 ring-amber-300" : ""}`}
            >
              <p className="font-black">{table.name}</p>
              <p className="mt-1 text-xs text-slate-300">{table.area}</p>
              <p className="mt-4 text-xs font-bold uppercase text-amber-200">{statusLabel(table.status)}</p>
              {table.order ? <p className="mt-1 text-sm font-bold">{formatTry(table.order.total)}</p> : null}
            </button>
          ))}
        </div>
      </section>

      <section className="min-w-0 rounded-lg border border-white/10 bg-white/7 p-3 backdrop-blur sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-400">Secili masa</p>
            <h2 className="text-2xl font-black">{selected?.name}</h2>
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/10 bg-black/20 px-3 sm:min-w-64">
            <Search className="size-4 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Urun ara" className="h-11 flex-1 bg-transparent text-sm" />
          </div>
        </div>
        <div className="mt-4 flex gap-2 overflow-auto pb-2">
          <button onClick={() => setCategoryId("all")} className={`h-10 shrink-0 rounded-lg px-4 text-sm font-bold ${categoryId === "all" ? "bg-amber-300 text-slate-950" : "bg-white/10"}`}>
            Tumu
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setCategoryId(category.id)}
              className={`h-10 shrink-0 rounded-lg px-4 text-sm font-bold ${categoryId === category.id ? "bg-amber-300 text-slate-950" : "bg-white/10"}`}
            >
              {category.name}
            </button>
          ))}
        </div>
        <label className="mt-3 block text-xs font-semibold text-slate-400">
          Urun notu
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="sekersiz, buzsuz, az pismis..." className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white" />
        </label>
        <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-2 min-[1760px]:grid-cols-3">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              onClick={() => addProduct(product)}
              disabled={product.soldOut || product.stockQuantity <= 0 || pending}
              className="group min-h-52 overflow-hidden rounded-lg border border-white/10 bg-black/20 text-left transition hover:border-emerald-300 disabled:opacity-45"
            >
              <img src={product.image} alt="" className="h-28 w-full object-cover" />
              <div className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-black">{product.name}</p>
                  <p className="font-black text-amber-300">{formatTry(product.price)}</p>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-400">{product.description}</p>
                <p className={`mt-3 text-xs font-bold ${product.stockQuantity <= product.criticalStock ? "text-red-300" : "text-emerald-300"}`}>
                  {product.stockQuantity <= 0 || product.soldOut ? "Tukendi" : `Stok: ${product.stockQuantity}`}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <aside className="min-w-0 rounded-lg border border-white/10 bg-white/7 p-3 backdrop-blur sm:p-4">
        <h2 className="text-2xl font-black">Adisyon</h2>
        {!order && selectedDrafts.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-white/15 p-8 text-center text-sm text-slate-400">
            Urun secildiginde once taslak adisyon olusur.
          </div>
        ) : (
          <div className="mt-4 grid gap-4">
            {selectedDrafts.length > 0 ? (
              <div className="grid gap-2 rounded-lg border border-amber-300/30 bg-amber-300/10 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-black text-amber-100">Kaydedilmemis satirlar</p>
                  <p className="font-black text-amber-200">{formatTry(draftTotal)}</p>
                </div>
                {selectedDrafts.map((item) => (
                  <div key={item.draftId} className="rounded-lg bg-black/20 p-3">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="font-bold">{item.name}</p>
                        {item.note ? <p className="text-xs text-amber-200">Not: {item.note}</p> : null}
                        <p className="text-xs text-slate-400">{formatTry(item.unitPrice)} x {item.quantity}</p>
                      </div>
                      <p className="font-black">{formatTry(item.lineTotal)}</p>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <button onClick={() => updateDraft(item, item.quantity - 1)} className="grid size-9 place-items-center rounded-lg bg-white/10"><Minus className="size-4" /></button>
                      <span className="w-8 text-center font-bold">{item.quantity}</span>
                      <button onClick={() => updateDraft(item, item.quantity + 1)} className="grid size-9 place-items-center rounded-lg bg-white/10"><Plus className="size-4" /></button>
                      <button onClick={() => updateDraft(item, 0)} className="ml-auto grid size-9 place-items-center rounded-lg bg-red-500/20 text-red-200"><Trash2 className="size-4" /></button>
                    </div>
                  </div>
                ))}
                <button onClick={saveDrafts} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-400 font-black text-slate-950">
                  <Save className="size-5" /> Adisyona Kaydet
                </button>
              </div>
            ) : null}

            {order ? (
              <>
              <div className="grid gap-2">
              {order.items.map((item) => {
                const selectedQty = paymentSelections[item.id] ?? 0;
                const remainingQty = item.quantity - item.paidQuantity;
                return (
                <div key={item.id} onClick={() => addPaymentSelection(item)} className={`cursor-pointer rounded-lg p-3 transition ${selectedQty > 0 ? "bg-emerald-400/20 ring-1 ring-emerald-300" : "bg-black/20 hover:bg-white/10"}`}>
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="font-bold">{item.name}</p>
                      {item.note ? <p className="text-xs text-amber-200">Not: {item.note}</p> : null}
                      <p className="text-xs text-slate-400">{formatTry(item.unitPrice)} x {item.quantity}</p>
                      <p className="mt-1 text-xs text-emerald-200">Odenen: {item.paidQuantity} · Kalan: {remainingQty}</p>
                    </div>
                    <p className="font-black">{formatTry(item.lineTotal)}</p>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button onClick={(event) => { event.stopPropagation(); updateItem(item, item.quantity - 1); }} className="grid size-9 place-items-center rounded-lg bg-white/10"><Minus className="size-4" /></button>
                    <span className="w-8 text-center font-bold">{item.quantity}</span>
                    <button onClick={(event) => { event.stopPropagation(); updateItem(item, item.quantity + 1); }} className="grid size-9 place-items-center rounded-lg bg-white/10"><Plus className="size-4" /></button>
                    <div className="ml-auto flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                      <button onClick={() => setSelection(item, selectedQty - 1)} className="grid size-9 place-items-center rounded-lg bg-emerald-400/15 text-emerald-100"><Minus className="size-4" /></button>
                      <span className="min-w-6 text-center text-xs font-black text-emerald-200">{selectedQty}</span>
                      <button onClick={() => setSelection(item, selectedQty + 1)} className="grid size-9 place-items-center rounded-lg bg-emerald-400/15 text-emerald-100"><Plus className="size-4" /></button>
                      <button onClick={() => updateItem(item, 0)} className="grid size-9 place-items-center rounded-lg bg-red-500/20 text-red-200"><Trash2 className="size-4" /></button>
                    </div>
                  </div>
                </div>
              )})}
            </div>

            <form action={saveTotals} className="grid gap-3 rounded-lg border border-white/10 p-3">
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-slate-400">
                  Indirim tipi
                  <select name="discountType" defaultValue={order.discountType ?? "AMOUNT"} className="mt-1 h-10 w-full rounded-lg bg-black/30 px-2 text-white">
                    <option value="AMOUNT">TL</option>
                    <option value="PERCENT">Yuzde</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-400">
                  Indirim
                  <input name="discountValue" type="number" step="0.01" defaultValue={order.discountValue} className="mt-1 h-10 w-full rounded-lg bg-black/30 px-2 text-white" />
                </label>
              </div>
              <label className="text-xs font-semibold text-slate-400">
                Servis ucreti
                <input name="serviceCharge" type="number" step="0.01" defaultValue={order.serviceCharge || Math.round((order.subtotal * serviceChargeRate) / 100)} className="mt-1 h-10 w-full rounded-lg bg-black/30 px-2 text-white" />
              </label>
              <button className="h-10 rounded-lg bg-white/10 font-bold">Toplami uygula</button>
            </form>

            <div className="grid gap-2 rounded-lg bg-black/25 p-4 text-sm">
              <Row label="Ara toplam" value={formatTry(order.subtotal)} />
              <Row label="Indirim" value={`-${formatTry(order.discountAmount)}`} />
              <Row label="Servis" value={formatTry(order.serviceCharge)} />
              <Row label="Net toplam" value={formatTry(order.total)} strong />
              <Row label="Odenen" value={formatTry(order.paidTotal)} />
              <Row label="Kalan" value={formatTry(remainingOrderTotal)} strong />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2 rounded-lg border border-emerald-300/20 bg-emerald-400/10 p-3 text-sm">
                <div className="flex justify-between gap-3">
                  <span>Secili urun odemesi</span>
                  <strong>{formatTry(selectedPaymentTotal)}</strong>
                </div>
                <div className="mt-1 flex justify-between gap-3 text-slate-300">
                  <span>Odenecek tutar</span>
                  <strong className="text-amber-200">{formatTry(paymentDue)}</strong>
                </div>
                {selectedPaymentTotal > 0 ? <button onClick={() => setPaymentSelections({})} className="mt-2 text-xs font-bold text-emerald-200">Secimi temizle</button> : null}
              </div>
              <label className="text-xs font-semibold text-slate-400">
                Nakit
                <input value={cash} onChange={(event) => setCash(event.target.value)} type="number" step="0.01" placeholder="0" className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 text-white" />
              </label>
              <label className="text-xs font-semibold text-slate-400">
                Kart
                <input value={card} onChange={(event) => setCard(event.target.value)} type="number" step="0.01" placeholder="0" className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 text-white" />
              </label>
              <button onClick={() => setCash(String(paymentDue))} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-400 font-bold text-slate-950">
                <Banknote className="size-5" /> Nakit
              </button>
              <button onClick={() => setCard(String(paymentDue))} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-amber-300 font-bold text-slate-950">
                <CreditCard className="size-5" /> Kart
              </button>
              <button onClick={pay} className="col-span-2 h-12 rounded-lg bg-white font-black text-slate-950">Odeme al</button>
            </div>

            <div className="grid gap-2 rounded-lg border border-white/10 p-3">
              <select value={targetTableId} onChange={(event) => setTargetTableId(event.target.value)} className="h-10 rounded-lg bg-black/30 px-2 text-white">
                <option value="">Hedef masa sec</option>
                {tables.filter((table) => table.id !== selected.id).map((table) => (
                  <option key={table.id} value={table.id}>{table.name} · {statusLabel(table.status)}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => tableAction("move")} className="flex h-10 items-center justify-center gap-2 rounded-lg bg-white/10 font-bold"><ArrowLeftRight className="size-4" /> Tasi</button>
                <button onClick={() => tableAction("merge")} className="flex h-10 items-center justify-center gap-2 rounded-lg bg-white/10 font-bold"><Split className="size-4" /> Birlestir</button>
              </div>
            </div>

            <button onClick={() => window.print()} className="flex h-11 items-center justify-center gap-2 rounded-lg border border-white/10 bg-black/20 font-bold">
              <Printer className="size-5" /> Adisyon fisi yazdir
            </button>
            <Receipt tableName={selected.name} order={order} />
              </>
            ) : null}
          </div>
        )}
      </aside>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? "text-lg font-black text-amber-300" : ""}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function Receipt({ tableName, order }: { tableName: string; order: OrderData }) {
  return (
    <div className="print-area hidden text-sm print:block">
      <h1 className="text-center text-lg font-bold">Loca Cafe</h1>
      <p className="text-center">Adisyon Fisi</p>
      <hr className="my-2" />
      <p>Masa: {tableName}</p>
      <p>Tarih: {new Date().toLocaleString("tr-TR")}</p>
      <hr className="my-2" />
      {order.items.map((item) => (
        <div key={item.id} className="mb-1 flex justify-between gap-2">
          <span>{item.name} x {item.quantity}</span>
          <span>{formatTry(item.lineTotal)}</span>
        </div>
      ))}
      <hr className="my-2" />
      <Row label="Ara toplam" value={formatTry(order.subtotal)} />
      <Row label="Indirim" value={formatTry(order.discountAmount)} />
      <Row label="Net toplam" value={formatTry(order.total)} strong />
      <p className="mt-4 text-center">Tesekkur ederiz.</p>
    </div>
  );
}

function formatTry(value: number) {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value || 0);
}

function statusLabel(status: string) {
  return ({ EMPTY: "Bos", OCCUPIED: "Acik", RESERVED: "Rezerve", CLEANING: "Temizlikte" } as Record<string, string>)[status] ?? status;
}
