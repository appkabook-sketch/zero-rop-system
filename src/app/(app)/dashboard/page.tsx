import { ArrowUpRight, ClipboardList, CreditCard, PackageX, ReceiptText, Table2 } from "lucide-react";
import { CategorySalesChart, PaymentPieChart } from "@/components/charts";
import { prisma } from "@/lib/prisma";
import { money, todayRange, toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { start, end } = todayRange();
  const [ordersToday, openOrders, activeTables, productsForStock, recentOrders, topItems] = await Promise.all([
    prisma.order.findMany({
      where: { status: "PAID", closedAt: { gte: start, lt: end } },
      include: { payments: true, items: { include: { product: { include: { category: true } } } }, table: true },
    }),
    prisma.order.count({ where: { status: "OPEN" } }),
    prisma.cafeTable.count({ where: { status: "OCCUPIED" } }),
    prisma.product.findMany({ where: { active: true }, include: { category: true }, orderBy: { stockQuantity: "asc" } }),
    prisma.order.findMany({ orderBy: { updatedAt: "desc" }, take: 8, include: { table: true, payments: true } }),
    prisma.orderItem.findMany({
      where: { order: { status: "PAID", closedAt: { gte: start, lt: end } } },
      include: { product: { include: { category: true } } },
    }),
  ]);
  const criticalProducts = productsForStock.filter((product) => product.stockQuantity <= product.criticalStock).slice(0, 8);

  const revenue = ordersToday.reduce((sum, order) => sum + toNumber(order.total), 0);
  const orderCount = ordersToday.length;
  const topMap = new Map<string, number>();
  const categoryMap = new Map<string, number>();
  for (const item of topItems) {
    topMap.set(item.product.name, (topMap.get(item.product.name) ?? 0) + item.quantity);
    categoryMap.set(item.product.category.name, (categoryMap.get(item.product.category.name) ?? 0) + toNumber(item.lineTotal));
  }
  const topProducts = [...topMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const categorySales = [...categoryMap.entries()].map(([name, total]) => ({ name, total }));
  const paymentMap = new Map<string, number>();
  for (const order of ordersToday) {
    for (const payment of order.payments) {
      paymentMap.set(payment.type, (paymentMap.get(payment.type) ?? 0) + toNumber(payment.amount));
    }
  }
  const paymentData = [...paymentMap.entries()].map(([name, total]) => ({ name: paymentLabel(name), total }));

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-amber-300">Genel durum</p>
          <h1 className="mt-2 text-3xl font-black md:text-4xl">Dashboard</h1>
        </div>
        <a href="/tables" className="flex h-11 items-center gap-2 rounded-lg bg-emerald-400 px-4 font-bold text-slate-950">
          Masalara git <ArrowUpRight className="size-5" />
        </a>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Stat title="Gunluk ciro" value={money(revenue)} icon={<CreditCard />} tone="emerald" />
        <Stat title="Acik adisyon" value={openOrders} icon={<ReceiptText />} tone="amber" />
        <Stat title="Aktif masa" value={activeTables} icon={<Table2 />} tone="cyan" />
        <Stat title="Kritik stok" value={criticalProducts.length} icon={<PackageX />} tone="red" />
        <Stat title="Bugunku siparis" value={orderCount} icon={<ClipboardList />} tone="violet" />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.3fr_.7fr]">
        <Panel title="Kategori bazli satis">
          <CategorySalesChart data={categorySales.length ? categorySales : [{ name: "Veri yok", total: 0 }]} />
        </Panel>
        <Panel title="Odeme dagilimi">
          <PaymentPieChart data={paymentData.length ? paymentData : [{ name: "Veri yok", total: 1 }]} />
        </Panel>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <Panel title="En cok satanlar">
          <div className="grid gap-3">
            {topProducts.length === 0 ? <Empty text="Bugun satis yok." /> : topProducts.map(([name, qty], index) => (
              <div key={name} className="flex items-center justify-between rounded-lg bg-white/5 p-3">
                <span className="font-semibold">{index + 1}. {name}</span>
                <span className="rounded-lg bg-emerald-400 px-3 py-1 text-sm font-bold text-slate-950">{qty} adet</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Son siparisler">
          <div className="grid gap-3">
            {recentOrders.map((order) => (
              <div key={order.id} className="rounded-lg border border-white/10 bg-white/5 p-3">
                <div className="flex justify-between gap-3">
                  <span className="font-bold">{order.table.name}</span>
                  <span className="text-amber-300">{money(order.total)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{order.orderNo} · {statusLabel(order.status)}</p>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Kritik stok uyarilari">
          <div className="grid gap-3">
            {criticalProducts.length === 0 ? <Empty text="Kritik stok yok." /> : criticalProducts.map((product) => (
              <div key={product.id} className="rounded-lg border border-red-400/30 bg-red-500/10 p-3">
                <div className="flex justify-between gap-3">
                  <span className="font-bold">{product.name}</span>
                  <span className="text-red-200">{product.stockQuantity} {product.unit}</span>
                </div>
                <p className="mt-1 text-xs text-slate-300">{product.category.name} · Esik {product.criticalStock}</p>
              </div>
            ))}
          </div>
        </Panel>
      </section>
    </div>
  );
}

function Stat({ title, value, icon, tone }: { title: string; value: string | number; icon: React.ReactNode; tone: string }) {
  const tones: Record<string, string> = {
    emerald: "bg-emerald-400 text-slate-950",
    amber: "bg-amber-300 text-slate-950",
    cyan: "bg-cyan-300 text-slate-950",
    red: "bg-red-400 text-white",
    violet: "bg-violet-400 text-white",
  };
  return (
    <div className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
      <div className={`mb-5 grid size-11 place-items-center rounded-lg ${tones[tone]}`}>{icon}</div>
      <p className="text-sm text-slate-400">{title}</p>
      <p className="mt-2 text-2xl font-black">{value}</p>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
      <h2 className="mb-4 text-lg font-black">{title}</h2>
      {children}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-lg border border-dashed border-white/15 p-6 text-center text-sm text-slate-400">{text}</div>;
}

function statusLabel(status: string) {
  return ({ OPEN: "Acik", PREPARING: "Hazirlaniyor", READY: "Hazir", SERVED: "Servis edildi", PAID: "Odendi", CANCELLED: "Iptal" } as Record<string, string>)[status] ?? status;
}

function paymentLabel(type: string) {
  return ({ CASH: "Nakit", CARD: "Kart", MIXED: "Karma" } as Record<string, string>)[type] ?? type;
}
