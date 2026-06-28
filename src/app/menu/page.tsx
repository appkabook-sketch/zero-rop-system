import { MenuClient } from "@/components/menu-client";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PublicMenuPage({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const params = await searchParams;
  const [categories, products, setting] = await Promise.all([
    prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.product.findMany({ where: { active: true, showInQrMenu: true }, include: { category: true }, orderBy: { name: "asc" } }),
    prisma.setting.findFirst(),
  ]);
  return (
    <MenuClient
      table={params.table}
      cafeName={setting?.cafeName ?? "Loca Cafe"}
      categories={categories.map((category) => ({ id: category.id, name: category.name, color: category.color }))}
      products={products.map((product) => ({
        id: product.id,
        name: product.name,
        categoryId: product.categoryId,
        categoryName: product.category.name,
        description: product.description,
        price: toNumber(product.price),
        image: product.image,
        available: product.stockQuantity > 0 && !product.soldOut,
      }))}
    />
  );
}
