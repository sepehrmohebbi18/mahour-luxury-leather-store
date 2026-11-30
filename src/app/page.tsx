import Storefront from "@/components/storefront";
import { safeStoreProducts } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await safeStoreProducts();
  return <Storefront products={products} />;
}
