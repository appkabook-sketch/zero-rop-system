import { NextRequest, NextResponse } from "next/server";
import { TableStatus } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { recalcOrder } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ message: "Oturum gerekli." }, { status: 401 });
  const { id } = await context.params;
  try {
    const body = await request.json();
    const targetTableId = String(body.targetTableId);
    const action = String(body.action);
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } });
      if (!order) throw new Error("Adisyon bulunamadi.");
      if (action === "move") {
        const targetOpen = await tx.order.findFirst({ where: { tableId: targetTableId, status: "OPEN" } });
        if (targetOpen) throw new Error("Hedef masada acik adisyon var. Birlestirme secin.");
        await tx.order.update({ where: { id }, data: { tableId: targetTableId } });
        await tx.cafeTable.update({ where: { id: order.tableId }, data: { status: TableStatus.EMPTY } });
        await tx.cafeTable.update({ where: { id: targetTableId }, data: { status: TableStatus.OCCUPIED } });
        return id;
      }
      if (action === "merge") {
        const targetOpen = await tx.order.findFirst({ where: { tableId: targetTableId, status: "OPEN" } });
        if (!targetOpen) throw new Error("Hedef masada acik adisyon yok.");
        await tx.orderItem.updateMany({ where: { orderId: id }, data: { orderId: targetOpen.id } });
        await tx.order.update({ where: { id }, data: { status: "CANCELLED", closedAt: new Date() } });
        await tx.cafeTable.update({ where: { id: order.tableId }, data: { status: TableStatus.EMPTY } });
        return targetOpen.id;
      }
      throw new Error("Gecersiz masa islemi.");
    });
    const order = await recalcOrder(prisma, result);
    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Masa islemi yapilamadi." }, { status: 400 });
  }
}
