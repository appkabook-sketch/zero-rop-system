import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import {
  CashMovementType,
  OrderStatus,
  PaymentPartType,
  PaymentType,
  Prisma,
  PrismaClient,
  Role,
  StockMovementType,
  TableStatus,
} from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL tanimli degil.");
}
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const money = (value: number) => new Prisma.Decimal(value.toFixed(2));
const slug = (text: string) =>
  text
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

async function main() {
  await prisma.paymentPart.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.cashMovement.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.cafeTable.deleteMany();
  await prisma.tableArea.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await hash("Demo123!", 10);
  const admin = await prisma.user.create({
    data: { name: "Admin", email: "admin@demo.com", passwordHash, role: Role.ADMIN },
  });
  await prisma.user.createMany({
    data: [
      { name: "Kasa", email: "kasa@demo.com", passwordHash, role: Role.CASHIER },
      { name: "Garson", email: "garson@demo.com", passwordHash, role: Role.WAITER },
    ],
  });

  await prisma.setting.create({
    data: {
      cafeName: "Loca Cafe",
      address: "Moda Cad. No: 14 Kadikoy / Istanbul",
      phone: "+90 216 000 00 00",
      taxInfo: "Demo Vergi Dairesi 1234567890",
      serviceChargeEnabled: true,
      serviceChargeRate: money(8),
      receiptFooter: "Afiyet olsun. Loca Cafe yine bekler.",
    },
  });

  const categorySeeds = [
    ["Sicak Icecekler", "#22c55e", "coffee"],
    ["Soguk Icecekler", "#06b6d4", "cup-soda"],
    ["Tatlilar", "#f59e0b", "cake"],
    ["Atistirmaliklar", "#84cc16", "sandwich"],
    ["Ana Yemekler", "#ef4444", "utensils"],
    ["Kahvalti", "#eab308", "egg"],
    ["Kampanyalar", "#a855f7", "badge-percent"],
  ] as const;

  const categories = new Map<string, string>();
  for (const [index, [name, color, icon]] of categorySeeds.entries()) {
    const category = await prisma.category.create({
      data: { name, slug: slug(name), color, icon, sortOrder: index + 1 },
    });
    categories.set(name, category.id);
  }

  const areas = await Promise.all(
    ["Bahce", "Salon", "Teras", "VIP"].map((name, index) =>
      prisma.tableArea.create({ data: { name, sortOrder: index + 1 } }),
    ),
  );

  const tableNames = [
    "Bahce 1",
    "Bahce 2",
    "Bahce 3",
    "Bahce 4",
    "Bahce 5",
    "Salon 1",
    "Salon 2",
    "Salon 3",
    "Salon 4",
    "Salon 5",
    "Salon 6",
    "Salon 7",
    "Teras 1",
    "Teras 2",
    "Teras 3",
    "Teras 4",
    "VIP 1",
    "VIP 2",
    "VIP 3",
    "Paket 1",
  ];
  for (const [index, name] of tableNames.entries()) {
    const area = name.startsWith("Bahce")
      ? areas[0]
      : name.startsWith("Teras")
        ? areas[2]
        : name.startsWith("VIP")
          ? areas[3]
          : areas[1];
    await prisma.cafeTable.create({
      data: {
        name,
        qrSlug: slug(name),
        seats: name.startsWith("VIP") ? 6 : 4,
        areaId: area.id,
        status: index === 2 ? TableStatus.RESERVED : index === 7 ? TableStatus.CLEANING : TableStatus.EMPTY,
      },
    });
  }

  const productSeeds = [
    ["Espresso", "Sicak Icecekler", 55, 22, "Yogun aromali tek shot kahve.", "coffee.svg", 28, 6],
    ["Americano", "Sicak Icecekler", 70, 28, "Dengeli ve sicak klasik kahve.", "coffee.svg", 36, 8],
    ["Latte", "Sicak Icecekler", 88, 35, "Sutlu, yumusak icimli kahve.", "latte.svg", 24, 6],
    ["Cappuccino", "Sicak Icecekler", 90, 36, "Kopuklu Italyan klasigi.", "latte.svg", 22, 6],
    ["Flat White", "Sicak Icecekler", 96, 38, "Cift shot, kadifemsi sut.", "latte.svg", 18, 5],
    ["Turk Kahvesi", "Sicak Icecekler", 65, 20, "Geleneksel bol kopuklu kahve.", "turkish-coffee.svg", 30, 7],
    ["Cay", "Sicak Icecekler", 28, 8, "Ince belli bardakta demli cay.", "tea.svg", 70, 15],
    ["Ihlamur", "Sicak Icecekler", 48, 14, "Rahatlatici bitki cayi.", "tea.svg", 15, 5],
    ["Ice Latte", "Soguk Icecekler", 98, 37, "Buzlu sutlu espresso.", "iced.svg", 25, 6],
    ["Cold Brew", "Soguk Icecekler", 105, 42, "Uzun demleme soguk kahve.", "iced.svg", 17, 5],
    ["Limonata", "Soguk Icecekler", 72, 24, "Ev yapimi ferah limonata.", "lemonade.svg", 20, 5],
    ["Cilekli Limonata", "Soguk Icecekler", 82, 28, "Cilek puresiyle tatli-ferah.", "lemonade.svg", 14, 5],
    ["Soda", "Soguk Icecekler", 35, 12, "Sade maden suyu.", "soda.svg", 60, 12],
    ["Ayran", "Soguk Icecekler", 38, 14, "Kopuklu geleneksel ayran.", "soda.svg", 45, 10],
    ["Su", "Soguk Icecekler", 18, 5, "Cam sise su.", "soda.svg", 90, 20],
    ["Cheesecake", "Tatlilar", 125, 54, "Frambuaz soslu cheesecake.", "cake.svg", 10, 4],
    ["Brownie", "Tatlilar", 115, 48, "Sicak cikolatali brownie.", "cake.svg", 8, 4],
    ["San Sebastian", "Tatlilar", 145, 60, "Kremamsi yanik cheesecake.", "cake.svg", 6, 3],
    ["Tiramisu", "Tatlilar", 130, 52, "Kahveli Italyan tatlisi.", "cake.svg", 12, 4],
    ["Magnolia", "Tatlilar", 105, 42, "Muzlu biskuvili kup.", "cake.svg", 13, 4],
    ["Sufle", "Tatlilar", 118, 47, "Akan cikolatali sicak tatli.", "cake.svg", 9, 3],
    ["Patates Kizartmasi", "Atistirmaliklar", 86, 34, "Baharatli citir patates.", "fries.svg", 38, 8],
    ["Mozzarella Stick", "Atistirmaliklar", 112, 51, "Citir peynir cubuklari.", "fries.svg", 16, 5],
    ["Karışık Cerez", "Atistirmaliklar", 96, 46, "Sosyal tabaklik cerez.", "snack.svg", 25, 6],
    ["Kulup Tost", "Atistirmaliklar", 135, 55, "Bol malzemeli tost tabagi.", "toast.svg", 20, 5],
    ["Kasarli Tost", "Atistirmaliklar", 88, 32, "Bol kasarli sicak tost.", "toast.svg", 28, 6],
    ["Sucuklu Tost", "Atistirmaliklar", 98, 40, "Sucuk ve kasar ikilisi.", "toast.svg", 23, 6],
    ["Hamburger", "Ana Yemekler", 185, 82, "Dana burger, patates ile.", "burger.svg", 18, 5],
    ["Cheeseburger", "Ana Yemekler", 205, 92, "Cheddar peynirli burger.", "burger.svg", 16, 5],
    ["Tavuk Wrap", "Ana Yemekler", 168, 70, "Izgara tavuklu wrap.", "wrap.svg", 21, 5],
    ["Pesto Makarna", "Ana Yemekler", 178, 72, "Feslegen pestolu penne.", "pasta.svg", 14, 5],
    ["Alfredo Makarna", "Ana Yemekler", 186, 76, "Kremali tavuklu fettuccine.", "pasta.svg", 12, 5],
    ["Sezar Salata", "Ana Yemekler", 155, 61, "Tavuklu taze sezar.", "salad.svg", 19, 5],
    ["Serpme Kahvalti", "Kahvalti", 390, 180, "Iki kisilik zengin kahvalti.", "breakfast.svg", 9, 3],
    ["Menemen", "Kahvalti", 120, 46, "Bakir sahanda menemen.", "breakfast.svg", 18, 5],
    ["Omlet", "Kahvalti", 110, 40, "Peynirli otlu omlet.", "breakfast.svg", 20, 5],
    ["Pancake", "Kahvalti", 138, 56, "Meyveli ve balli pancake.", "breakfast.svg", 13, 4],
    ["Kahve + Tatli", "Kampanyalar", 165, 74, "Americano ve brownie menusu.", "combo.svg", 20, 5],
    ["Burger Menu", "Kampanyalar", 240, 112, "Burger, patates, icecek.", "combo.svg", 18, 5],
    ["Kahvalti Tabagi", "Kampanyalar", 175, 76, "Tek kisilik demo kahvalti.", "combo.svg", 15, 5],
  ] as const;

  const createdProducts = [];
  for (const [index, item] of productSeeds.entries()) {
    const [name, categoryName, price, cost, description, image, stock, critical] = item;
    createdProducts.push(
      await prisma.product.create({
        data: {
          name,
          slug: slug(name),
          description,
          price: money(price),
          costPrice: money(cost),
          stockQuantity: index === 17 ? 2 : stock,
          criticalStock: critical,
          unit: "adet",
          image: `/products/${image}`,
          active: true,
          showInQrMenu: true,
          soldOut: false,
          preparationMinutes: categoryName === "Ana Yemekler" ? 16 : categoryName === "Tatlilar" ? 7 : 5,
          vatRate: money(10),
          categoryId: categories.get(categoryName)!,
        },
      }),
    );
  }

  const allTables = await prisma.cafeTable.findMany({ orderBy: { name: "asc" } });
  const openTables = allTables.filter((table) => ["Bahce 1", "Salon 2", "VIP 1"].includes(table.name));
  for (const [index, table] of openTables.entries()) {
    const order = await prisma.order.create({
      data: {
        orderNo: `ACIK-${String(index + 1).padStart(4, "0")}`,
        tableId: table.id,
        userId: admin.id,
        status: OrderStatus.OPEN,
      },
    });
    const picks = [createdProducts[index], createdProducts[index + 8], createdProducts[index + 16]];
    for (const product of picks) {
      const qty = index + 1;
      const beforeQty = product.stockQuantity;
      await prisma.orderItem.create({
        data: {
          orderId: order.id,
          productId: product.id,
          quantity: qty,
          unitPrice: product.price,
          lineTotal: product.price.mul(qty),
          note: index === 0 ? "Az sekerli" : null,
        },
      });
      await prisma.product.update({
        where: { id: product.id },
        data: { stockQuantity: { decrement: qty } },
      });
      await prisma.stockMovement.create({
        data: {
          productId: product.id,
          userId: admin.id,
          type: StockMovementType.SALE,
          quantity: qty,
          beforeQty,
          afterQty: beforeQty - qty,
          note: `${table.name} acik adisyon`,
        },
      });
    }
    await recalcOrder(order.id);
    await prisma.cafeTable.update({ where: { id: table.id }, data: { status: TableStatus.OCCUPIED } });
  }

  for (let index = 0; index < 6; index++) {
    const table = allTables[index + 10];
    const order = await prisma.order.create({
      data: {
        orderNo: `ODENDI-${String(index + 1).padStart(4, "0")}`,
        tableId: table.id,
        userId: admin.id,
        status: OrderStatus.PAID,
        closedAt: new Date(Date.now() - index * 1000 * 60 * 38),
      },
    });
    const picks = [createdProducts[(index * 3) % createdProducts.length], createdProducts[(index * 3 + 9) % createdProducts.length]];
    for (const product of picks) {
      const qty = (index % 2) + 1;
      await prisma.orderItem.create({
        data: {
          orderId: order.id,
          productId: product.id,
          quantity: qty,
          unitPrice: product.price,
          lineTotal: product.price.mul(qty),
          kitchenStatus: OrderStatus.SERVED,
        },
      });
    }
    const total = await recalcOrder(order.id);
    const type = index % 3 === 0 ? PaymentType.CASH : index % 3 === 1 ? PaymentType.CARD : PaymentType.MIXED;
    await prisma.payment.create({
      data: {
        orderId: order.id,
        userId: admin.id,
        type,
        amount: total,
        parts: {
          create:
            type === PaymentType.MIXED
              ? [
                  { type: PaymentPartType.CASH, amount: total.div(2) },
                  { type: PaymentPartType.CARD, amount: total.minus(total.div(2)) },
                ]
              : [{ type: type === PaymentType.CASH ? PaymentPartType.CASH : PaymentPartType.CARD, amount: total }],
        },
      },
    });
    await prisma.cashMovement.create({
      data: { orderId: order.id, type: CashMovementType.SALE, amount: total, description: `${table.name} odeme` },
    });
  }

  for (const product of createdProducts.slice(0, 14)) {
    await prisma.stockMovement.create({
      data: {
        productId: product.id,
        userId: admin.id,
        type: StockMovementType.PURCHASE,
        quantity: 10,
        beforeQty: Math.max(0, product.stockQuantity - 10),
        afterQty: product.stockQuantity,
        note: "Demo stok girisi",
      },
    });
  }

  await prisma.activityLog.createMany({
    data: [
      { userId: admin.id, action: "SEED", detail: "Demo veriler olusturuldu" },
      { userId: admin.id, action: "QR_MENU", detail: "Okunabilir QR menu hazirlandi" },
    ],
  });
}

async function recalcOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) throw new Error("Order not found");
  const subtotal = order.items.reduce((sum, item) => sum.plus(item.lineTotal), new Prisma.Decimal(0));
  const discountAmount =
    order.discountType === "PERCENT" ? subtotal.mul(order.discountValue).div(100) : order.discountValue;
  const serviceCharge = order.serviceCharge;
  const total = Prisma.Decimal.max(0, subtotal.minus(discountAmount).plus(serviceCharge));
  await prisma.order.update({
    where: { id: orderId },
    data: { subtotal, discountAmount, total },
  });
  return total;
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
