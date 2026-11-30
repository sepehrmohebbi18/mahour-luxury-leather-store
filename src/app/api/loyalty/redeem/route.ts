import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { loyaltyAccounts, loyaltyCoupons, loyaltyTransactions } from "@/db/schema";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { phone?: string; points?: number; destination?: string };
    const phone = body.phone?.trim() ?? "";
    const points = body.points;
    const destination = body.destination;
    if (phone.replace(/[\s-]/g, "").length < 10 || !Number.isInteger(points) || (points ?? 0) < 1000 || (points ?? 0) % 1000 !== 0 || (destination !== "coupon" && destination !== "wallet")) {
      return NextResponse.json({ error: "برای تبدیل، حداقل ۱۰۰۰ امتیاز انتخاب کنید." }, { status: 400 });
    }
    const result = await db.transaction(async (tx) => {
      const [account] = await tx.select().from(loyaltyAccounts).where(eq(loyaltyAccounts.phone, phone)).limit(1).for("update");
      if (!account || account.points < points!) throw new Error("امتیاز کافی برای این تبدیل ندارید.");
      const credit = (points! / 1000) * 100000;
      const code = destination === "coupon" ? `MAHOUR${Math.random().toString(36).slice(2, 7).toUpperCase()}` : null;
      await tx.update(loyaltyAccounts).set({
        points: sql`${loyaltyAccounts.points} - ${points}`,
        walletBalance: destination === "wallet" ? sql`${loyaltyAccounts.walletBalance} + ${credit}` : account.walletBalance,
        updatedAt: new Date(),
      }).where(eq(loyaltyAccounts.phone, phone));
      await tx.insert(loyaltyTransactions).values({ phone, points: -points!, transactionType: destination === "wallet" ? "تبدیل به کیف پول" : "تبدیل به کد تخفیف", description: destination === "wallet" ? `تبدیل ${points!.toLocaleString("fa-IR")} امتیاز به ${credit.toLocaleString("fa-IR")} تومان اعتبار` : `کد تخفیف باشگاه: ${code}` });
      if (code) {
        await tx.insert(loyaltyCoupons).values({ code, phone, discountAmount: credit });
      }
      return { code, credit };
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "تبدیل امتیاز انجام نشد.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
