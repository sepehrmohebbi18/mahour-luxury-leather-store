import { NextResponse } from "next/server";
import { getBranches } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ branches: await getBranches() });
  } catch (error) {
    console.error("Unable to load branches", error);
    return NextResponse.json({ error: "دریافت فهرست شعب انجام نشد" }, { status: 500 });
  }
}
