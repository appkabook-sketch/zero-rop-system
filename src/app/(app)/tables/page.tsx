import { OrderBoard } from "@/components/order-board";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TablesPage() {
  const [tables, categories, products, setting] = await Promise.all([
    prisma.cafeTable.findMany({
      orderBy: [{ area: { sortOrder: "asc" } }, { name: "asc" }],
      include: {
        area: true,
        orders: {
          where: { status: "OPEN" },
          include: { payments: true, items: { include: { product: true }, orderBy: { createdAt: "asc" } } },
          take: 1,
        },
      },
    }),
    prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.product.findMany({ where: { active: true }, include: { category: true }, orderBy: { name: "asc" } }),
    prisma.setting.findFirst(),
  ]);

  return (
    <OrderBoard
      tables={tables.map((table) => ({
        id: table.id,
        name: table.name,
        area: table.area.name,
        status: table.status,
        qrSlug: table.qrSlug,
        order: table.orders[0]
          ? {
              id: table.orders[0].id,
              orderNo: table.orders[0].orderNo,
              subtotal: toNumber(table.orders[0].subtotal),
              discountType: table.orders[0].discountType,
              discountValue: toNumber(table.orders[0].discountValue),
              discountAmount: toNumber(table.orders[0].discountAmount),
              serviceCharge: toNumber(table.orders[0].serviceCharge),
              total: toNumber(table.orders[0].total),
              paidTotal: table.orders[0].payments.reduce((sum, payment) => sum + toNumber(payment.amount), 0),
              items: table.orders[0].items.map((item) => ({
                id: item.id,
                productId: item.productId,
                name: item.product.name,
                quantity: item.quantity,
                paidQuantity: item.paidQuantity,
                unitPrice: toNumber(item.unitPrice),
                lineTotal: toNumber(item.lineTotal),
                note: item.note,
              })),
            }
          : null,
      }))}
      categories={categories.map((category) => ({ id: category.id, name: category.name, color: category.color }))}
      products={products.map((product) => ({
        id: product.id,
        name: product.name,
        categoryId: product.categoryId,
        categoryName: product.category.name,
        description: product.description,
        price: toNumber(product.price),
        stockQuantity: product.stockQuantity,
        criticalStock: product.criticalStock,
        image: product.image,
        soldOut: product.soldOut,
      }))}
      serviceChargeRate={toNumber(setting?.serviceChargeRate)}
    />
  );
}
