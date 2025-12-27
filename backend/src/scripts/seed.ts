import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.product.count();
  if (count > 0) {
    console.log("Seed skipped: products already exist.");
    return;
  }

  await prisma.product.createMany({
    data: [
      { sku: "COCA-330", name: "Coca Cola 330ml", unit: "can", costPrice: 6000, sellPrice: 10000, stockQty: 120 },
      { sku: "PEPSI-330", name: "Pepsi 330ml", unit: "can", costPrice: 5500, sellPrice: 9500, stockQty: 80 },
      { sku: "AQUA-500", name: "Aqua 500ml", unit: "bottle", costPrice: 3000, sellPrice: 6000, stockQty: 200 },
      { sku: "SNACK-01", name: "Snack Spicy", unit: "bag", costPrice: 4000, sellPrice: 8000, stockQty: 40 },
      { sku: "MILK-01", name: "Milk Box", unit: "box", costPrice: 7000, sellPrice: 12000, stockQty: 25 },
    ],
  });

  console.log("Seed done: inserted demo products.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
