import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { branchInventory } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { ensureSeedData, getBranches, getStoreProducts } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز؛ لطفاً وارد پنل مدیریت شوید." }, { status: 401 });
  }
  try {
    const [products, branches] = await Promise.all([getStoreProducts(), getBranches()]);
    return NextResponse.json({ products, branches });
  } catch (error) {
    console.error("Admin inventory load failed", error);
    return NextResponse.json({ error: "بارگذاری موجودی انجام نشد" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز؛ لطفاً وارد پنل مدیریت شوید." }, { status: 401 });
  }
  try {
    const body = await request.json() as { variantId?: number; branchId?: number; quantity?: number };
    if (!Number.isInteger(body.variantId) || !Number.isInteger(body.branchId) || !Number.isInteger(body.quantity) || (body.quantity ?? -1) < 0 || (body.quantity ?? 1001) > 999) {
      return NextResponse.json({ error: "شناسه‌ها یا مقدار موجودی معتبر نیستند." }, { status: 400 });
    }
    await ensureSeedData();
    await db.insert(branchInventory).values({ variantId: body.variantId!, branchId: body.branchId!, quantity: body.quantity! })
      .onConflictDoUpdate({ target: [branchInventory.variantId, branchInventory.branchId], set: { quantity: body.quantity!, updatedAt: new Date() } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Inventory update failed", error);
    return NextResponse.json({ error: "به‌روزرسانی موجودی انجام نشد" }, { status: 500 });
  }
}
