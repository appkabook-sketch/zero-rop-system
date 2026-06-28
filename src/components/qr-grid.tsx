"use client";

import { QRCodeSVG } from "qrcode.react";
import { Printer, QrCode } from "lucide-react";

type Table = { id: string; name: string; area: string; qrSlug: string };

export function QrGrid({ cafeName, tables }: { cafeName: string; tables: Table[] }) {
  const baseUrl = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <div className="grid gap-5 print-area">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-amber-300">QR Menu</p>
          <h1 className="mt-2 text-3xl font-black">Masa QR kodlari</h1>
        </div>
        <button onClick={() => window.print()} className="flex h-11 items-center gap-2 rounded-lg bg-emerald-400 px-4 font-bold text-slate-950"><Printer className="size-5" /> Yazdir</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tables.map((table) => {
          const url = `${baseUrl}/menu?table=${encodeURIComponent(table.qrSlug)}`;
          return (
            <article key={table.id} className="rounded-lg border border-white/10 bg-white p-4 text-slate-950">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500">{cafeName}</p>
                  <h2 className="text-xl font-black">{table.name}</h2>
                </div>
                <QrCode className="size-6" />
              </div>
              <div className="grid place-items-center rounded-lg bg-slate-50 p-4">
                <QRCodeSVG value={url} size={180} />
              </div>
              <p className="mt-3 break-all text-xs text-slate-500">{url}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
