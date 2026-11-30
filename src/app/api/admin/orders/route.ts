import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { branches, orders } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز؛ لطفاً وارد پنل مدیریت شوید." }, { status: 401 });
  }
  try {
    const records = await db.select({
      id: orders.id,
      orderCode: orders.orderCode,
      customerName: orders.customerName,
      phone: orders.phone,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      fulfillmentType: orders.fulfillmentType,
      branchName: branches.name,
      total: orders.total,
      createdAt: orders.createdAt,
    }).from(orders).leftJoin(branches, eq(branches.id, orders.branchId)).orderBy(desc(orders.createdAt)).limit(100);
    return NextResponse.json({ orders: records });
  } catch (error) {
    console.error("Admin orders load failed", error);
    return NextResponse.json({ error: "دریافت سفارش‌ها انجام نشد" }, { status: 500 });
  }
}
