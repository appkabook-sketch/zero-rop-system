import { NextRequest, NextResponse } from "next/server";
import { StockMovementType } from "@/generated/prisma/client";
import { getSession, canManage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stockSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const user = await getSession();
  if (!user || !canManage(user.role)) return NextResponse.json({ message: "Yetkisiz islem." }, { status: 403 });
  try {
    const body = stockSchema.parse(await request.json());
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: body.productId } });
      if (!product) throw new Error("Urun bulunamadi.");
      const beforeQty = product.stockQuantity;
      const delta =
        body.type === StockMovementType.PURCHASE || body.type === StockMovementType.RETURN
          ? body.quantity
          : body.type === StockMovementType.ADJUSTMENT
            ? body.quantity - beforeQty
            : -body.quantity;
      const afterQty = beforeQty + delta;
      if (afterQty < 0) throw new Error("Stok negatif olamaz.");
      const updated = await tx.product.update({
        where: { id: product.id },
        data: { stockQuantity: afterQty, soldOut: afterQty <= 0 },
      });
      await tx.stockMovement.create({
        data: {
          productId: product.id,
          userId: user.id,
          type: body.type,
          quantity: body.quantity,
          beforeQty,
          afterQty,
          note: body.note,
        },
      });
      return updated;
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Stok hareketi kaydedilemedi." }, { status: 400 });
  }
}
