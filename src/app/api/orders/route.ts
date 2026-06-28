import { NextRequest, NextResponse } from "next/server";
import { Prisma, StockMovementType, TableStatus } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { orderNo, recalcOrder } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

type IncomingItem = {
  productId: string;
  quantity: number;
  note?: string;
};

export async function POST(request: NextRequest) {
  const user = await getSession();
  if (!user) return NextResponse.json({ message: "Oturum gerekli." }, { status: 401 });
  try {
    const body = await request.json();
    const tableId = String(body.tableId);
    const items: IncomingItem[] = Array.isArray(body.items)
      ? body.items.map((item: IncomingItem) => ({
          productId: String(item.productId),
          quantity: Math.max(1, Number(item.quantity ?? 1)),
          note: item.note ? String(item.note) : undefined,
        }))
      : [
          {
            productId: String(body.productId),
            quantity: Math.max(1, Number(body.quantity ?? 1)),
            note: body.note ? String(body.note) : undefined,
          },
        ];

    if (!items.length || items.some((item) => !item.productId)) {
      throw new Error("Kaydedilecek urun bulunamadi.");
    }

    const result = await prisma.$transaction(async (tx) => {
      let order = await tx.order.findFirst({
        where: { tableId, status: "OPEN" },
        include: { items: true },
      });
      if (!order) {
        order = await tx.order.create({
          data: { orderNo: orderNo(), tableId, userId: user.id },
          include: { items: true },
        });
      }

      const grouped = new Map<string, IncomingItem>();
      for (const item of items) {
        const key = `${item.productId}:${item.note ?? ""}`;
        const current = grouped.get(key);
        grouped.set(key, current ? { ...current, quantity: current.quantity + item.quantity } : item);
      }

      for (const item of grouped.values()) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product || !product.active || product.soldOut) throw new Error("Urun satis disi.");
        if (product.stockQuantity < item.quantity) {
          throw new Error(`${product.name} icin stok yetersiz. Kalan: ${product.stockQuantity}`);
        }

        const existing = await tx.orderItem.findFirst({
          where: { orderId: order.id, productId: item.productId, note: item.note ?? null },
        });
        if (existing) {
          const newQuantity = existing.quantity + item.quantity;
          await tx.orderItem.update({
            where: { id: existing.id },
            data: {
              quantity: newQuantity,
              lineTotal: new Prisma.Decimal(newQuantity).mul(existing.unitPrice),
            },
          });
        } else {
          await tx.orderItem.create({
            data: {
              orderId: order.id,
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: product.price,
              lineTotal: product.price.mul(item.quantity),
              note: item.note,
            },
          });
        }

        await tx.product.update({
          where: { id: product.id },
          data: { stockQuantity: { decrement: item.quantity }, soldOut: product.stockQuantity - item.quantity <= 0 },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            userId: user.id,
            type: StockMovementType.SALE,
            quantity: item.quantity,
            beforeQty: product.stockQuantity,
            afterQty: product.stockQuantity - item.quantity,
            note: `Adisyon ${order.orderNo}`,
          },
        });
      }
      await tx.cafeTable.update({ where: { id: tableId }, data: { status: TableStatus.OCCUPIED } });
      return order.id;
    });

    const order = await recalcOrder(prisma, result);
    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Siparis eklenemedi." }, { status: 400 });
  }
}
