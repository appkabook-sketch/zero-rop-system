import { redirect } from "next/navigation";
import { CategoryManager } from "@/components/category-manager";
import { canManage, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const user = await getSession();
  if (!user || !canManage(user.role)) redirect("/dashboard");
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <CategoryManager
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
        color: category.color,
        icon: category.icon,
        sortOrder: category.sortOrder,
        active: category.active,
        productCount: category._count.products,
      }))}
    />
  );
}
