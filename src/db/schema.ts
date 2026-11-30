import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const branches = pgTable("branches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  city: text("city").notNull(),
  address: text("address").notNull(),
  phone: text("phone").notNull(),
  openingHours: text("opening_hours").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  subcategory: text("subcategory").notNull(),
  material: text("material").notNull(),
  description: text("description").notNull(),
  price: integer("price").notNull(),
  images: jsonb("images").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  tags: text("tags").array().notNull().default(sql`ARRAY[]::text[]`),
  isNew: boolean("is_new").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("products_category_idx").on(table.category)]);

export const productVariants = pgTable("product_variants", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  colorName: text("color_name").notNull(),
  colorHex: text("color_hex").notNull(),
  size: text("size").notNull(),
  sku: text("sku").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("product_variants_option_idx").on(table.productId, table.colorName, table.size),
  index("product_variants_product_idx").on(table.productId),
]);

export const branchInventory = pgTable("branch_inventory", {
  id: serial("id").primaryKey(),
  variantId: integer("variant_id").notNull().references(() => productVariants.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").notNull().references(() => branches.id, { onDelete: "cascade" }),
  quantity: integer("quantity").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("branch_inventory_variant_branch_idx").on(table.variantId, table.branchId),
  index("branch_inventory_branch_idx").on(table.branchId),
]);

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderCode: text("order_code").notNull().unique(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  deliveryAddress: text("delivery_address"),
  status: text("status").notNull().default("در انتظار پرداخت"),
  paymentMethod: text("payment_method").notNull(),
  fulfillmentType: text("fulfillment_type").notNull(),
  branchId: integer("branch_id").references(() => branches.id, { onDelete: "set null" }),
  subtotal: integer("subtotal").notNull(),
  discount: integer("discount").notNull().default(0),
  walletUsed: integer("wallet_used").notNull().default(0),
  total: integer("total").notNull(),
  couponCode: text("coupon_code"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("orders_created_at_idx").on(table.createdAt)]);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  variantId: integer("variant_id").notNull().references(() => productVariants.id),
  productName: text("product_name").notNull(),
  colorName: text("color_name").notNull(),
  size: text("size").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: integer("unit_price").notNull(),
});

export const reservations = pgTable("reservations", {
  id: serial("id").primaryKey(),
  reservationCode: text("reservation_code").notNull().unique(),
  phone: text("phone").notNull(),
  variantId: integer("variant_id").notNull().references(() => productVariants.id),
  branchId: integer("branch_id").notNull().references(() => branches.id),
  status: text("status").notNull().default("در انتظار تأیید شعبه"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const loyaltyAccounts = pgTable("loyalty_accounts", {
  phone: text("phone").primaryKey(),
  points: integer("points").notNull().default(0),
  walletBalance: integer("wallet_balance").notNull().default(0),
  tier: text("tier").notNull().default("کلاسیک"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const loyaltyTransactions = pgTable("loyalty_transactions", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull().references(() => loyaltyAccounts.phone, { onDelete: "cascade" }),
  points: integer("points").notNull(),
  transactionType: text("transaction_type").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("loyalty_transactions_phone_idx").on(table.phone)]);

export const loyaltyCoupons = pgTable("loyalty_coupons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  phone: text("phone").notNull().references(() => loyaltyAccounts.phone, { onDelete: "cascade" }),
  discountAmount: integer("discount_amount").notNull(),
  isUsed: boolean("is_used").notNull().default(false),
  usedOrderCode: text("used_order_code"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("loyalty_coupons_phone_idx").on(table.phone)]);
