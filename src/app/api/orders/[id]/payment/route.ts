import { NextRequest, NextResponse } from "next/server";
import { CashMovementType, OrderStatus, PaymentPartType, PaymentType, Prisma, TableStatus } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { recalcOrder } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ message: "Oturum gerekli." }, { status: 401 });
  const { id } = await context.params;
  try {
    const body = await request.json();
    const cash = new Prisma.Decimal(Number(body.cash ?? 0));
    const card = new Prisma.Decimal(Number(body.card ?? 0));
    const paid = cash.plus(card);
    const order = await recalcOrder(prisma, id);
    const existingPaid = order.payments.reduce((sum, payment) => sum.plus(payment.amount), new Prisma.Decimal(0));
    const selections = Array.isArray(body.selections)
      ? body.selections
          .map((selection: { itemId: string; quantity: number }) => ({
            itemId: String(selection.itemId),
            quantity: Math.max(0, Number(selection.quantity ?? 0)),
          }))
          .filter((selection: { itemId: string; quantity: number }) => selection.itemId && selection.quantity > 0)
      : [];
    const itemsById = new Map(order.items.map((item) => [item.id, item]));
    let selectedAmount = new Prisma.Decimal(0);

    for (const selection of selections) {
      const item = itemsById.get(selection.itemId);
      if (!item) throw new Error("Odeme kalemi bulunamadi.");
      const remainingQty = item.quantity - item.paidQuantity;
      if (selection.quantity > remainingQty) throw new Error(`${item.product.name} icin kalan adet ${remainingQty}.`);
      selectedAmount = selectedAmount.plus(item.unitPrice.mul(selection.quantity));
    }

    const remainingTotal = Prisma.Decimal.max(0, order.total.minus(existingPaid));
    const amountDue = selections.length ? Prisma.Decimal.min(selectedAmount, remainingTotal) : remainingTotal;
    if (amountDue.lessThanOrEqualTo(0)) throw new Error("Odenecek kalan tutar yok.");
    if (paid.lessThan(amountDue)) throw new Error("Odenen tutar secilen tutardan az olamaz.");
    const paymentType = cash.greaterThan(0) && card.greaterThan(0) ? PaymentType.MIXED : cash.greaterThan(0) ? PaymentType.CASH : PaymentType.CARD;

    await prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          orderId: id,
          userId: user.id,
          type: paymentType,
          amount: amountDue,
          parts: {
            create: [
              ...(cash.greaterThan(0) ? [{ type: PaymentPartType.CASH, amount: cash }] : []),
              ...(card.greaterThan(0) ? [{ type: PaymentPartType.CARD, amount: card }] : []),
            ],
          },
        },
      });
      await tx.cashMovement.create({
        data: {
          orderId: id,
          type: CashMovementType.SALE,
          amount: amountDue,
          description: `${order.table.name} odeme alindi`,
        },
      });

      if (selections.length) {
        for (const selection of selections) {
          await tx.orderItem.update({
            where: { id: selection.itemId },
            data: { paidQuantity: { increment: selection.quantity } },
          });
        }
      } else {
        await tx.orderItem.updateMany({
          where: { orderId: id },
          data: { paidQuantity: { set: 999999 } },
        });
      }

      const latestItems = await tx.orderItem.findMany({ where: { orderId: id } });
      const allItemsPaid = latestItems.every((item) => item.paidQuantity >= item.quantity);
      const newPaidTotal = existingPaid.plus(amountDue);
      if (allItemsPaid || newPaidTotal.greaterThanOrEqualTo(order.total)) {
        await tx.order.update({ where: { id }, data: { status: OrderStatus.PAID, closedAt: new Date() } });
        await tx.orderItem.updateMany({ where: { orderId: id }, data: { kitchenStatus: OrderStatus.SERVED } });
        await tx.cafeTable.update({ where: { id: order.tableId }, data: { status: TableStatus.EMPTY } });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Odeme alinamadi." }, { status: 400 });
  }
}
