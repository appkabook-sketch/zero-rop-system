import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Gecerli e-posta girin."),
  password: z.string().min(6, "Sifre en az 6 karakter olmali."),
});

export const productSchema = z.object({
  name: z.string().min(2),
  categoryId: z.string().min(1),
  description: z.string().min(2),
  price: z.coerce.number().positive(),
  costPrice: z.coerce.number().min(0),
  stockQuantity: z.coerce.number().int().min(0),
  criticalStock: z.coerce.number().int().min(0),
  unit: z.string().min(1),
  image: z.string().min(1),
  active: z.coerce.boolean().default(true),
  showInQrMenu: z.coerce.boolean().default(true),
  soldOut: z.coerce.boolean().default(false),
  preparationMinutes: z.coerce.number().int().min(1),
  vatRate: z.coerce.number().min(0).max(100).optional(),
});

export const categorySchema = z.object({
  name: z.string().min(2),
  color: z.string().min(4),
  icon: z.string().min(1),
  sortOrder: z.coerce.number().int().min(0),
  active: z.coerce.boolean().default(true),
});

export const stockSchema = z.object({
  productId: z.string().min(1),
  type: z.enum(["PURCHASE", "WASTE", "ADJUSTMENT", "RETURN"]),
  quantity: z.coerce.number().int().positive(),
  note: z.string().optional(),
});
