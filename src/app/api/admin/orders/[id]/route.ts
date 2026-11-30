import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/admin-auth";

const allowedStatuses = ["در انتظار پرداخت", "در انتظار پرداخت اسنپ‌پی", "در حال آماده‌سازی", "ارسال‌شده", "تحویل‌شده", "لغوشده"];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز؛ لطفاً وارد پنل مدیریت شوید." }, { status: 401 });
  }
  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    const body = await request.json() as { status?: string };
    if (!Number.isInteger(id) || !body.status || !allowedStatuses.includes(body.status)) return NextResponse.json({ error: "وضعیت سفارش معتبر نیست." }, { status: 400 });
    const [updated] = await db.update(orders).set({ status: body.status }).where(eq(orders.id, id)).returning({ id: orders.id });
    if (!updated) return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Order status update failed", error);
    return NextResponse.json({ error: "به‌روزرسانی سفارش انجام نشد" }, { status: 500 });
  }
}
