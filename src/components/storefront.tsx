"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { BranchAvailability, StoreProduct } from "@/lib/catalog";
import { readCart, readFavorites, writeCart, writeFavorites, type CartItem } from "@/lib/client-store";

const money = (amount: number) => `${Math.max(0, Math.round(amount)).toLocaleString("fa-IR")} تومان`;
const installment = (amount: number) => Math.ceil(amount / 4).toLocaleString("fa-IR");

type IconName = "bag" | "heart" | "search" | "user" | "menu" | "close" | "arrow" | "chevron" | "pin" | "truck" | "plus" | "minus" | "filter" | "check" | "spark" | "clock" | "phone" | "instagram" | "arrow-left" | "grid";

function Icon({ name, size = 19 }: { name: IconName; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.55, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  const paths: Record<IconName, ReactNode> = {
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    heart: <path d="M20.8 8.6c0 5.2-8.8 10.4-8.8 10.4S3.2 13.8 3.2 8.6A4.6 4.6 0 0 1 12 6.3a4.6 4.6 0 0 1 8.8 2.3Z" />,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.4 4.4" /></>,
    user: <><circle cx="12" cy="8" r="3.4" /><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    arrow: <><path d="M4 12h15M13 5l7 7-7 7" /></>,
    chevron: <path d="m8 10 4 4 4-4" />,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.2" /></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z" /><circle cx="7" cy="19" r="1.8" /><circle cx="18" cy="19" r="1.8" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    filter: <><path d="M4 6h16M7 12h10m-7 6h4" /><circle cx="8" cy="6" r="1" fill="currentColor" /><circle cx="15" cy="12" r="1" fill="currentColor" /></>,
    check: <path d="m5 12 4.2 4.2L19 6.5" />,
    spark: <><path d="m12 2 1.8 7 7 3-7 2-1.8 8-2-8-7-2 7-3 2-7Z" /><path d="m19 2 .6 2.4L22 5l-2.4.7L19 8l-.7-2.3L16 5l2.3-.6L19 2Z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
    phone: <><path d="M6.7 3h3l1.3 4-2 1.7a15.6 15.6 0 0 0 6.3 6.3l1.7-2 4 1.3v3a2 2 0 0 1-2.1 2A17.8 17.8 0 0 1 4.7 5.1 2 2 0 0 1 6.7 3Z" /></>,
    instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>,
    "arrow-left": <><path d="M20 12H5m6 7-7-7 7-7" /></>,
    grid: <><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><rect x="14" y="14" width="6" height="6" /></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

type DrawerName = "menu" | "filter" | "bag" | "checkout" | "favorites" | "branches" | "quick" | "success" | null;

export default function Storefront({ products }: { products: StoreProduct[] }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [drawer, setDrawer] = useState<DrawerName>(null);
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [slideIndex, setSlideIndex] = useState<Record<string, number>>({});
  const [grid, setGrid] = useState(2);
  const [category, setCategory] = useState("همه محصولات");
  const [subcategory, setSubcategory] = useState("همه");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState("");
  const [filterColor, setFilterColor] = useState("");
  const [filterSize, setFilterSize] = useState("");
  const [filterBranch, setFilterBranch] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [priceLimit, setPriceLimit] = useState(22000000);
  const [appliedFilters, setAppliedFilters] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [walletEnabled, setWalletEnabled] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [fulfillment, setFulfillment] = useState("delivery");
  const [pickupBranchId, setPickupBranchId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState<{ orderCode: string; total: number } | null>(null);

  useEffect(() => {
    setCart(readCart());
    setFavorites(readFavorites());
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment");
    const orderCode = params.get("orderCode");
    if (paymentStatus === "success" && orderCode) {
      saveCart([]);
      setOrderConfirmation({ orderCode, total: 0 });
      setDrawer("success");
      setToast(`پرداخت سفارش ${orderCode} با موفقیت تأیید شد.`);
      window.history.replaceState({}, "", window.location.pathname);
    } else if (paymentStatus === "cancelled" || paymentStatus === "failed") {
      setToast("پرداخت تکمیل نشد؛ سفارش شما در انتظار پرداخت باقی ماند.");
      window.history.replaceState({}, "", window.location.pathname);
    }
    const updateCart = () => setCart(readCart());
    const updateFavorites = () => setFavorites(readFavorites());
    window.addEventListener("mahour-cart-updated", updateCart);
    window.addEventListener("mahour-favorites-updated", updateFavorites);
    return () => {
      window.removeEventListener("mahour-cart-updated", updateCart);
      window.removeEventListener("mahour-favorites-updated", updateFavorites);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const branches = products[0]?.variants[0]?.branches ?? [];
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const couponDiscount = couponApplied && coupon.trim().toUpperCase() === "MAHOUR10" ? Math.round(subtotal * 0.1) : 0;
  const shipping = subtotal >= 10000000 || fulfillment === "pickup" || subtotal === 0 ? 0 : 125000;
  const walletUsed = walletEnabled ? Math.min(walletBalance, Math.max(0, subtotal - couponDiscount + shipping)) : 0;
  const orderTotal = Math.max(0, subtotal - couponDiscount - walletUsed + shipping);

  const subcategories = useMemo(() => ["همه", ...Array.from(new Set(products
    .filter((product) => category === "همه محصولات" || product.category === category)
    .map((product) => product.subcategory)))], [products, category]);

  const visibleProducts = useMemo(() => {
    let filtered = [...products];
    if (category === "جدیدترین‌ها") filtered = filtered.filter((product) => product.isNew);
    else if (category === "پرفروش‌ها") filtered = filtered.filter((product) => product.isFeatured);
    else if (category !== "همه محصولات") filtered = filtered.filter((product) => product.category === category);
    if (subcategory !== "همه") filtered = filtered.filter((product) => product.subcategory === subcategory);
    if (searchQuery.trim()) filtered = filtered.filter((product) => `${product.name} ${product.category} ${product.subcategory}`.includes(searchQuery.trim()));
    if (appliedFilters && filterColor) filtered = filtered.filter((product) => product.colors.some((color) => color.name === filterColor));
    if (appliedFilters && filterSize) filtered = filtered.filter((product) => product.sizes.includes(filterSize));
    if (appliedFilters && filterBranch) filtered = filtered.filter((product) => product.variants.some((variant) => variant.branches.some((branch) => String(branch.id) === filterBranch && branch.quantity > 0)));
    if (appliedFilters) filtered = filtered.filter((product) => product.price <= priceLimit);
    if (sortBy === "price-low") filtered.sort((a, b) => a.price - b.price);
    if (sortBy === "price-high") filtered.sort((a, b) => b.price - a.price);
    if (sortBy === "newest") filtered.sort((a, b) => Number(b.isNew) - Number(a.isNew));
    return filtered;
  }, [products, category, subcategory, searchQuery, appliedFilters, filterColor, filterSize, filterBranch, priceLimit, sortBy]);

  const availablePickupBranches = useMemo(() => branches.filter((branch) => cart.length > 0 && cart.every((item) => {
    const variant = item.product.variants.find((option) => option.colorName === item.colorName && option.size === item.size);
    return (variant?.branches.find((store) => store.id === branch.id)?.quantity ?? 0) >= item.quantity;
  })), [branches, cart]);

  function saveCart(items: CartItem[]) {
    setCart(items);
    writeCart(items);
  }

  function changeQuantity(item: CartItem, amount: number) {
    const updated = cart.map((line) => line.product.slug === item.product.slug && line.colorName === item.colorName && line.size === item.size
      ? { ...line, quantity: Math.max(1, line.quantity + amount) } : line);
    saveCart(updated);
  }

  function removeItem(item: CartItem) {
    saveCart(cart.filter((line) => !(line.product.slug === item.product.slug && line.colorName === item.colorName && line.size === item.size)));
  }

  function toggleFavorite(slug: string) {
    const updated = favorites.includes(slug) ? favorites.filter((item) => item !== slug) : [...favorites, slug];
    setFavorites(updated);
    writeFavorites(updated);
    setToast(favorites.includes(slug) ? "از علاقه‌مندی‌ها حذف شد" : "به علاقه‌مندی‌ها اضافه شد");
  }

  function openQuick(product: StoreProduct, initialColor = product.colors[0]?.name ?? "") {
    setSelectedProduct(product);
    setSelectedColor(initialColor);
    setSelectedSize(product.sizes[0] ?? "");
    setDrawer("quick");
  }

  function addProduct(product: StoreProduct, color: string, size: string) {
    const variant = product.variants.find((option) => option.colorName === color && option.size === size);
    if (!variant || variant.stock < 1) {
      setToast("این رنگ و سایز در حال حاضر موجود نیست");
      return;
    }
    const existing = cart.find((line) => line.product.slug === product.slug && line.colorName === color && line.size === size);
    if (existing && existing.quantity >= variant.stock) {
      setToast("موجودی این انتخاب به پایان رسیده است");
      return;
    }
    const updated = existing
      ? cart.map((line) => line === existing ? { ...line, quantity: line.quantity + 1 } : line)
      : [...cart, { product, colorName: color, size, quantity: 1 }];
    saveCart(updated);
    setToast("به سبد خرید اضافه شد");
    setDrawer("bag");
  }

  function chooseCategory(value: string) {
    setCategory(value);
    setSubcategory("همه");
    setDrawer(null);
    setSearchOpen(false);
    window.setTimeout(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  async function lookupWallet() {
    if (phone.replace(/[\s-]/g, "").length < 10) return;
    try {
      const response = await fetch(`/api/loyalty?phone=${encodeURIComponent(phone)}`);
      const data = await response.json() as { account?: { walletBalance: number } };
      if (response.ok && data.account) {
        setWalletBalance(data.account.walletBalance);
        setWalletEnabled(false);
        if (data.account.walletBalance > 0) setToast(`اعتبار باشگاه شما: ${money(data.account.walletBalance)}`);
      } else {
        setWalletBalance(0);
      }
    } catch {
      setWalletBalance(0);
    }
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart.length) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName, phone, deliveryAddress: fulfillment === "delivery" ? address : "",
          fulfillmentType: fulfillment,
          branchId: fulfillment === "pickup" ? Number(pickupBranchId) : null,
          paymentMethod,
          couponCode: couponApplied ? coupon.trim().toUpperCase() : "",
          walletUsed,
          items: cart.map((item) => ({ slug: item.product.slug, colorName: item.colorName, size: item.size, quantity: item.quantity })),
        }),
      });
      const result = await response.json() as { error?: string; orderCode?: string; total?: number };
      if (!response.ok) throw new Error(result.error || "ثبت سفارش انجام نشد");
      const paymentResponse = await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderCode: result.orderCode, method: paymentMethod }) });
      if (paymentResponse.ok) {
        const payment = await paymentResponse.json() as { redirectUrl?: string };
        if (payment.redirectUrl) { window.location.assign(payment.redirectUrl); return; }
      }
      setOrderConfirmation({ orderCode: result.orderCode ?? "", total: result.total ?? orderTotal });
      saveCart([]);
      setDrawer("success");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "خطا در ثبت سفارش؛ دوباره تلاش کنید");
    } finally {
      setSubmitting(false);
    }
  }

  const favoriteProducts = products.filter((product) => favorites.includes(product.slug));

  return (
    <main id="top" className="storefront">
      <div className="announcement-bar">
        <span>ارسال رایگان برای خریدهای بالای ۱۰ میلیون تومان</span>
        <span className="announcement-divider">·</span>
        <span>تا ۴ قسط با اسنپ‌پی</span>
        <a href="/club">عضویت در باشگاه ماهور <Icon name="arrow" size={13} /></a>
      </div>

      <header className="site-header">
        <div className="header-main">
          <div className="header-actions header-actions-right">
            <button className="icon-label" onClick={() => setDrawer("menu")} aria-label="باز کردن دسته‌بندی‌ها"><Icon name="menu" /><span>دسته‌بندی‌ها</span></button>
            <button className="icon-label branch-header-link" onClick={() => setDrawer("branches")}><Icon name="pin" /><span>شعب ما</span></button>
          </div>
          <Link href="/" className="brand-mark" aria-label="ماهور، صفحه اصلی">
            <span className="brand-persian">ماهور</span>
            <span className="brand-latin">MAHOUR · LEATHER GOODS</span>
          </Link>
          <div className="header-actions header-actions-left">
            <button className={`header-icon ${searchOpen ? "is-active" : ""}`} onClick={() => setSearchOpen(!searchOpen)} aria-label="جستجو"><Icon name="search" /><span>جستجو</span></button>
            <Link href="/club" className="header-icon loyalty-header" aria-label="باشگاه مشتریان"><Icon name="user" /><span>باشگاه</span></Link>
            <button className="header-icon favorite-header" onClick={() => setDrawer("favorites")} aria-label="علاقه‌مندی‌ها"><span className="icon-with-count"><Icon name="heart" />{favorites.length > 0 && <b>{favorites.length.toLocaleString("fa-IR")}</b>}</span><span>علاقه‌مندی‌ها</span></button>
            <button className="header-icon cart-header" onClick={() => setDrawer("bag")} aria-label="سبد خرید"><span className="icon-with-count"><Icon name="bag" />{cartCount > 0 && <b>{cartCount.toLocaleString("fa-IR")}</b>}</span><span>سبد خرید</span></button>
          </div>
        </div>
        <nav className="desktop-nav" aria-label="دسته‌بندی محصولات">
          <button onClick={() => chooseCategory("کفش")}>کفش</button>
          <button onClick={() => chooseCategory("کیف")}>کیف</button>
          <button onClick={() => chooseCategory("اکسسوری چرم")}>اکسسوری چرم</button>
          <button onClick={() => chooseCategory("جدیدترین‌ها")}>جدیدترین‌ها <span className="nav-new-dot" /></button>
          <button onClick={() => setDrawer("branches")}>شعب ما</button>
        </nav>
        {searchOpen && <div className="search-panel"><Icon name="search" /><input autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} onKeyDown={(event) => event.key === "Enter" && chooseCategory("همه محصولات")} placeholder="جست‌وجوی کیف، کفش و ..." /><button onClick={() => { setSearchQuery(""); setSearchOpen(false); }} aria-label="بستن جستجو"><Icon name="close" /></button><span>{visibleProducts.length.toLocaleString("fa-IR")} محصول</span></div>}
      </header>

      <section className="hero-section" aria-label="کالکشن تازه ماهور">
        <img className="hero-photo" src="https://images.pexels.com/photos/26316185/pexels-photo-26316185.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1600&w=2200" alt="استایل زنانه با کیف چرمی دست‌دوز ماهور" />
        <div className="hero-scrim" />
        <div className="hero-copy">
          <p className="eyebrow eyebrow-light"><span /> کالکشن تازه · بهار ۱۴۰۵</p>
          <h1>زیبایی،<br />در ماندن است.</h1>
          <p className="hero-description">چرم طبیعی، فرم‌های آرام و جزئیاتی که با هر روز، به شما نزدیک‌تر می‌شوند.</p>
          <button className="button button-light" onClick={() => chooseCategory("جدیدترین‌ها")}>دیدن کالکشن تازه <Icon name="arrow" size={16} /></button>
        </div>
        <div className="hero-caption"><span>01 / 03</span><i /> <span>فرمِ ماندگار</span></div>
        <div className="hero-side-note">MAHOUR · HANDCRAFTED IN IRAN</div>
      </section>

      <section className="benefit-row" aria-label="مزایای خرید از ماهور">
        <div><Icon name="truck" /><span><strong>ارسال به سراسر ایران</strong><small>ارسال رایگان برای خریدهای بالای ۱۰ میلیون</small></span></div>
        <div><Icon name="spark" /><span><strong>چرم طبیعی، اصالت همیشگی</strong><small>انتخاب‌شده با دقت و ساخته‌شده برای ماندن</small></span></div>
        <div><Icon name="clock" /><span><strong>۴ قسط با اسنپ‌پی</strong><small>خرید امروز، پرداخت آسان در چهار ماه</small></span></div>
      </section>

      <section className="category-section page-container">
        <div className="section-heading category-heading">
          <div><p className="eyebrow">انتخابی برای هر روز</p><h2>از جنسِ ماندن</h2></div>
          <button className="text-link" onClick={() => chooseCategory("همه محصولات")}>همه محصولات <Icon name="arrow" size={15} /></button>
        </div>
        <div className="category-grid">
          {[
            { title: "کیف‌های چرمی", category: "کیف", image: "https://images.pexels.com/photos/21897127/pexels-photo-21897127.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=800", label: "فرم، عملکرد، ماندگاری" },
            { title: "کفش‌های چرمی", category: "کفش", image: "https://images.pexels.com/photos/35654976/pexels-photo-35654976.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=800", label: "قدم‌هایی با اطمینان" },
            { title: "اکسسوری چرم", category: "اکسسوری چرم", image: "https://images.pexels.com/photos/5706269/pexels-photo-5706269.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=800", label: "جزئیات کوچک، هر روز" },
          ].map((item, index) => <button className="category-tile" key={item.category} onClick={() => chooseCategory(item.category)}>
            <img src={item.image} alt={item.title} loading="lazy" />
            <span className="category-index">۰{index + 1}</span>
            <span className="category-tile-copy"><small>{item.label}</small><strong>{item.title}</strong><i><Icon name="arrow" size={16} /></i></span>
          </button>)}
        </div>
      </section>

      <section className="products-section page-container" id="products">
        <div className="section-heading product-heading">
          <div><p className="eyebrow">انتخاب ماهور</p><h2>{category === "همه محصولات" ? "قطعه‌های تازه برای ماندن" : category}</h2><p className="section-subtitle">با چرم طبیعی آشنا شوید؛ قطعه‌هایی برای استفاده، دوست‌داشتن و به‌یادماندن.</p></div>
          <button className="text-link desktop-only" onClick={() => { setCategory("پرفروش‌ها"); setSubcategory("همه"); }}>پرفروش‌ترین‌ها <Icon name="arrow" size={15} /></button>
        </div>
        <div className="category-chips" aria-label="زیرشاخه‌های محصولات">
          {subcategories.map((item) => <button key={item} className={subcategory === item ? "chip active" : "chip"} onClick={() => setSubcategory(item)}>{item}</button>)}
        </div>
        <div className="catalog-toolbar">
          <div className="toolbar-right"><button className="filter-trigger" onClick={() => setDrawer("filter")}><Icon name="filter" size={17} /> فیلتر و مرتب‌سازی {appliedFilters && <span className="active-filter-dot" />}</button><span className="product-count">{visibleProducts.length.toLocaleString("fa-IR")} محصول</span></div>
          <div className="grid-switcher" aria-label="تغییر نمای محصولات"><span>نما</span>{[1, 2, 3].map((value) => <button className={grid === value ? "selected" : ""} key={value} onClick={() => setGrid(value)} aria-label={`نمای ${value}`}>{value.toLocaleString("fa-IR")}</button>)}</div>
        </div>

        {visibleProducts.length === 0 ? <div className="empty-results"><Icon name="search" size={28} /><strong>محصولی پیدا نشد</strong><span>فیلترها را کمی تغییر دهید و دوباره ببینید.</span><button className="text-link" onClick={() => { setAppliedFilters(false); setSearchQuery(""); setCategory("همه محصولات"); setSubcategory("همه"); }}>پاک‌کردن فیلترها</button></div> : <div className={`product-grid grid-mode-${grid}`}>
          {visibleProducts.map((product) => {
            const imageIndex = slideIndex[product.slug] ?? 0;
            const firstColor = product.colors[0];
            const image = product.images[imageIndex % product.images.length];
            const available = product.variants.find((variant) => variant.stock > 0)?.branches.find((branch) => branch.quantity > 0);
            return <article className="product-card" key={product.slug}>
              <div className="product-image-wrap" onMouseEnter={() => setSlideIndex((current) => ({ ...current, [product.slug]: 1 }))} onMouseLeave={() => setSlideIndex((current) => ({ ...current, [product.slug]: 0 }))}>
                <Link href={`/products/${product.slug}`} className="product-image-link" aria-label={`مشاهده ${product.name}`}>
                  <img className="product-image" src={image} alt={product.name} loading="lazy" />
                </Link>
                {product.tags[0] && <span className="product-tag">{product.tags[0]}</span>}
                <button className={`heart-button ${favorites.includes(product.slug) ? "hearted" : ""}`} onClick={() => toggleFavorite(product.slug)} aria-label="افزودن به علاقه‌مندی‌ها"><Icon name="heart" size={18} /></button>
                <button className="image-arrow image-arrow-next" onClick={() => setSlideIndex((current) => ({ ...current, [product.slug]: imageIndex + 1 }))} aria-label="تصویر بعدی"><Icon name="arrow" size={15} /></button>
                <button className="quick-add-overlay" onClick={() => openQuick(product)}>مشاهده سریع <Icon name="arrow" size={14} /></button>
                <div className="image-pagination"><i className={imageIndex % 2 === 0 ? "current" : ""} /><i className={imageIndex % 2 === 1 ? "current" : ""} /></div>
              </div>
              <div className="product-copy">
                <div className="product-title-line"><Link href={`/products/${product.slug}`} className="product-title">{product.name}</Link><span className="product-material">{product.material}</span></div>
                <strong className="product-price">{money(product.price)}</strong>
                <div className="product-card-bottom"><div className="color-swatches" aria-label="رنگ‌های محصول">{product.colors.slice(0, 4).map((color, index) => <button key={color.name} className={`color-swatch ${index === 0 ? "active" : ""}`} style={{ "--swatch": color.hex } as React.CSSProperties} onClick={() => openQuick(product, color.name)} aria-label={color.name} title={color.name} />)}<span>{product.colors.length.toLocaleString("fa-IR")} رنگ</span></div>
                  {available && <span className="stock-caption"><i /> {available.name.replace("شعبه ", "")}</span>}</div>
              </div>
            </article>;
          })}
        </div>}
      </section>

      <section className="story-banner">
        <div className="story-photo"><img src="https://images.pexels.com/photos/21897141/pexels-photo-21897141.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1300&w=1300" alt="کیف‌های چرمی در کالکشن ماهور" loading="lazy" /></div>
        <div className="story-copy"><p className="eyebrow eyebrow-light">چرمِ واقعی، انتخابِ آگاهانه</p><h2>هر تکه،<br />داستانی برای خودش.</h2><p>چرم را برای یک فصل انتخاب نمی‌کنیم. آن را برای روزهایی می‌سازیم که هنوز نیامده‌اند؛ با دست‌هایی ماهر، مواد طبیعی و توجه به کوچک‌ترین جزئیات.</p><button className="button button-outline-light" onClick={() => chooseCategory("همه محصولات")}>بیشتر درباره‌ی ماهور <Icon name="arrow" size={16} /></button><span className="story-mark">MAHOUR / 2026</span></div>
      </section>

      <section className="loyalty-strip page-container">
        <div className="loyalty-icon"><Icon name="spark" size={25} /></div><div className="loyalty-strip-copy"><p className="eyebrow">MAHOUR CIRCLE</p><h2>خریدهای شما، امتیازهای ماندگار.</h2><p>با هر خرید امتیاز بگیرید، از پیشنهادهای اختصاصی و هدیه‌ی تولد باشگاه ماهور بهره‌مند شوید.</p></div><Link className="button button-dark" href="/club">ورود به باشگاه مشتریان <Icon name="arrow" size={16} /></Link>
      </section>

      <footer className="site-footer">
        <div className="footer-top"><div className="footer-brand"><Link href="/" className="brand-mark footer-logo"><span className="brand-persian">ماهور</span><span className="brand-latin">MAHOUR · LEATHER GOODS</span></Link><p>فرم‌های آرام، چرم طبیعی و ساخته‌شده برای ماندن.</p><a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="اینستاگرام ماهور"><Icon name="instagram" /></a></div>
          <div className="footer-column"><strong>فروشگاه</strong><button onClick={() => chooseCategory("کفش")}>کفش چرم</button><button onClick={() => chooseCategory("کیف")}>کیف چرم</button><button onClick={() => chooseCategory("اکسسوری چرم")}>اکسسوری چرم</button><button onClick={() => chooseCategory("جدیدترین‌ها")}>تازه‌های ماهور</button></div>
          <div className="footer-column"><strong>خدمات مشتریان</strong><Link href="/club">باشگاه ماهور</Link><button onClick={() => setDrawer("branches")}>نشانی شعب</button><a href="mailto:care@mahour.ir">راهنمای خرید</a><a href="mailto:care@mahour.ir">رویه‌ی بازگشت کالا</a></div>
          <div className="footer-contact"><strong>در کنار شما هستیم</strong><span>شنبه تا پنجشنبه، ۹ تا ۱۸</span><a href="tel:02191001918">۰۲۱-۹۱۰۰-۱۹۱۸ <Icon name="phone" size={15} /></a><span>care@mahour.ir</span></div></div>
        <div className="footer-bottom"><span>© ۱۴۰۵ ماهور · تمام حقوق محفوظ است.</span><span>چرم طبیعی، با احترام به زمان.</span><button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>بازگشت به بالا ↑</button></div>
      </footer>

      {drawer && <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawer(null); }}>
        <aside className={`store-drawer ${drawer === "filter" || drawer === "menu" ? "drawer-wide" : ""} ${drawer === "success" ? "drawer-success" : ""}`} aria-modal="true" role="dialog">
          {drawer === "menu" && <>
            <div className="drawer-heading"><div><span className="eyebrow">MAHOUR COLLECTION</span><h2>دسته‌بندی‌ها</h2></div><button className="close-button" onClick={() => setDrawer(null)} aria-label="بستن"><Icon name="close" /></button></div>
            <div className="mega-menu-layout"><div className="mega-menu-list"><p>کالکشن‌ها</p>{["همه محصولات", "جدیدترین‌ها", "پرفروش‌ها", "کیف", "کفش", "اکسسوری چرم"].map((item) => <button key={item} onClick={() => chooseCategory(item)}>{item}<Icon name="arrow-left" size={16} /></button>)}</div><div className="mega-menu-list"><p>کیف چرم</p>{["کیف دستی", "کیف دوشی", "کیف شانه‌ای", "کیف پول"].map((item) => <button key={item} onClick={() => { setCategory("همه محصولات"); setSubcategory(item); setDrawer(null); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); }}>{item}<Icon name="arrow-left" size={16} /></button>)}<p className="mega-subheading">کفش چرم</p>{["کفش پاشنه‌دار", "کفش تخت", "بوت و نیم‌بوت", "صندل"].map((item) => <button key={item} onClick={() => { setCategory("کفش"); setSubcategory(item); setDrawer(null); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); }}>{item}<Icon name="arrow-left" size={16} /></button>)}</div><div className="mega-menu-feature"><img src="https://images.pexels.com/photos/29359844/pexels-photo-29359844.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1000&w=800" alt="کیف چرمی کالکشن ماهور" /><span>MAHOUR · NEW ARRIVALS</span><button onClick={() => chooseCategory("جدیدترین‌ها")}>تازه‌های ماهور <Icon name="arrow" size={14} /></button></div></div>
          </>}

          {drawer === "filter" && <>
            <div className="drawer-heading"><div><span className="eyebrow">پیدا کردن انتخاب شما</span><h2>فیلتر و مرتب‌سازی</h2></div><button className="close-button" onClick={() => setDrawer(null)} aria-label="بستن"><Icon name="close" /></button></div>
            <div className="filter-scroll"><div className="filter-group"><h3>مرتب‌سازی</h3>{[{ id: "featured", label: "پیشنهاد ماهور" }, { id: "newest", label: "جدیدترین" }, { id: "price-low", label: "ارزان‌ترین" }, { id: "price-high", label: "گران‌ترین" }].map((option) => <label className="radio-row" key={option.id}><input type="radio" checked={sortBy === option.id} onChange={() => setSortBy(option.id)} /><span>{option.label}</span></label>)}</div>
              <div className="filter-group"><h3>رنگ</h3><div className="filter-colors">{Array.from(new Map(products.flatMap((product) => product.colors).map((color) => [color.name, color])).values()).map((color) => <button key={color.name} className={`filter-color ${filterColor === color.name ? "selected" : ""}`} onClick={() => setFilterColor(filterColor === color.name ? "" : color.name)}><i style={{ backgroundColor: color.hex }} /><span>{color.name}</span></button>)}</div></div>
              <div className="filter-group"><h3>سایز</h3><div className="filter-sizes">{Array.from(new Set(products.flatMap((product) => product.sizes))).map((size) => <button key={size} className={filterSize === size ? "selected" : ""} onClick={() => setFilterSize(filterSize === size ? "" : size)}>{size}</button>)}</div></div>
              <div className="filter-group"><div className="filter-title-line"><h3>بازه‌ی قیمت</h3><span>تا {money(priceLimit)}</span></div><input className="price-range" type="range" min="4000000" max="22000000" step="500000" value={priceLimit} onChange={(event) => setPriceLimit(Number(event.target.value))} /><div className="price-range-labels"><span>۴ میلیون</span><span>۲۲ میلیون</span></div></div>
              <div className="filter-group"><h3>موجودی در شعبه</h3><select className="field-select" value={filterBranch} onChange={(event) => setFilterBranch(event.target.value)}><option value="">همه‌ی شعب</option>{branches.map((branch) => <option value={branch.id} key={branch.id}>{branch.name}، {branch.city}</option>)}</select><p className="field-hint">فقط کالاهای آماده‌ی تحویل در شعبه‌ی انتخابی</p></div></div>
            <div className="drawer-footer"><button className="button button-dark button-full" onClick={() => { setAppliedFilters(Boolean(filterColor || filterSize || filterBranch || priceLimit < 22000000)); setDrawer(null); }}>نمایش {visibleProducts.length.toLocaleString("fa-IR")} محصول</button><button className="clear-filters" onClick={() => { setFilterColor(""); setFilterSize(""); setFilterBranch(""); setPriceLimit(22000000); setSortBy("featured"); setAppliedFilters(false); }}>پاک‌کردن فیلترها</button></div>
          </>}

          {drawer === "bag" && <>
            <div className="drawer-heading"><div><span className="eyebrow">MAHOUR · YOUR SELECTION</span><h2>سبد خرید <small>({cartCount.toLocaleString("fa-IR")})</small></h2></div><button className="close-button" onClick={() => setDrawer(null)} aria-label="بستن"><Icon name="close" /></button></div>
            {cart.length === 0 ? <div className="drawer-empty"><Icon name="bag" size={34} /><h3>سبد شما منتظر انتخاب بعدی‌ست.</h3><p>قطعه‌ای را که دوست دارید پیدا کنید؛ ما آن را برایتان نگه می‌داریم.</p><button className="button button-dark" onClick={() => { setDrawer(null); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); }}>دیدن محصولات</button></div> : <>
              <div className="cart-items-list">{cart.map((item) => <div className="cart-line" key={`${item.product.slug}-${item.colorName}-${item.size}`}><img src={item.product.images[0]} alt={item.product.name} /><div className="cart-line-info"><strong>{item.product.name}</strong><span>{item.colorName} · {item.size}</span><span className="cart-line-price">{money(item.product.price)}</span><div className="quantity-control"><button onClick={() => changeQuantity(item, -1)} aria-label="کم‌کردن"><Icon name="minus" size={13} /></button><span>{item.quantity.toLocaleString("fa-IR")}</span><button onClick={() => changeQuantity(item, 1)} aria-label="زیادکردن"><Icon name="plus" size={13} /></button></div></div><button className="remove-line" onClick={() => removeItem(item)} aria-label="حذف از سبد"><Icon name="close" size={16} /></button></div>)}</div>
              <div className="bag-promo-note"><Icon name="truck" size={16} /><span>{subtotal >= 10000000 ? "ارسال این سفارش برای شما رایگان است." : `با ${(10000000 - subtotal).toLocaleString("fa-IR")} تومان خرید بیشتر، ارسال رایگان.`}</span></div>
              <div className="bag-total"><span>جمع کل کالاها</span><strong>{money(subtotal)}</strong></div>
              <button className="button button-dark button-full" onClick={() => setDrawer("checkout")}>ادامه و انتخاب نحوه‌ی دریافت <Icon name="arrow" size={16} /></button>
              <p className="drawer-bottom-note">هزینه‌ی ارسال و تخفیف در مرحله‌ی بعد محاسبه می‌شود.</p>
            </>}
          </>}

          {drawer === "checkout" && <>
            <div className="drawer-heading"><div><span className="eyebrow">مرحله‌ی نهایی</span><h2>تکمیل سفارش</h2></div><button className="close-button" onClick={() => setDrawer("bag")} aria-label="بازگشت به سبد"><Icon name="arrow-left" /></button></div>
            <form className="checkout-form" onSubmit={submitOrder}>
              <div className="checkout-section"><h3>اطلاعات تماس</h3><label className="input-label">نام و نام خانوادگی<input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="نام شما" /></label><label className="input-label">شماره موبایل<input required type="tel" pattern="[0-9۰-۹+ -]{10,15}" value={phone} onChange={(event) => { setPhone(event.target.value); setWalletBalance(0); setWalletEnabled(false); }} onBlur={() => void lookupWallet()} placeholder="۰۹۱۲۱۲۳۴۵۶۷" /></label></div>
              <div className="checkout-section"><h3>روش دریافت</h3><div className="checkout-choice-grid"><button type="button" className={`checkout-choice ${fulfillment === "delivery" ? "chosen" : ""}`} onClick={() => setFulfillment("delivery")}><Icon name="truck" /><strong>ارسال به آدرس</strong><span>ارسال سراسری</span></button><button type="button" className={`checkout-choice ${fulfillment === "pickup" ? "chosen" : ""}`} onClick={() => { setFulfillment("pickup"); setPickupBranchId(""); }}><Icon name="pin" /><strong>تحویل حضوری</strong><span>رایگان از شعبه</span></button></div>
                {fulfillment === "delivery" ? <label className="input-label">نشانی کامل<input required value={address} onChange={(event) => setAddress(event.target.value)} placeholder="استان، شهر، خیابان، پلاک و واحد" /></label> : <label className="input-label">شعبه‌ی تحویل<select required value={pickupBranchId} onChange={(event) => setPickupBranchId(event.target.value)}><option value="">انتخاب شعبه</option>{availablePickupBranches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name} · {branch.city}</option>)}</select>{availablePickupBranches.length === 0 && <small className="input-error">سبد فعلی در یک شعبه به‌طور کامل موجود نیست؛ لطفاً ارسال سراسری را انتخاب کنید.</small>}</label>}
              </div>
              <div className="checkout-section"><h3>کد تخفیف</h3><div className="coupon-entry"><input value={coupon} onChange={(event) => { setCoupon(event.target.value); setCouponApplied(false); }} placeholder="کد هدیه یا تخفیف" /><button type="button" onClick={() => { if (coupon.trim().toUpperCase() === "MAHOUR10") { setCouponApplied(true); setToast("تخفیف ۱۰٪ اعمال شد"); } else setToast("این کد تخفیف معتبر نیست"); }}>اعمال</button></div>{couponApplied && <span className="coupon-success"><Icon name="check" size={14} /> تخفیف ۱۰٪ برای شما اعمال شد</span>}</div>
              <div className="checkout-section"><div className="wallet-section-heading"><h3>اعتبار باشگاه مشتریان</h3><button type="button" onClick={() => void lookupWallet()}>بررسی اعتبار</button></div>{walletBalance > 0 ? <label className="wallet-check-row"><input type="checkbox" checked={walletEnabled} onChange={(event) => setWalletEnabled(event.target.checked)} /><span><b>استفاده از اعتبار کیف پول</b><small>{money(walletBalance)} اعتبار برای این شماره</small></span><strong>{walletEnabled ? `− ${money(walletUsed)}` : ""}</strong></label> : <p className="wallet-empty-hint">شماره‌ی موبایل را وارد کنید و «بررسی اعتبار» را بزنید.</p>}</div>
              <div className="checkout-section"><h3>روش پرداخت</h3><label className={`payment-option ${paymentMethod === "card" ? "selected" : ""}`}><input type="radio" name="payment" value="card" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} /><span><b>پرداخت آنلاین بانکی</b><small>پرداخت امن با کارت‌های عضو شتاب</small></span><span className="payment-symbol">VISA</span></label><label className={`payment-option ${paymentMethod === "snappay" ? "selected" : ""}`}><input type="radio" name="payment" value="snappay" checked={paymentMethod === "snappay"} onChange={() => setPaymentMethod("snappay")} /><span><b>اسنپ‌پی · ۴ قسط بدون سود</b><small>هر قسط {installment(orderTotal)} تومان</small></span><span className="snappay-symbol">snapp!</span></label></div>
              <div className="checkout-summary"><div><span>جمع کالاها</span><span>{money(subtotal)}</span></div>{couponDiscount > 0 && <div className="discount-line"><span>تخفیف</span><span>− {money(couponDiscount)}</span></div>}{walletUsed > 0 && <div className="discount-line"><span>اعتبار باشگاه</span><span>− {money(walletUsed)}</span></div>}<div><span>ارسال</span><span>{shipping === 0 ? "رایگان" : money(shipping)}</span></div><div className="checkout-total"><strong>مبلغ قابل پرداخت</strong><strong>{money(orderTotal)}</strong></div></div>
              <button type="submit" className="button button-dark button-full checkout-submit" disabled={submitting || (fulfillment === "pickup" && !pickupBranchId)}>{submitting ? "در حال ثبت سفارش…" : `ثبت سفارش · ${money(orderTotal)}`}</button>
              <p className="checkout-legal">با ثبت سفارش، <a href="#terms">شرایط خرید و بازگشت کالا</a> را می‌پذیرید.</p>
            </form>
          </>}

          {drawer === "favorites" && <>
            <div className="drawer-heading"><div><span className="eyebrow">THE PIECES YOU LOVE</span><h2>علاقه‌مندی‌ها</h2></div><button className="close-button" onClick={() => setDrawer(null)} aria-label="بستن"><Icon name="close" /></button></div>
            {favoriteProducts.length === 0 ? <div className="drawer-empty"><Icon name="heart" size={34} /><h3>هنوز چیزی ذخیره نکرده‌اید.</h3><p>هر محصولی را که می‌پسندید با قلب کنار تصویر نگه دارید.</p><button className="button button-dark" onClick={() => { setDrawer(null); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); }}>کشف محصولات</button></div> : <div className="favorites-list">{favoriteProducts.map((product) => <div className="favorite-line" key={product.slug}><Link href={`/products/${product.slug}`} onClick={() => setDrawer(null)}><img src={product.images[0]} alt={product.name} /></Link><div><Link href={`/products/${product.slug}`} onClick={() => setDrawer(null)}><strong>{product.name}</strong></Link><span>{money(product.price)}</span><button onClick={() => openQuick(product)}>انتخاب رنگ و سایز</button></div><button className="remove-line" onClick={() => toggleFavorite(product.slug)} aria-label="حذف از علاقه‌مندی‌ها"><Icon name="close" size={16} /></button></div>)}</div>}
          </>}

          {drawer === "branches" && <>
            <div className="drawer-heading"><div><span className="eyebrow">COME SAY HELLO</span><h2>شعب ماهور</h2></div><button className="close-button" onClick={() => setDrawer(null)} aria-label="بستن"><Icon name="close" /></button></div>
            <p className="branches-intro">برای لمس چرم از نزدیک و پیدا کردن انتخاب درست، در یکی از شعب ما منتظرتان هستیم.</p>
            <div className="branch-list">{branches.map((branch) => <article className="branch-card" key={branch.id}><div className="branch-card-title"><span className="branch-pin"><Icon name="pin" size={17} /></span><div><h3>{branch.name}</h3><span>{branch.city}</span></div><i className="open-indicator">باز</i></div><p>{branch.address}</p><div className="branch-meta"><span><Icon name="clock" size={14} /> {branch.openingHours}</span><a href={`tel:${branch.phone}`}><Icon name="phone" size={14} /> {branch.phone}</a></div><a className="branch-map" href={`https://maps.google.com/?q=${encodeURIComponent(`${branch.address} ${branch.city}`)}`} target="_blank" rel="noreferrer">مسیریابی <Icon name="arrow" size={14} /></a></article>)}</div>
          </>}

          {drawer === "quick" && selectedProduct && <>
            <div className="drawer-heading"><div><span className="eyebrow">انتخاب ماهور</span><h2>مشاهده‌ی سریع</h2></div><button className="close-button" onClick={() => setDrawer(null)} aria-label="بستن"><Icon name="close" /></button></div>
            <div className="quick-product"><img src={selectedProduct.images[0]} alt={selectedProduct.name} /><div className="quick-info"><span className="quick-material">{selectedProduct.material}</span><h3>{selectedProduct.name}</h3><strong>{money(selectedProduct.price)}</strong><span className="installment-note">۴ قسط {installment(selectedProduct.price)} تومان با اسنپ‌پی</span>
              <div className="quick-option"><span>رنگ: {selectedColor}</span><div className="color-swatches large-swatches">{selectedProduct.colors.map((color) => <button key={color.name} className={`color-swatch ${selectedColor === color.name ? "active" : ""}`} style={{ "--swatch": color.hex } as React.CSSProperties} onClick={() => setSelectedColor(color.name)} aria-label={color.name} title={color.name} />)}</div></div>
              <div className="quick-option"><span>سایز</span><div className="size-options">{selectedProduct.sizes.map((size) => <button key={size} className={selectedSize === size ? "chosen" : ""} onClick={() => setSelectedSize(size)}>{size}</button>)}</div></div>
              <button className="button button-dark button-full" onClick={() => addProduct(selectedProduct, selectedColor, selectedSize)}>افزودن به سبد خرید <Icon name="bag" size={16} /></button>
              <Link className="quick-full-link" href={`/products/${selectedProduct.slug}`} onClick={() => setDrawer(null)}>مشاهده‌ی جزئیات و موجودی شعب <Icon name="arrow" size={14} /></Link>
            </div></div>
          </>}

          {drawer === "success" && orderConfirmation && <div className="order-success"><div className="success-mark"><Icon name="check" size={30} /></div><p className="eyebrow">MAHOUR · ORDER RECEIVED</p><h2>سفارش شما<br />با موفقیت ثبت شد.</h2><p>کد پیگیری شما</p><strong className="order-code">{orderConfirmation.orderCode}</strong><div className="success-total"><span>مبلغ سفارش</span><b>{money(orderConfirmation.total)}</b></div><p className="success-payment-note">سفارش در سیستم ثبت شد. درگاه پرداخت امن پس از پیکربندی آداپتور بانکی یا اسنپ‌پی فعال می‌شود؛ از انتخاب ماهور سپاسگزاریم.</p><button className="button button-dark button-full" onClick={() => { setDrawer(null); setOrderConfirmation(null); }}>بازگشت به فروشگاه</button></div>}
        </aside>
      </div>}

      {toast && <div className="toast-message" role="status"><Icon name="check" size={16} />{toast}</div>}
    </main>
  );
}
