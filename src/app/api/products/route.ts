import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { getSession, canManage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validators";
import { slugify } from "@/lib/slug";

export async function POST(request: NextRequest) {
  const user = await getSession();
  if (!user || !canManage(user.role)) return NextResponse.json({ message: "Yetkisiz islem." }, { status: 403 });
  try {
    const body = productSchema.parse(await request.json());
    const product = await prisma.product.create({
      data: {
        ...body,
        slug: `${slugify(body.name)}-${Date.now().toString(36)}`,
        price: new Prisma.Decimal(body.price),
        costPrice: new Prisma.Decimal(body.costPrice),
        vatRate: body.vatRate === undefined ? null : new Prisma.Decimal(body.vatRate),
      },
    });
    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Urun kaydedilemedi." }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getSession();
  if (!user || !canManage(user.role)) return NextResponse.json({ message: "Yetkisiz islem." }, { status: 403 });
  try {
    const { id, ...raw } = await request.json();
    const body = productSchema.parse(raw);
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...body,
        price: new Prisma.Decimal(body.price),
        costPrice: new Prisma.Decimal(body.costPrice),
        vatRate: body.vatRate === undefined ? null : new Prisma.Decimal(body.vatRate),
      },
    });
    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Urun guncellenemedi." }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getSession();
  if (!user || !canManage(user.role)) return NextResponse.json({ message: "Yetkisiz islem." }, { status: 403 });
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ message: "Urun secilmedi." }, { status: 400 });
  await prisma.product.update({ where: { id }, data: { active: false, showInQrMenu: false } });
  return NextResponse.json({ ok: true });
}
