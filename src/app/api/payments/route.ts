import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getPaymentAdapter, getPaymentProviderStatus, type PaymentMethod } from "@/lib/payment-providers";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ providers: getPaymentProviderStatus() });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { orderCode?: string; method?: PaymentMethod };
    if (!body.orderCode || (body.method !== "card" && body.method !== "snappay")) {
      return NextResponse.json({ error: "کد سفارش یا روش پرداخت معتبر نیست." }, { status: 400 });
    }
    const [order] = await db.select().from(orders).where(eq(orders.orderCode, body.orderCode)).limit(1);
    if (!order) return NextResponse.json({ error: "سفارش موردنظر پیدا نشد." }, { status: 404 });

    const status = getPaymentProviderStatus()[body.method];
    const adapter = getPaymentAdapter(body.method);
    const origin = new URL(request.url).origin;
    const session = await adapter.createSession({
      orderCode: order.orderCode,
      amount: order.total,
      callbackUrl: `${origin}/api/payments/callback`,
      phone: order.phone,
    });

    return NextResponse.json({
      ready: true,
      provider: status.provider,
      ...session,
    });
  } catch (error) {
    console.error("Payment session creation failed", error);
    return NextResponse.json({ error: "ساخت درخواست پرداخت انجام نشد." }, { status: 500 });
  }
}
