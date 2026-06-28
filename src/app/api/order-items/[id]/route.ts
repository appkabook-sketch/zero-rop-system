import { NextRequest, NextResponse } from "next/server";
import { StockMovementType } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { recalcOrder } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ message: "Oturum gerekli." }, { status: 401 });
  const { id } = await context.params;
  try {
    const body = await request.json();
    const quantity = Math.max(0, Number(body.quantity));
    const note = body.note === undefined ? undefined : String(body.note);
    const orderId = await prisma.$transaction(async (tx) => {
      const item = await tx.orderItem.findUnique({ where: { id }, include: { product: true } });
      if (!item) throw new Error("Satir bulunamadi.");
      if (quantity < item.paidQuantity) throw new Error("Odenmis adet silinemez veya azaltilamaz.");
      const diff = quantity - item.quantity;
      if (diff > 0 && item.product.stockQuantity < diff) {
        throw new Error(`${item.product.name} icin stok yetersiz. Kalan: ${item.product.stockQuantity}`);
      }
      if (diff !== 0) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { decrement: diff }, soldOut: item.product.stockQuantity - diff <= 0 },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            userId: user.id,
            type: diff > 0 ? StockMovementType.SALE : StockMovementType.RETURN,
            quantity: Math.abs(diff),
            beforeQty: item.product.stockQuantity,
            afterQty: item.product.stockQuantity - diff,
            note: "Adisyon satir guncelleme",
          },
        });
      }
      if (quantity === 0) {
        await tx.orderItem.delete({ where: { id } });
      } else {
        await tx.orderItem.update({
          where: { id },
          data: { quantity, lineTotal: item.unitPrice.mul(quantity), ...(note !== undefined ? { note } : {}) },
        });
      }
      return item.orderId;
    });
    const order = await recalcOrder(prisma, orderId);
    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Satir guncellenemedi." }, { status: 400 });
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ message: "Oturum gerekli." }, { status: 401 });
  const { id } = await context.params;
  try {
    const orderId = await prisma.$transaction(async (tx) => {
      const item = await tx.orderItem.findUnique({ where: { id }, include: { product: true } });
      if (!item) throw new Error("Satir bulunamadi.");
      if (item.paidQuantity > 0) throw new Error("Odenmis satir silinemez.");
      await tx.product.update({
        where: { id: item.productId },
        data: { stockQuantity: { increment: item.quantity }, soldOut: false },
      });
      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          userId: user.id,
          type: StockMovementType.RETURN,
          quantity: item.quantity,
          beforeQty: item.product.stockQuantity,
          afterQty: item.product.stockQuantity + item.quantity,
          note: "Adisyon satir iptali",
        },
      });
      await tx.orderItem.delete({ where: { id } });
      return item.orderId;
    });
    const order = await recalcOrder(prisma, orderId);
    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Satir silinemedi." }, { status: 400 });
  }
}
