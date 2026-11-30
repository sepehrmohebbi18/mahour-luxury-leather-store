import { and, eq, gte, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { branchInventory, branches, productVariants, products, reservations } from "@/db/schema";
import { ensureSeedData } from "@/lib/store-data";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { slug?: string; colorName?: string; size?: string; branchId?: number; phone?: string };
    const phone = body.phone?.trim() ?? "";
    if (!body.slug || !body.colorName || !body.size || !Number.isInteger(body.branchId) || phone.replace(/[\s-]/g, "").length < 10) {
      return NextResponse.json({ error: "شماره‌ی تماس، رنگ، سایز و شعبه را بررسی کنید." }, { status: 400 });
    }
    await ensureSeedData();
    const result = await db.transaction(async (tx) => {
      const [variant] = await tx.select({ id: productVariants.id, name: products.name })
        .from(productVariants).innerJoin(products, eq(products.id, productVariants.productId))
        .where(and(eq(products.slug, body.slug!), eq(productVariants.colorName, body.colorName!), eq(productVariants.size, body.size!))).limit(1);
      if (!variant) throw new Error("این تنوع محصول پیدا نشد.");
      const [branch] = await tx.select({ id: branches.id }).from(branches).where(and(eq(branches.id, body.branchId!), eq(branches.isActive, true))).limit(1);
      if (!branch) throw new Error("این شعبه فعال نیست.");
      const [stock] = await tx.update(branchInventory)
        .set({ quantity: sql`${branchInventory.quantity} - 1`, updatedAt: new Date() })
        .where(and(eq(branchInventory.variantId, variant.id), eq(branchInventory.branchId, branch.id), gte(branchInventory.quantity, 1)))
        .returning({ id: branchInventory.id });
      if (!stock) throw new Error("متأسفیم، موجودی این انتخاب در شعبه تمام شده است.");
      const reservationCode = `R-${Date.now().toString().slice(-8)}`;
      await tx.insert(reservations).values({ reservationCode, phone, variantId: variant.id, branchId: branch.id });
      return { reservationCode, productName: variant.name };
    });
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ثبت رزرو انجام نشد.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
