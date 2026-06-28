import { redirect } from "next/navigation";
import { QrGrid } from "@/components/qr-grid";
import { canManage, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function QrPage() {
  const user = await getSession();
  if (!user || !canManage(user.role)) redirect("/dashboard");
  const [tables, setting] = await Promise.all([
    prisma.cafeTable.findMany({ include: { area: true }, orderBy: [{ area: { sortOrder: "asc" } }, { name: "asc" }] }),
    prisma.setting.findFirst(),
  ]);
  return (
    <QrGrid
      cafeName={setting?.cafeName ?? "Loca Cafe"}
      tables={tables.map((table) => ({ id: table.id, name: table.name, area: table.area.name, qrSlug: table.qrSlug }))}
    />
  );
}
