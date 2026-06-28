import { redirect } from "next/navigation";
import { StockManager } from "@/components/stock-manager";
import { canManage, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function StockPage() {
  const user = await getSession();
  if (!user || !canManage(user.role)) redirect("/dashboard");
  const [products, movements] = await Promise.all([
    prisma.product.findMany({ include: { category: true }, orderBy: { stockQuantity: "asc" } }),
    prisma.stockMovement.findMany({ include: { product: true, user: true }, orderBy: { createdAt: "desc" }, take: 40 }),
  ]);
  return (
    <StockManager
      products={products.map((product) => ({
        id: product.id,
        name: product.name,
        categoryName: product.category.name,
        stockQuantity: product.stockQuantity,
        criticalStock: product.criticalStock,
        unit: product.unit,
      }))}
      movements={movements.map((move) => ({
        id: move.id,
        productName: move.product.name,
        userName: move.user?.name ?? "Sistem",
        type: move.type,
        quantity: move.quantity,
        beforeQty: move.beforeQty,
        afterQty: move.afterQty,
        note: move.note,
        createdAt: move.createdAt.toISOString(),
      }))}
    />
  );
}
