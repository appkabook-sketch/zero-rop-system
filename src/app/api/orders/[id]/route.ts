import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { recalcOrder } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ message: "Oturum gerekli." }, { status: 401 });
  const { id } = await context.params;
  try {
    const body = await request.json();
    await prisma.order.update({
      where: { id },
      data: {
        discountType: body.discountType || null,
        discountValue: new Prisma.Decimal(Number(body.discountValue ?? 0)),
        serviceCharge: new Prisma.Decimal(Number(body.serviceCharge ?? 0)),
        note: body.note ? String(body.note) : null,
      },
    });
    const order = await recalcOrder(prisma, id);
    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Adisyon guncellenemedi." }, { status: 400 });
  }
}
