import { and, desc, eq, gte, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { branchInventory, branches, loyaltyAccounts, loyaltyCoupons, loyaltyTransactions, orderItems, orders, productVariants, products } from "@/db/schema";
import { ensureSeedData } from "@/lib/store-data";

type CheckoutItem = { slug: string; colorName: string; size: string; quantity: number };
type CheckoutBody = {
  customerName?: string;
  phone?: string;
  deliveryAddress?: string;
  fulfillmentType?: string;
  branchId?: number | null;
  paymentMethod?: string;
  couponCode?: string;
  walletUsed?: number;
  items?: CheckoutItem[];
};

class CheckoutError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as CheckoutBody;
    const customerName = body.customerName?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const items = body.items ?? [];
    const fulfillmentType = body.fulfillmentType;
    const paymentMethod = body.paymentMethod;
    if (customerName.length < 2 || phone.replace(/[\s-]/g, "").length < 10) throw new CheckoutError("نام و شماره‌ی موبایل معتبر وارد کنید.");
    if (!Array.isArray(items) || items.length < 1 || items.length > 30) throw new CheckoutError("سبد خرید خالی است.");
    if (items.some((item) => !item.slug || !item.colorName || !item.size || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)) throw new CheckoutError("مشخصات یکی از کالاهای سبد معتبر نیست.");
    if (fulfillmentType !== "delivery" && fulfillmentType !== "pickup") throw new CheckoutError("روش دریافت سفارش را انتخاب کنید.");
    if (paymentMethod !== "card" && paymentMethod !== "snappay") throw new CheckoutError("روش پرداخت انتخاب‌شده پشتیبانی نمی‌شود.");
    if (fulfillmentType === "delivery" && (body.deliveryAddress?.trim().length ?? 0) < 8) throw new CheckoutError("نشانی کامل برای ارسال وارد کنید.");
    if (fulfillmentType === "pickup" && !Number.isInteger(body.branchId)) throw new CheckoutError("شعبه‌ی دریافت را انتخاب کنید.");

    await ensureSeedData();
    const couponCode = body.couponCode?.trim().toUpperCase() || "";
    const walletRequested = Number.isInteger(body.walletUsed) ? Math.max(0, body.walletUsed ?? 0) : 0;

    const result = await db.transaction(async (tx) => {
      let subtotal = 0;
      const normalizedItems: Array<{ variantId: number; productName: string; colorName: string; size: string; quantity: number; price: number }> = [];
      for (const item of items) {
        const [match] = await tx.select({
          variantId: productVariants.id,
          productName: products.name,
          price: products.price,
        }).from(productVariants)
          .innerJoin(products, eq(products.id, productVariants.productId))
          .where(and(eq(products.slug, item.slug), eq(productVariants.colorName, item.colorName), eq(productVariants.size, item.size)))
          .limit(1);
        if (!match) throw new CheckoutError(`تنوع انتخاب‌شده از «${item.slug}» پیدا نشد.`);
        subtotal += match.price * item.quantity;
        normalizedItems.push({ ...match, colorName: item.colorName, size: item.size, quantity: item.quantity, price: match.price });
      }

      let discount = 0;
      let matchedCouponId: number | null = null;
      if (couponCode === "MAHOUR10") {
        discount = Math.round(subtotal * 0.1);
      } else if (couponCode) {
        const [clubCoupon] = await tx.select().from(loyaltyCoupons)
          .where(and(eq(loyaltyCoupons.code, couponCode), eq(loyaltyCoupons.isUsed, false)))
          .limit(1)
          .for("update");
        if (!clubCoupon) throw new CheckoutError("کد تخفیف واردشده معتبر نیست یا قبلاً استفاده شده است.");
        discount = Math.min(subtotal, clubCoupon.discountAmount);
        matchedCouponId = clubCoupon.id;
      }
      const walletAccount = walletRequested > 0
        ? (await tx.select().from(loyaltyAccounts).where(eq(loyaltyAccounts.phone, phone)).limit(1).for("update"))[0]
        : undefined;
      if (walletRequested > 0 && (!walletAccount || walletAccount.walletBalance < walletRequested)) throw new CheckoutError("اعتبار کیف پول برای این شماره کافی نیست.");
      const shipping = fulfillmentType === "delivery" && subtotal < 10000000 ? 125000 : 0;
      const total = Math.max(0, subtotal - discount - walletRequested + shipping);
      const code = `MH-${Date.now().toString().slice(-8)}-${Math.floor(10 + Math.random() * 90)}`;
      let branchId: number | null = fulfillmentType === "pickup" ? Number(body.branchId) : null;

      if (branchId) {
        const [branch] = await tx.select({ id: branches.id }).from(branches).where(and(eq(branches.id, branchId), eq(branches.isActive, true))).limit(1);
        if (!branch) throw new CheckoutError("شعبه‌ی انتخاب‌شده فعال نیست.");
      }

      for (const item of normalizedItems) {
        const stockRows = await tx.select({ id: branchInventory.id, branchId: branchInventory.branchId, quantity: branchInventory.quantity })
          .from(branchInventory)
          .where(eq(branchInventory.variantId, item.variantId))
          .orderBy(desc(branchInventory.quantity))
          .for("update");
        const candidates = branchId ? stockRows.filter((stock) => stock.branchId === branchId) : stockRows;
        let remaining = item.quantity;
        for (const stock of candidates) {
          if (remaining <= 0) break;
          const take = Math.min(stock.quantity, remaining);
          if (take <= 0) continue;
          const [updated] = await tx.update(branchInventory)
            .set({ quantity: sql`${branchInventory.quantity} - ${take}`, updatedAt: new Date() })
            .where(and(eq(branchInventory.id, stock.id), gte(branchInventory.quantity, take)))
            .returning({ id: branchInventory.id });
          if (updated) remaining -= take;
        }
        if (remaining > 0) throw new CheckoutError(`موجودی «${item.productName}» برای رنگ ${item.colorName} و سایز ${item.size} کافی نیست.`, 409);
      }

      const [created] = await tx.insert(orders).values({
        orderCode: code,
        customerName,
        phone,
        deliveryAddress: fulfillmentType === "delivery" ? body.deliveryAddress?.trim() : null,
        status: paymentMethod === "snappay" ? "در انتظار پرداخت اسنپ‌پی" : "در انتظار پرداخت",
        paymentMethod,
        fulfillmentType,
        branchId,
        subtotal,
        discount,
        walletUsed: walletRequested,
        total,
        couponCode: couponCode || null,
      }).returning({ id: orders.id });

      await tx.insert(orderItems).values(normalizedItems.map((item) => ({
        orderId: created.id,
        variantId: item.variantId,
        productName: item.productName,
        colorName: item.colorName,
        size: item.size,
        quantity: item.quantity,
        unitPrice: item.price,
      })));

      if (matchedCouponId) {
        await tx.update(loyaltyCoupons).set({ isUsed: true, usedOrderCode: code }).where(eq(loyaltyCoupons.id, matchedCouponId));
      }
      if (walletRequested > 0) {
        await tx.update(loyaltyAccounts).set({ walletBalance: sql`${loyaltyAccounts.walletBalance} - ${walletRequested}`, updatedAt: new Date() }).where(eq(loyaltyAccounts.phone, phone));
      }
      const earnedPoints = Math.max(1, Math.floor(total / 100000));
      const nextPoints = (walletAccount?.points ?? 0) + earnedPoints;
      const tier = nextPoints >= 25000 ? "طلایی" : nextPoints >= 8000 ? "نقره‌ای" : "کلاسیک";
      await tx.insert(loyaltyAccounts).values({ phone, points: earnedPoints, tier })
        .onConflictDoUpdate({ target: loyaltyAccounts.phone, set: { points: sql`${loyaltyAccounts.points} + ${earnedPoints}`, tier, updatedAt: new Date() } });
      await tx.insert(loyaltyTransactions).values({ phone, points: earnedPoints, transactionType: "کسب امتیاز", description: `امتیاز خرید سفارش ${code}` });
      if (walletRequested > 0) await tx.insert(loyaltyTransactions).values({ phone, points: -Math.ceil(walletRequested / 100), transactionType: "خرج امتیاز", description: `استفاده از اعتبار در سفارش ${code}` });

      return { orderCode: code, total, earnedPoints };
    });
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Order creation failed", error);
    return NextResponse.json({ error: "ثبت سفارش در حال حاضر ممکن نیست؛ لطفاً دوباره تلاش کنید." }, { status: 500 });
  }
}
