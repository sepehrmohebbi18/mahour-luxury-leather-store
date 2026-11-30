import { asc, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, loyaltyAccounts, loyaltyTransactions } from "@/db/schema";
import { ensureSeedData } from "@/lib/store-data";

export const dynamic = "force-dynamic";

function validPhone(value: string) { return value.replace(/[\s-]/g, "").length >= 10 && value.replace(/[\s-]/g, "").length <= 15; }

export async function GET(request: Request) {
  const phone = new URL(request.url).searchParams.get("phone")?.trim() ?? "";
  if (!validPhone(phone)) return NextResponse.json({ error: "شماره‌ی موبایل را بررسی کنید." }, { status: 400 });
  try {
    await ensureSeedData();
    let [account] = await db.select().from(loyaltyAccounts).where(eq(loyaltyAccounts.phone, phone)).limit(1);
    if (!account) {
      [account] = await db.insert(loyaltyAccounts).values({ phone }).onConflictDoNothing().returning();
      if (!account) [account] = await db.select().from(loyaltyAccounts).where(eq(loyaltyAccounts.phone, phone)).limit(1);
    }
    if (!account) throw new Error("حساب کاربری پیدا نشد.");
    const transactions = await db.select().from(loyaltyTransactions).where(eq(loyaltyTransactions.phone, phone)).orderBy(desc(loyaltyTransactions.createdAt), asc(loyaltyTransactions.id)).limit(30);
    const customerOrders = await db.select({ orderCode: orders.orderCode, status: orders.status, total: orders.total, createdAt: orders.createdAt }).from(orders).where(eq(orders.phone, phone)).orderBy(desc(orders.createdAt)).limit(20);
    return NextResponse.json({ account, transactions, orders: customerOrders });
  } catch (error) {
    console.error("Loyalty profile load failed", error);
    return NextResponse.json({ error: "بارگذاری باشگاه مشتریان انجام نشد." }, { status: 500 });
  }
}
