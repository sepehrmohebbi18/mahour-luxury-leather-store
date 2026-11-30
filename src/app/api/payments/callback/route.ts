import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getPaymentAdapter, type PaymentMethod } from "@/lib/payment-providers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderCode = url.searchParams.get("orderCode") ?? "";
  const method = (url.searchParams.get("method") === "snappay" ? "snappay" : "card") as PaymentMethod;
  const authority = url.searchParams.get("Authority") || url.searchParams.get("authority") || url.searchParams.get("paymentToken") || "";
  const statusParam = url.searchParams.get("Status") || url.searchParams.get("status") || "OK";

  if (!orderCode) {
    return NextResponse.redirect(new URL("/?payment=invalid", url.origin));
  }

  try {
    const [order] = await db.select().from(orders).where(eq(orders.orderCode, orderCode)).limit(1);
    if (!order) {
      return NextResponse.redirect(new URL("/?payment=not_found", url.origin));
    }

    if (statusParam === "NOK" || statusParam === "cancelled") {
      return NextResponse.redirect(new URL(`/?payment=cancelled&orderCode=${encodeURIComponent(orderCode)}`, url.origin));
    }

    const adapter = getPaymentAdapter(method);
    const verification = await adapter.verifyPayment(authority, order.total);
    if (!verification.verified) {
      return NextResponse.redirect(new URL(`/?payment=failed&orderCode=${encodeURIComponent(orderCode)}`, url.origin));
    }

    await db.update(orders).set({ status: "در حال آماده‌سازی" }).where(eq(orders.id, order.id));
    return NextResponse.redirect(
      new URL(`/?payment=success&orderCode=${encodeURIComponent(orderCode)}&ref=${encodeURIComponent(verification.referenceId ?? "")}`, url.origin)
    );
  } catch (error) {
    console.error("Payment verification failed", error);
    return NextResponse.redirect(new URL(`/?payment=error&orderCode=${encodeURIComponent(orderCode)}`, url.origin));
  }
}
