import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { canManage, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest) {
  const user = await getSession();
  if (!user || !canManage(user.role)) return NextResponse.json({ message: "Yetkisiz islem." }, { status: 403 });
  const body = await request.json();
  const current = await prisma.setting.findFirst();
  if (!current) return NextResponse.json({ message: "Ayar kaydi bulunamadi." }, { status: 404 });
  const updated = await prisma.setting.update({
    where: { id: current.id },
    data: {
      cafeName: String(body.cafeName ?? current.cafeName),
      address: String(body.address ?? current.address),
      phone: String(body.phone ?? current.phone),
      taxInfo: body.taxInfo ? String(body.taxInfo) : null,
      serviceChargeEnabled: Boolean(body.serviceChargeEnabled),
      serviceChargeRate: new Prisma.Decimal(Number(body.serviceChargeRate ?? 0)),
      defaultDiscountRate: new Prisma.Decimal(Number(body.defaultDiscountRate ?? 0)),
      currency: "TRY",
      receiptFooter: String(body.receiptFooter ?? current.receiptFooter),
    },
  });
  return NextResponse.json(updated);
}
