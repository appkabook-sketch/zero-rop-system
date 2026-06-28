"use client";

import { Download, Printer } from "lucide-react";
import { CategorySalesChart, PaymentPieChart } from "./charts";

type ReportProps = {
  summary: { dailyRevenue: number; totalRevenue: number; orderCount: number; dailyOrderCount: number };
  sales: { orderNo: string; tableName: string; userName: string; total: number; payment: string; closedAt: string }[];
  products: { name: string; quantity: number; total: number }[];
  categories: { name: string; total: number }[];
  payments: { name: string; total: number }[];
  tables: { name: string; total: number }[];
  users: { name: string; total: number }[];
  stockMoves: { productName: string; type: string; quantity: number; beforeQty: number; afterQty: number; createdAt: string }[];
};

export function ReportView(props: ReportProps) {
  function csv() {
    const rows = [["Adisyon", "Masa", "Personel", "Odeme", "Tutar", "Tarih"], ...props.sales.map((sale) => [sale.orderNo, sale.tableName, sale.userName, sale.payment, String(sale.total), sale.closedAt])];
    const content = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "loca-cafe-satis-raporu.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-5 print-area">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-amber-300">Raporlar</p>
          <h1 className="mt-2 text-3xl font-black">Satis ve stok raporlari</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={csv} className="flex h-11 items-center gap-2 rounded-lg bg-emerald-400 px-4 font-bold text-slate-950"><Download className="size-5" /> CSV</button>
          <button onClick={() => window.print()} className="flex h-11 items-center gap-2 rounded-lg bg-white/10 px-4 font-bold"><Printer className="size-5" /> Yazdir</button>
        </div>
      </div>
      <section className="grid gap-4 md:grid-cols-4">
        <Stat title="Gunluk ciro" value={formatTry(props.summary.dailyRevenue)} />
        <Stat title="Toplam ciro" value={formatTry(props.summary.totalRevenue)} />
        <Stat title="Gunluk siparis" value={props.summary.dailyOrderCount} />
        <Stat title="Toplam siparis" value={props.summary.orderCount} />
      </section>
      <section className="grid gap-4 xl:grid-cols-2">
        <Panel title="Kategori raporu"><CategorySalesChart data={props.categories} /></Panel>
        <Panel title="Odeme tipi raporu"><PaymentPieChart data={props.payments.length ? props.payments : [{ name: "Veri yok", total: 1 }]} /></Panel>
      </section>
      <section className="grid gap-4 xl:grid-cols-3">
        <Table title="Urun bazli satis" rows={props.products.map((p) => [p.name, `${p.quantity} adet`, formatTry(p.total)])} />
        <Table title="Masa bazli ciro" rows={props.tables.map((t) => [t.name, formatTry(t.total)])} />
        <Table title="Personel islemleri" rows={props.users.map((u) => [u.name, formatTry(u.total)])} />
      </section>
      <Panel title="Satis listesi">
        <div className="overflow-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-slate-400"><tr><th className="p-2">Tarih</th><th>Adisyon</th><th>Masa</th><th>Personel</th><th>Odeme</th><th>Tutar</th></tr></thead>
            <tbody>
              {props.sales.map((sale) => (
                <tr key={sale.orderNo} className="border-t border-white/10">
                  <td className="p-2">{new Date(sale.closedAt).toLocaleString("tr-TR")}</td>
                  <td>{sale.orderNo}</td>
                  <td>{sale.tableName}</td>
                  <td>{sale.userName}</td>
                  <td>{sale.payment}</td>
                  <td>{formatTry(sale.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Table title="Stok hareket raporu" rows={props.stockMoves.map((m) => [new Date(m.createdAt).toLocaleString("tr-TR"), m.productName, typeLabel(m.type), String(m.quantity), `${m.beforeQty} -> ${m.afterQty}`])} />
    </div>
  );
}

function Stat({ title, value }: { title: string; value: string | number }) {
  return <div className="rounded-lg border border-white/10 bg-white/7 p-4"><p className="text-sm text-slate-400">{title}</p><p className="mt-2 text-2xl font-black">{value}</p></div>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-lg border border-white/10 bg-white/7 p-4"><h2 className="mb-4 text-xl font-black">{title}</h2>{children}</div>;
}

function Table({ title, rows }: { title: string; rows: (string | number)[][] }) {
  return (
    <Panel title={title}>
      <div className="grid gap-2">
        {rows.slice(0, 12).map((row, index) => (
          <div key={index} className="flex flex-wrap justify-between gap-2 rounded-lg bg-black/20 p-3 text-sm">
            {row.map((cell, cellIndex) => <span key={cellIndex} className={cellIndex === 0 ? "font-bold" : "text-slate-300"}>{cell}</span>)}
          </div>
        ))}
      </div>
    </Panel>
  );
}

function formatTry(value: number) {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value || 0);
}

function typeLabel(type: string) {
  return ({ SALE: "Satis", PURCHASE: "Stok girisi", WASTE: "Fire", ADJUSTMENT: "Duzeltme", RETURN: "Iade" } as Record<string, string>)[type] ?? type;
}
