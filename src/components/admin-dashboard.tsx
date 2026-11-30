"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { StoreProduct } from "@/lib/catalog";

const money = (amount: number) => `${Math.max(0, amount).toLocaleString("fa-IR")} تومان`;
type Branch = { id: number; name: string; city: string };
type AdminOrder = { id: number; orderCode: string; customerName: string; phone: string; status: string; paymentMethod: string; fulfillmentType: string; branchName: string | null; total: number; createdAt: string };
type Tab = "inventory" | "orders";
const statuses = ["در انتظار پرداخت", "در انتظار پرداخت اسنپ‌پی", "در حال آماده‌سازی", "ارسال‌شده", "تحویل‌شده", "لغوشده"];

export default function AdminDashboard() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [tab, setTab] = useState<Tab>("inventory");
  const [productSlug, setProductSlug] = useState("");
  const [branchId, setBranchId] = useState("");
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  async function loadInventory() {
    const response = await fetch("/api/admin/inventory");
    if (response.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await response.json() as { products?: StoreProduct[]; branches?: Branch[]; error?: string };
    if (!response.ok) throw new Error(data.error || "دریافت موجودی انجام نشد.");
    setAuthenticated(true);
    setProducts(data.products ?? []);
    setBranches(data.branches ?? []);
    setProductSlug((current) => current || data.products?.[0]?.slug || "");
    setBranchId((current) => current || String(data.branches?.[0]?.id ?? ""));
  }

  async function loadOrders() {
    const response = await fetch("/api/admin/orders");
    if (response.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await response.json() as { orders?: AdminOrder[]; error?: string };
    if (!response.ok) throw new Error(data.error || "دریافت سفارش‌ها انجام نشد.");
    setOrders(data.orders ?? []);
  }

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setAuthLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "ورود ناموفق بود.");
      setPasscode("");
      setLoading(true);
      await Promise.all([loadInventory(), loadOrders()]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "خطا در ورود به پنل");
    } finally {
      setAuthLoading(false);
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setOrders([]);
    setProducts([]);
  }

  useEffect(() => {
    Promise.all([loadInventory(), loadOrders()]).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "خطا در بارگذاری اطلاعات")).finally(() => setLoading(false));
  }, []);

  const selectedProduct = products.find((product) => product.slug === productSlug);
  const activeBranch = branches.find((branch) => String(branch.id) === branchId);
  const inventoryRows = useMemo(() => (selectedProduct?.variants ?? []).map((variant) => ({
    variant,
    branch: variant.branches.find((store) => String(store.id) === branchId),
  })), [selectedProduct, branchId]);
  const totalStock = products.reduce((sum, product) => sum + product.variants.reduce((productSum, variant) => productSum + variant.stock, 0), 0);
  const pendingOrders = orders.filter((order) => order.status.includes("انتظار")).length;

  async function saveQuantity(variantId: number | undefined, original: number, quantityText: string) {
    if (!variantId) return;
    const quantity = Number(quantityText);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 999) { setMessage("موجودی باید عددی بین صفر و ۹۹۹ باشد."); return; }
    setSaving(variantId);
    setMessage("");
    try {
      const response = await fetch("/api/admin/inventory", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ variantId, branchId: Number(branchId), quantity }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "ثبت موجودی انجام نشد.");
      setMessage(`موجودی از ${original.toLocaleString("fa-IR")} به ${quantity.toLocaleString("fa-IR")} به‌روزرسانی شد.`);
      await loadInventory();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "خطا در ذخیره موجودی");
    } finally {
      setSaving(null);
    }
  }

  async function updateOrder(id: number, status: string) {
    try {
      const response = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تغییر وضعیت انجام نشد.");
      setOrders((current) => current.map((order) => order.id === id ? { ...order, status } : order));
      setMessage("وضعیت سفارش به‌روزرسانی شد.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "خطا در تغییر وضعیت");
    }
  }

  if (!loading && !authenticated) {
    return (
      <main className="admin-page">
        <div className="admin-heading">
          <div>
            <p className="eyebrow">MAHOUR · STORE OPERATIONS</p>
            <h1>ورود به مرکز مدیریت</h1>
            <p>برای مدیریت موجودی شعب و سفارش‌ها رمز عبور مدیریت را وارد کنید.</p>
          </div>
          <Link href="/">بازگشت به فروشگاه <span>←</span></Link>
        </div>
        <form onSubmit={(event) => void handleLogin(event)} style={{ maxWidth: 420, margin: "40px auto", border: "1px solid var(--line)", padding: "28px 24px", background: "#fff" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12, marginBottom: 16 }}>
            رمز عبور مدیریت
            <input
              type="password"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              placeholder="رمز پیش‌فرض: mahour-admin"
              style={{ height: 42, padding: "0 12px", border: "1px solid #deddd8", outline: "none", direction: "ltr" }}
              required
            />
          </label>
          {message && <div className="admin-message" style={{ marginBottom: 14 }}>{message}</div>}
          <button type="submit" className="button button-dark button-full" disabled={authLoading}>
            {authLoading ? "در حال بررسی…" : "ورود به پنل مدیریت"}
          </button>
        </form>
      </main>
    );
  }

  return <main className="admin-page"><div className="admin-heading"><div><p className="eyebrow">MAHOUR · STORE OPERATIONS</p><h1>مرکز مدیریت</h1><p>موجودی شعب، سفارش‌ها و عملیات روزانه‌ی فروشگاه.</p></div><div style={{ display: "flex", gap: 16, alignItems: "center" }}><button type="button" onClick={() => void handleLogout()} style={{ border: 0, background: "transparent", cursor: "pointer", fontSize: 10, color: "#77756e", borderBottom: "1px solid #d5d4ce", paddingBottom: 4 }}>خروج</button><Link href="/">مشاهده‌ی فروشگاه <span>←</span></Link></div></div>
    <div className="admin-stats"><article><span>محصول فعال</span><strong>{products.length.toLocaleString("fa-IR")}</strong><small>در کاتالوگ ماهور</small></article><article><span>موجودی ثبت‌شده</span><strong>{totalStock.toLocaleString("fa-IR")}</strong><small>مجموع همه‌ی شعب و تنوع‌ها</small></article><article><span>شعب فعال</span><strong>{branches.length.toLocaleString("fa-IR")}</strong><small>محمودآباد · تهران · اصفهان</small></article><article><span>در انتظار رسیدگی</span><strong>{pendingOrders.toLocaleString("fa-IR")}</strong><small>از {orders.length.toLocaleString("fa-IR")} سفارش</small></article></div>
    <div className="admin-panel"><div className="admin-tabs"><button className={tab === "inventory" ? "active" : ""} onClick={() => setTab("inventory")}>مدیریت موجودی</button><button className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>سفارش‌ها <span>{orders.length.toLocaleString("fa-IR")}</span></button><button className="admin-refresh" onClick={() => { setLoading(true); Promise.all([loadInventory(), loadOrders()]).finally(() => setLoading(false)); }}>↻ به‌روزرسانی</button></div>
      {message && <div className="admin-message">{message}</div>}
      {loading ? <div className="admin-loading">در حال دریافت اطلاعات از پایگاه داده…</div> : tab === "inventory" ? <section className="admin-inventory"><div className="admin-filter-row"><label>محصول<select value={productSlug} onChange={(event) => setProductSlug(event.target.value)}>{products.map((product) => <option value={product.slug} key={product.slug}>{product.name}</option>)}</select></label><label>شعبه<select value={branchId} onChange={(event) => setBranchId(event.target.value)}>{branches.map((branch) => <option value={branch.id} key={branch.id}>{branch.name} · {branch.city}</option>)}</select></label><span>{activeBranch?.name} · {inventoryRows.length.toLocaleString("fa-IR")} تنوع</span></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>رنگ</th><th>سایز</th><th>موجودی فعلی</th><th>تنظیم موجودی</th><th>عملیات</th></tr></thead><tbody>{inventoryRows.map(({ variant, branch }, index) => {
        const variantId = variant.id;
        const quantity = branch?.quantity ?? 0;
        const value = variantId ? drafts[variantId] ?? String(quantity) : String(quantity);
        return <tr key={`${variantId ?? index}-${variant.colorName}-${variant.size}`}><td><span className="admin-color-cell"><i style={{ backgroundColor: variant.colorHex }} />{variant.colorName}</span></td><td>{variant.size}</td><td><span className={quantity > 0 ? "admin-quantity-positive" : "admin-quantity-zero"}>{quantity.toLocaleString("fa-IR")}</span></td><td><input aria-label={`موجودی ${variant.colorName} ${variant.size}`} type="number" min="0" max="999" value={value} onChange={(event) => { if (variantId) setDrafts((current) => ({ ...current, [variantId]: event.target.value })); }} /></td><td><button className="admin-save-button" onClick={() => void saveQuantity(variantId, quantity, value)} disabled={!variantId || saving === variantId}>{saving === variantId ? "در حال ذخیره…" : "ذخیره"}</button></td></tr>;
      })}</tbody></table>{inventoryRows.length === 0 && <p className="admin-empty">تنوعی برای این محصول ثبت نشده است.</p>}</div><p className="admin-footnote">تغییرات موجودی بلافاصله در صفحه‌ی محصول، فیلتر شعب و فرآیند ثبت سفارش اعمال می‌شوند.</p></section> : <section className="admin-orders"><div className="admin-orders-heading"><div><h2>مدیریت سفارش‌ها</h2><p>به‌روزرسانی وضعیت، بلافاصله در تاریخچه‌ی سفارش مشتری ذخیره می‌شود.</p></div><span>{orders.length.toLocaleString("fa-IR")} سفارش</span></div>{orders.length === 0 ? <div className="admin-empty">هنوز سفارشی ثبت نشده است.</div> : <div className="admin-table-wrap"><table className="admin-table orders-table"><thead><tr><th>کد سفارش</th><th>مشتری</th><th>دریافت</th><th>پرداخت</th><th>مبلغ</th><th>وضعیت سفارش</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td className="order-code-cell">{order.orderCode}<small>{new Date(order.createdAt).toLocaleDateString("fa-IR")}</small></td><td>{order.customerName}<small>{order.phone}</small></td><td>{order.fulfillmentType === "pickup" ? order.branchName || "تحویل حضوری" : "ارسال سراسری"}</td><td>{order.paymentMethod === "snappay" ? "اسنپ‌پی" : "آنلاین"}</td><td>{money(order.total)}</td><td><select className="status-select" value={order.status} onChange={(event) => void updateOrder(order.id, event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div>}</section>}</div>
    <div className="admin-security-note"><span>ⓘ</span><p>مسیرهای مدیریت با نشست امن کوکی محافظت شده‌اند. برای محیط واقعی، متغیر محیطی <code>ADMIN_PASSCODE</code> و <code>ADMIN_SESSION_SECRET</code> را تنظیم کنید.</p></div><footer className="admin-footer"><span>MAHOUR · ADMIN</span><span>سامانه‌ی فروش و موجودی ماهور</span></footer>
  </main>;
}
