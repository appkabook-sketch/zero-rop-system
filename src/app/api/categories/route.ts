import { NextRequest, NextResponse } from "next/server";
import { getSession, canManage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { categorySchema } from "@/lib/validators";
import { slugify } from "@/lib/slug";

export async function POST(request: NextRequest) {
  const user = await getSession();
  if (!user || !canManage(user.role)) return NextResponse.json({ message: "Yetkisiz islem." }, { status: 403 });
  try {
    const body = categorySchema.parse(await request.json());
    const category = await prisma.category.create({
      data: { ...body, slug: `${slugify(body.name)}-${Date.now().toString(36)}` },
    });
    return NextResponse.json(category);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Kategori kaydedilemedi." }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getSession();
  if (!user || !canManage(user.role)) return NextResponse.json({ message: "Yetkisiz islem." }, { status: 403 });
  try {
    const { id, ...raw } = await request.json();
    const body = categorySchema.parse(raw);
    const category = await prisma.category.update({ where: { id }, data: body });
    return NextResponse.json(category);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Kategori guncellenemedi." }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getSession();
  if (!user || !canManage(user.role)) return NextResponse.json({ message: "Yetkisiz islem." }, { status: 403 });
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ message: "Kategori secilmedi." }, { status: 400 });
  await prisma.category.update({ where: { id }, data: { active: false } });
  return NextResponse.json({ ok: true });
}
