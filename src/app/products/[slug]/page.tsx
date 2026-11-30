import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/product-detail";
import SubpageHeader from "@/components/subpage-header";
import { safeStoreProducts } from "@/lib/store-data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const products = await safeStoreProducts();
  const product = products.find((item) => item.slug === slug);
  return { title: product?.name ?? "محصول" };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const products = await safeStoreProducts();
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();
  return <><SubpageHeader /><ProductDetail product={product} /><footer className="subpage-footer"><LinkFooter /></footer></>;
}

function LinkFooter() {
  return <><span>© ۱۴۰۵ ماهور · چرم طبیعی، برای هر روزِ ماندگار.</span><a href="/">بازگشت به فروشگاه ←</a></>;
}
