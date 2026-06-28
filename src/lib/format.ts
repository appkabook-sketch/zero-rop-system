import { Prisma } from "@/generated/prisma/client";

export const currency = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 2,
});

export function money(value: Prisma.Decimal | number | string | null | undefined) {
  if (value === null || value === undefined) return currency.format(0);
  const numeric = typeof value === "number" ? value : Number(value.toString());
  return currency.format(numeric);
}

export function toNumber(value: Prisma.Decimal | number | string | null | undefined) {
  if (value === null || value === undefined) return 0;
  return typeof value === "number" ? value : Number(value.toString());
}

export function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}
