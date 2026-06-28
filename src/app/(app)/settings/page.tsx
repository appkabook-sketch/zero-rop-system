import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/settings-form";
import { canManage, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getSession();
  if (!user || !canManage(user.role)) redirect("/dashboard");
  const [setting, users, areas] = await Promise.all([
    prisma.setting.findFirst(),
    prisma.user.findMany({ orderBy: { role: "asc" } }),
    prisma.tableArea.findMany({ include: { _count: { select: { tables: true } } }, orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <SettingsForm
      setting={{
        cafeName: setting?.cafeName ?? "Loca Cafe",
        address: setting?.address ?? "",
        phone: setting?.phone ?? "",
        taxInfo: setting?.taxInfo ?? "",
        serviceChargeEnabled: setting?.serviceChargeEnabled ?? true,
        serviceChargeRate: toNumber(setting?.serviceChargeRate),
        defaultDiscountRate: toNumber(setting?.defaultDiscountRate),
        receiptFooter: setting?.receiptFooter ?? "",
      }}
      users={users.map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, active: user.active }))}
      areas={areas.map((area) => ({ id: area.id, name: area.name, tableCount: area._count.tables }))}
    />
  );
}
