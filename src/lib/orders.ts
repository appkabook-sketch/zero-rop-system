import { Prisma, PrismaClient } from "@/generated/prisma/client";

export async function recalcOrder(prisma: PrismaClient, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) throw new Error("Adisyon bulunamadi.");

  const subtotal = order.items.reduce((sum, item) => sum.plus(item.lineTotal), new Prisma.Decimal(0));
  const discountAmount =
    order.discountType === "PERCENT"
      ? subtotal.mul(order.discountValue).div(100)
      : order.discountValue;
  const total = Prisma.Decimal.max(0, subtotal.minus(discountAmount).plus(order.serviceCharge));

  return prisma.order.update({
    where: { id: orderId },
    data: { subtotal, discountAmount, total },
    include: {
      table: true,
      items: { include: { product: { include: { category: true } } }, orderBy: { createdAt: "asc" } },
      payments: { include: { parts: true } },
    },
  });
}

export function orderNo() {
  return `AD-${Date.now().toString(36).toUpperCase()}`;
}
