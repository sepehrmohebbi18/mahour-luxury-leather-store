"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { StoreProduct } from "@/lib/catalog";
import { readCart, readFavorites, writeCart, writeFavorites, type CartItem } from "@/lib/client-store";

const money = (amount: number) => `${Math.round(amount).toLocaleString("fa-IR")} تومان`;
const faSize = (value: number) => value.toLocaleString("fa-IR");

export default function ProductDetail({ product }: { product: StoreProduct }) {
  const [color, setColor] = useState(product.colors[0]?.name ?? "");
  const [size, setSize] = useState(product.sizes[0] ?? "");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const [activeImage, setActiveImage] = useState(product.images[0]);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [careOpen, setCareOpen] = useState(false);
  const [reservationPhone, setReservationPhone] = useState("");
  const [reservingBranch, setReservingBranch] = useState<number | null>(null);

  useEffect(() => { setFavorites(readFavorites()); }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setZoomOpen(false); setStockOpen(false); setSizeGuideOpen(false); } };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const variant = product.variants.find((item) => item.colorName === color && item.size === size);
  const branchInventory = variant?.branches ?? [];
  const totalStock = branchInventory.reduce((sum, branch) => sum + branch.quantity, 0);
  const points = Math.floor(product.price / 100000);

  function toggleFavorite() {
    const current = readFavorites();
    const next = current.includes(product.slug) ? current.filter((slug) => slug !== product.slug) : [...current, product.slug];
    writeFavorites(next);
    setFavorites(next);
    setToast(next.includes(product.slug) ? "به علاقه‌مندی‌های شما اضافه شد" : "از علاقه‌مندی‌ها حذف شد");
  }

  function addToBag() {
    if (!variant || variant.stock < 1) { setToast("این رنگ و سایز در حال حاضر موجود نیست"); return; }
    const cart = readCart();
    const existing = cart.find((item) => item.product.slug === product.slug && item.colorName === color && item.size === size);
    if (existing && existing.quantity >= variant.stock) { setToast("بیشتر از موجودی شعب قابل افزودن نیست"); return; }
    const updated: CartItem[] = existing
      ? cart.map((item) => item === existing ? { ...item, quantity: item.quantity + 1 } : item)
      : [...cart, { product, colorName: color, size, quantity: 1 }];
    writeCart(updated);
    setToast("محصول به سبد خرید اضافه شد. برای ادامه‌ی خرید، سبد بالای صفحه را باز کنید.");
  }

  async function reserve(branchId: number) {
    if (reservationPhone.replace(/[\s-]/g, "").length < 10) { setToast("برای رزرو، شماره‌ی موبایل معتبر وارد کنید."); return; }
    setReservingBranch(branchId);
    try {
      const response = await fetch("/api/reservations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: product.slug, colorName: color, size, branchId, phone: reservationPhone }),
      });
      const result = await response.json() as { reservationCode?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "رزرو انجام نشد.");
      setToast(`درخواست رزرو ثبت شد؛ کد پیگیری ${result.reservationCode}`);
      setStockOpen(false);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "ثبت رزرو انجام نشد.");
    } finally {
      setReservingBranch(null);
    }
  }

  return <>
    <main className="pdp-page">
      <div className="pdp-breadcrumb"><Link href="/">خانه</Link><span>/</span><Link href="/">{product.category}</Link><span>/</span><span>{product.name}</span></div>
      <div className="pdp-layout">
        <section className="pdp-gallery" aria-label="گالری تصاویر محصول">
          <button className="pdp-gallery-large" onClick={() => setZoomOpen(true)} aria-label="بزرگ‌نمایی تصویر">
            <img src={activeImage} alt={`${product.name} از چرم طبیعی`} />
            <span>برای بزرگ‌نمایی انتخاب کنید <i>↗</i></span>
          </button>
          <button className="pdp-gallery-secondary" onClick={() => { setActiveImage(product.images[1] ?? product.images[0]); setZoomOpen(true); }} aria-label="مشاهده‌ی تصویر دوم">
            <img src={product.images[1] ?? product.images[0]} alt={`${product.name} نمای دوم`} />
            <span>نمای نزدیک · بافت چرم</span>
          </button>
          <div className="pdp-editorial-tile"><span className="pdp-editorial-index">MAHOUR / 0{product.id}</span><div><i /><h2>فرمِ آرام،<br />برای هر روزِ ماندگار.</h2><span>{product.material}</span></div><small>طراحی‌شده و ساخته‌شده در ایران</small></div>
          <button className="pdp-gallery-wide" onClick={() => { setActiveImage(product.images[0]); setZoomOpen(true); }} aria-label="مشاهده‌ی جزئیات محصول"><img src={product.images[0]} alt={`${product.name} جزئیات`} /><span>MAHOUR · MADE TO BE KEPT</span></button>
        </section>

        <aside className="pdp-info">
          <div className="pdp-sticky-content">
            <div className="pdp-product-label"><span>{product.material}</span><span className="pdp-rating">★ <b>۴.۹</b> <small>(۲۸ نظر)</small></span></div>
            <h1>{product.name}</h1>
            <p className="pdp-short-desc">{product.description}</p>
            <div className="pdp-price-row"><strong>{money(product.price)}</strong><span className="pdp-price-label">قیمت نهایی، با احتساب مالیات</span></div>
            <div className="pdp-installment"><span className="snappay-word">snapp!</span><span>۴ قسط ماهانه، بدون سود</span><strong>هر قسط {money(Math.ceil(product.price / 4))}</strong></div>
            <div className="pdp-club-points"><span className="club-star">✳</span><span>با این خرید <b>{faSize(points)} امتیاز</b> به باشگاه ماهور اضافه می‌شود.</span><Link href="/club">جزئیات باشگاه</Link></div>

            <div className="pdp-option-block"><div className="pdp-option-title"><strong>رنگ</strong><span>{color}</span></div><div className="pdp-color-list">{product.colors.map((option) => <button key={option.name} className={`pdp-color-button ${color === option.name ? "active" : ""}`} onClick={() => setColor(option.name)} title={option.name} aria-label={`رنگ ${option.name}`}><i style={{ backgroundColor: option.hex }} /></button>)}</div></div>
            <div className="pdp-option-block pdp-size-block"><div className="pdp-option-title"><strong>سایز</strong>{product.category === "کفش" && <button onClick={() => setSizeGuideOpen(true)}>راهنمای سایز <span>↗</span></button>}</div><div className="pdp-size-list">{product.sizes.map((option) => {
              const stock = product.variants.find((item) => item.colorName === color && item.size === option)?.stock ?? 0;
              return <button key={option} className={`${size === option ? "active" : ""} ${stock < 1 ? "out-of-stock" : ""}`} onClick={() => setSize(option)}>{option}{stock < 1 && <i />}</button>;
            })}</div></div>
            <div className="pdp-availability"><span className={totalStock > 0 ? "available-dot" : "available-dot sold-out"} />{totalStock > 0 ? `موجود · ${faSize(totalStock)} عدد در مجموع شعب` : "ناموجود برای این انتخاب"}<button onClick={() => setStockOpen(true)}>بررسی موجودی شعب <span>↗</span></button></div>
            <button className="pdp-add-button" onClick={addToBag} disabled={totalStock < 1}>افزودن به سبد خرید <span>{money(product.price)}</span></button>
            <button className="pdp-favorite-button" onClick={toggleFavorite}><span>{favorites.includes(product.slug) ? "♥" : "♡"}</span>{favorites.includes(product.slug) ? "در علاقه‌مندی‌های شما" : "افزودن به علاقه‌مندی‌ها"}</button>
            <div className="pdp-policy-row"><span>↗ ارسال رایگان بالای ۱۰ میلیون</span><span>↺ بازگشت تا ۷ روز</span></div>
            <button className={`pdp-accordion-trigger ${careOpen ? "expanded" : ""}`} onClick={() => setCareOpen(!careOpen)}><span>مشخصات، جنس چرم و شرایط نگهداری</span><i>{careOpen ? "−" : "+"}</i></button>
            {careOpen && <div className="pdp-accordion-content"><p>{product.description}</p><dl><div><dt>رویه</dt><dd>{product.material}، پرداخت دستی</dd></div><div><dt>آستر</dt><dd>آستر پارچه‌ای تنفس‌پذیر</dd></div><div><dt>جزئیات</dt><dd>یراق‌آلات با آبکاری مات و بادوام</dd></div><div><dt>مراقبت</dt><dd>با دستمال نرم و خشک تمیز کنید. دور از رطوبت مستقیم، حرارت و نور ممتد آفتاب نگهداری شود. برای حفظ لطافت از واکس مخصوص چرم استفاده کنید.</dd></div></dl></div>}
            <div className="pdp-accordion-trigger pdp-delivery-line"><span>ارسال و بازگشت کالا</span><span>ارسال سراسری · بازگشت تا ۷ روز</span></div>
          </div>
        </aside>
      </div>
      <section className="pdp-recommendations"><div><p className="eyebrow">آرام و ماندگار</p><h2>قطعه‌های همراه</h2></div><Link href="/">دیدن همه <span>←</span></Link></section>
    </main>

    {stockOpen && <div className="pdp-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setStockOpen(false); }}><aside className="pdp-stock-sheet"><div className="pdp-sheet-heading"><div><span className="eyebrow">STORE AVAILABILITY</span><h2>موجودی در شعب</h2><p>{product.name} · {color} · {size}</p></div><button onClick={() => setStockOpen(false)} aria-label="بستن">×</button></div><p className="pdp-stock-intro">موجودی هر شعبه برای رنگ و سایز انتخاب‌شده را بررسی کنید و برای تحویل حضوری رزرو کنید.</p><label className="pdp-reserve-phone">شماره‌ی موبایل برای رزرو<input type="tel" value={reservationPhone} onChange={(event) => setReservationPhone(event.target.value)} placeholder="۰۹۱۲۱۲۳۴۵۶۷" /></label><div className="pdp-branch-stock-list">{branchInventory.map((branch) => <article className="pdp-branch-stock" key={branch.id}><div><strong>{branch.name}</strong><span>{branch.city} · {branch.openingHours}</span><small>{branch.address}</small></div><div className="pdp-branch-count">{branch.quantity > 2 ? <><b className="stock-green">موجود</b><span>{faSize(branch.quantity)} عدد</span></> : branch.quantity > 0 ? <><b className="stock-limited">موجودی محدود</b><span>{faSize(branch.quantity)} عدد</span></> : <b className="stock-none">ناموجود</b>}</div>{branch.quantity > 0 && <button disabled={reservingBranch === branch.id} onClick={() => reserve(branch.id)}>{reservingBranch === branch.id ? "در حال ثبت…" : "رزرو برای تحویل حضوری"}<span>←</span></button>}</article>)}{branchInventory.length === 0 && <p className="pdp-stock-empty">برای این انتخاب، موجودی ثبت نشده است.</p>}</div></aside></div>}

    {sizeGuideOpen && <div className="pdp-modal-backdrop pdp-center-modal" onMouseDown={(event) => { if (event.target === event.currentTarget) setSizeGuideOpen(false); }}><section className="pdp-size-guide"><button className="pdp-modal-close" onClick={() => setSizeGuideOpen(false)} aria-label="بستن">×</button><p className="eyebrow">SIZE GUIDE</p><h2>راهنمای انتخاب سایز</h2><p>برای انتخاب سایز دقیق، طول پای خود را از پشت پاشنه تا نوک انگشت بزرگ اندازه بگیرید. اگر بین دو سایز هستید، سایز بزرگ‌تر را انتخاب کنید.</p><table><thead><tr><th>سایز ماهور</th><th>طول پا (سانتی‌متر)</th><th>سایز رایج</th></tr></thead><tbody>{[36, 37, 38, 39, 40, 41].map((sizeNumber) => <tr key={sizeNumber}><td>{faSize(sizeNumber)}</td><td>{faSize(22 + (sizeNumber - 36) * 0.65)} – {faSize(22.5 + (sizeNumber - 36) * 0.65)}</td><td>{faSize(sizeNumber)}</td></tr>)}</tbody></table><span className="size-help">برای راهنمایی بیشتر با ۰۲۱-۹۱۰۰-۱۹۱۸ تماس بگیرید.</span></section></div>}

    {zoomOpen && <div className="pdp-zoom-backdrop" onMouseDown={() => setZoomOpen(false)}><button className="pdp-zoom-close" onClick={() => setZoomOpen(false)} aria-label="بستن">×</button><img src={activeImage} alt={product.name} /></div>}
    {toast && <div className="toast-message pdp-toast" role="status">{toast}</div>}
  </>;
}
