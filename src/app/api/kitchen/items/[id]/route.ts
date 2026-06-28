import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ message: "Oturum gerekli." }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  const status = String(body.status) as OrderStatus;
  const allowed: OrderStatus[] = [OrderStatus.PREPARING, OrderStatus.READY, OrderStatus.SERVED];
  if (!allowed.includes(status)) {
    return NextResponse.json({ message: "Gecersiz durum." }, { status: 400 });
  }
  const item = await prisma.orderItem.update({ where: { id }, data: { kitchenStatus: status } });
  return NextResponse.json(item);
}
