import { redirect } from "next/navigation";
import { ReportView } from "@/components/report-view";
import { canSeeReports, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayRange, toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const user = await getSession();
  if (!user || !canSeeReports(user.role)) redirect("/dashboard");
  const { start, end } = todayRange();
  const [orders, stockMoves] = await Promise.all([
    prisma.order.findMany({
      where: { status: "PAID" },
      include: { table: true, user: true, payments: true, items: { include: { product: { include: { category: true } } } } },
      orderBy: { closedAt: "desc" },
      take: 200,
    }),
    prisma.stockMovement.findMany({ include: { product: true }, orderBy: { createdAt: "desc" }, take: 80 }),
  ]);

  const todayOrders = orders.filter((order) => order.closedAt && order.closedAt >= start && order.closedAt < end);
  const productMap = new Map<string, { name: string; quantity: number; total: number }>();
  const categoryMap = new Map<string, number>();
  const tableMap = new Map<string, number>();
  const userMap = new Map<string, number>();
  const paymentMap = new Map<string, number>();

  for (const order of orders) {
    tableMap.set(order.table.name, (tableMap.get(order.table.name) ?? 0) + toNumber(order.total));
    userMap.set(order.user?.name ?? "Sistem", (userMap.get(order.user?.name ?? "Sistem") ?? 0) + toNumber(order.total));
    for (const payment of order.payments) paymentMap.set(payment.type, (paymentMap.get(payment.type) ?? 0) + toNumber(payment.amount));
    for (const item of order.items) {
      const current = productMap.get(item.product.name) ?? { name: item.product.name, quantity: 0, total: 0 };
      current.quantity += item.quantity;
      current.total += toNumber(item.lineTotal);
      productMap.set(item.product.name, current);
      categoryMap.set(item.product.category.name, (categoryMap.get(item.product.category.name) ?? 0) + toNumber(item.lineTotal));
    }
  }

  return (
    <ReportView
      summary={{
        dailyRevenue: todayOrders.reduce((sum, order) => sum + toNumber(order.total), 0),
        totalRevenue: orders.reduce((sum, order) => sum + toNumber(order.total), 0),
        orderCount: orders.length,
        dailyOrderCount: todayOrders.length,
      }}
      sales={orders.map((order) => ({
        orderNo: order.orderNo,
        tableName: order.table.name,
        userName: order.user?.name ?? "Sistem",
        total: toNumber(order.total),
        payment: order.payments.map((payment) => payment.type).join(", "),
        closedAt: order.closedAt?.toISOString() ?? order.createdAt.toISOString(),
      }))}
      products={[...productMap.values()].sort((a, b) => b.total - a.total)}
      categories={[...categoryMap.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total)}
      payments={[...paymentMap.entries()].map(([name, total]) => ({ name, total }))}
      tables={[...tableMap.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total)}
      users={[...userMap.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total)}
      stockMoves={stockMoves.map((move) => ({
        productName: move.product.name,
        type: move.type,
        quantity: move.quantity,
        beforeQty: move.beforeQty,
        afterQty: move.afterQty,
        createdAt: move.createdAt.toISOString(),
      }))}
    />
  );
}
