import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { branchInventory, branches, loyaltyAccounts, loyaltyTransactions, productVariants, products } from "@/db/schema";
import { BRANCH_SEEDS, FALLBACK_PRODUCTS, SEED_PRODUCTS, type BranchAvailability, type StoreProduct, type StoreVariant } from "@/lib/catalog";

let seedTask: Promise<void> | undefined;

export async function ensureSeedData() {
  const existing = await db.select({ id: products.id }).from(products).limit(1);
  if (existing.length) return;
  if (!seedTask) {
    seedTask = (async () => {
      await db.insert(branches).values(BRANCH_SEEDS).onConflictDoNothing();
      await db.insert(products).values(SEED_PRODUCTS.map(({ colors: _colors, sizes: _sizes, ...product }) => product)).onConflictDoNothing();

      const productRows = await db.select({ id: products.id, slug: products.slug }).from(products);
      const productIds = new Map(productRows.map((product) => [product.slug, product.id]));
      const variantsToCreate = SEED_PRODUCTS.flatMap((product) => {
        const productId = productIds.get(product.slug);
        if (!productId) return [];
        return product.colors.flatMap((color, colorIndex) => product.sizes.map((size, sizeIndex) => ({
          productId,
          colorName: color.name,
          colorHex: color.hex,
          size,
          sku: `${product.slug}-${colorIndex + 1}-${sizeIndex + 1}`,
        })));
      });
      if (variantsToCreate.length) await db.insert(productVariants).values(variantsToCreate).onConflictDoNothing();

      const [variantRows, branchRows] = await Promise.all([
        db.select({ id: productVariants.id, productId: productVariants.productId, colorName: productVariants.colorName, size: productVariants.size }).from(productVariants),
        db.select({ id: branches.id, name: branches.name }).from(branches),
      ]);
      const slugById = new Map(productRows.map((product) => [product.id, product.slug]));
      const branchIds = new Map(branchRows.map((branch) => [branch.name, branch.id]));
      const quantities = variantRows.flatMap((variant) => {
        const slug = slugById.get(variant.productId);
        const productIndex = SEED_PRODUCTS.findIndex((product) => product.slug === slug);
        const product = SEED_PRODUCTS[productIndex];
        if (!product || productIndex < 0) return [];
        const colorIndex = product.colors.findIndex((color) => color.name === variant.colorName);
        const sizeIndex = product.sizes.indexOf(variant.size);
        return BRANCH_SEEDS.map((branch, branchIndex) => {
          const branchId = branchIds.get(branch.name);
          if (!branchId) return null;
          let quantity = branchIndex === 0 ? 2 + ((productIndex + colorIndex + sizeIndex) % 3) :
            branchIndex === 1 ? ((productIndex + colorIndex + sizeIndex) % 3 === 0 ? 0 : 1) :
              ((productIndex + colorIndex) % 3 === 1 ? 0 : 1);
          if (productIndex === 0 && colorIndex === 0 && sizeIndex === 0 && branchIndex === 0) quantity = 3;
          return { variantId: variant.id, branchId, quantity };
        }).filter((value): value is NonNullable<typeof value> => value !== null);
      });
      if (quantities.length) await db.insert(branchInventory).values(quantities).onConflictDoNothing();
      await db.insert(loyaltyAccounts).values({ phone: "09121234567", points: 2480, walletBalance: 185000, tier: "کلاسیک" }).onConflictDoNothing();
      await db.insert(loyaltyTransactions).values([
        { phone: "09121234567", points: 620, transactionType: "کسب امتیاز", description: "امتیاز خرید کیف دستی آوین" },
        { phone: "09121234567", points: 450, transactionType: "تکمیل پروفایل", description: "هدیه‌ی تکمیل اطلاعات عضویت" },
        { phone: "09121234567", points: 1410, transactionType: "کسب امتیاز", description: "امتیاز خرید کفش پاشنه‌دار هانا" },
      ]).onConflictDoNothing();
    })().finally(() => { seedTask = undefined; });
  }
  await seedTask;
}

export async function getStoreProducts(): Promise<StoreProduct[]> {
  await ensureSeedData();
  const productRows = await db.select().from(products).orderBy(asc(products.id));
  const variantRows = await db.select({
    id: productVariants.id,
    productId: productVariants.productId,
    colorName: productVariants.colorName,
    colorHex: productVariants.colorHex,
    size: productVariants.size,
    branchId: branches.id,
    branchName: branches.name,
    city: branches.city,
    address: branches.address,
    phone: branches.phone,
    openingHours: branches.openingHours,
    isActive: branches.isActive,
    quantity: branchInventory.quantity,
  }).from(productVariants)
    .leftJoin(branchInventory, eq(branchInventory.variantId, productVariants.id))
    .leftJoin(branches, eq(branches.id, branchInventory.branchId))
    .orderBy(asc(productVariants.id), asc(branches.id));

  const output = new Map<number, StoreProduct>();
  for (const row of productRows) {
    output.set(row.id, {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.category,
      subcategory: row.subcategory,
      material: row.material,
      description: row.description,
      price: row.price,
      images: row.images ?? [],
      tags: row.tags ?? [],
      isNew: row.isNew,
      isFeatured: row.isFeatured,
      colors: [],
      sizes: [],
      variants: [],
    });
  }

  const variantsById = new Map<number, StoreVariant>();
  for (const row of variantRows) {
    const product = output.get(row.productId);
    if (!product) continue;
    let variant = variantsById.get(row.id);
    if (!variant) {
      variant = { id: row.id, colorName: row.colorName, colorHex: row.colorHex, size: row.size, stock: 0, branches: [] };
      variantsById.set(row.id, variant);
      product.variants.push(variant);
      if (!product.colors.some((color) => color.name === row.colorName)) product.colors.push({ name: row.colorName, hex: row.colorHex });
      if (!product.sizes.includes(row.size)) product.sizes.push(row.size);
    }
    if (row.branchId && row.branchName) {
      const branch: BranchAvailability = {
        id: row.branchId,
        name: row.branchName,
        city: row.city ?? "",
        address: row.address ?? "",
        phone: row.phone ?? "",
        openingHours: row.openingHours ?? "",
        isActive: row.isActive ?? false,
        quantity: row.quantity ?? 0,
      };
      variant.branches.push(branch);
      variant.stock += branch.quantity;
    }
  }
  return [...output.values()];
}

export async function getBranches() {
  await ensureSeedData();
  return db.select().from(branches).where(eq(branches.isActive, true)).orderBy(asc(branches.id));
}

export async function safeStoreProducts() {
  try {
    return await getStoreProducts();
  } catch (error) {
    console.error("Unable to load catalog from PostgreSQL", error);
    return FALLBACK_PRODUCTS;
  }
}
