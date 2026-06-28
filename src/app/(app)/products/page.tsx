import { redirect } from "next/navigation";
import { ProductManager } from "@/components/product-manager";
import { canManage, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const user = await getSession();
  if (!user || !canManage(user.role)) redirect("/dashboard");
  const [products, categories] = await Promise.all([
    prisma.product.findMany({ include: { category: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <ProductManager
      categories={categories.map((category) => ({ id: category.id, name: category.name }))}
      products={products.map((product) => ({
        id: product.id,
        name: product.name,
        categoryId: product.categoryId,
        categoryName: product.category.name,
        description: product.description,
        price: toNumber(product.price),
        costPrice: toNumber(product.costPrice),
        stockQuantity: product.stockQuantity,
        criticalStock: product.criticalStock,
        unit: product.unit,
        image: product.image,
        active: product.active,
        showInQrMenu: product.showInQrMenu,
        soldOut: product.soldOut,
        preparationMinutes: product.preparationMinutes,
        vatRate: toNumber(product.vatRate),
      }))}
    />
  );
}
