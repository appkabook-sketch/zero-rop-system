import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.active) {
      return NextResponse.json({ message: "Kullanici bulunamadi." }, { status: 401 });
    }
    const valid = await compare(body.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ message: "E-posta veya sifre hatali." }, { status: 401 });
    }
    await createSession({ id: user.id, name: user.name, email: user.email, role: user.role });
    return NextResponse.json({ ok: true, role: user.role });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Giris yapilamadi." }, { status: 400 });
  }
}
