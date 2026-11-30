import { NextResponse } from "next/server";
import { safeStoreProducts } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const products = await safeStoreProducts();
  return NextResponse.json({ products });
}
