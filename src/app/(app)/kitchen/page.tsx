import { KitchenBoard } from "@/components/kitchen-board";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function KitchenPage() {
  const items = await prisma.orderItem.findMany({
    where: { order: { status: "OPEN" } },
    include: { product: true, order: { include: { table: true } } },
    orderBy: { createdAt: "asc" },
  });
  return (
    <KitchenBoard
      items={items.map((item) => ({
        id: item.id,
        productName: item.product.name,
        quantity: item.quantity,
        note: item.note,
        status: item.kitchenStatus,
        tableName: item.order.table.name,
        orderNo: item.order.orderNo,
        createdAt: item.createdAt.toISOString(),
      }))}
    />
  );
}
