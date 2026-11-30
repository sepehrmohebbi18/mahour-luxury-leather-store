"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readFavorites } from "@/lib/client-store";

const number = (value: number) => Math.max(0, value).toLocaleString("fa-IR");
const money = (value: number) => `${Math.max(0, value).toLocaleString("fa-IR")} تومان`;

type Account = { phone: string; points: number; walletBalance: number; tier: string };
type Transaction = { id: number; points: number; transactionType: string; description: string; createdAt: string };
type ClubOrder = { orderCode: string; status: string; total: number; createdAt: string };
type RewardResult = { code?: string | null; credit?: number; error?: string };

export default function LoyaltyPage() {
  const [phone, setPhone] = useState("09121234567");
  const [profile, setProfile] = useState<Account | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [orders, setOrders] = useState<ClubOrder[]>([]);
  const [pointsToRedeem, setPointsToRedeem] = useState("1000");
  const [destination, setDestination] = useState<"coupon" | "wallet">("wallet");
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [reward, setReward] = useState<RewardResult | null>(null);
  const [message, setMessage] = useState("");

  async function loadProfile(value = phone) {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch(`/api/loyalty?phone=${encodeURIComponent(value)}`);
      const data = await response.json() as { account?: Account; transactions?: Transaction[]; orders?: ClubOrder[]; error?: string };
      if (!response.ok || !data.account) throw new Error(data.error || "پروفایل باشگاه در دسترس نیست.");
      setProfile(data.account);
      setTransactions(data.transactions ?? []);
      setOrders(data.orders ?? []);
      setPhone(value);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setFavoriteCount(readFavorites().length);
    void loadProfile("09121234567");
  }, []);

  async function redeem() {
    setReward(null);
    setMessage("");
    try {
      const response = await fetch("/api/loyalty/redeem", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, points: Number(pointsToRedeem), destination }),
      });
      const data = await response.json() as RewardResult;
      if (!response.ok) throw new Error(data.error || "تبدیل امتیاز انجام نشد.");
      setReward(data);
      await loadProfile(phone);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تبدیل امتیاز انجام نشد.");
    }
  }

  const points = profile?.points ?? 0;
  const nextLevel = profile?.tier === "طلایی" ? null : profile?.tier === "نقره‌ای" ? 25000 : 8000;
  const progress = nextLevel ? Math.min(100, (points / nextLevel) * 100) : 100;

  return <main className="club-page">
    <section className="club-hero"><div className="club-hero-inner"><div><p className="eyebrow eyebrow-light"><span /> MAHOUR CIRCLE · CLUB</p><h1>چرمِ خوب می‌ماند،<br />امتیازش هم.</h1><p>باشگاه ماهور، قدردانی کوچکی‌ست برای انتخاب‌های ماندگار شما. از خرید، نظر و همراهی‌تان امتیاز بگیرید.</p><a href="#member" className="button button-light">مشاهده‌ی امتیازهای من <span>←</span></a></div><div className="club-hero-mark"><span>MAHOUR</span><i>✳</i><span>CIRCLE</span><small>EST. 2024</small></div></div><span className="club-hero-caption">A LITTLE MORE, FOR EVERY GOOD CHOICE</span></section>

    <section className="club-dashboard" id="member"><div className="club-section-title"><div><p className="eyebrow">عضویت شما در ماهور</p><h2>حسابِ ماندگار</h2></div><div className="member-phone"><span>شماره‌ی عضویت</span><input value={phone} onChange={(event) => setPhone(event.target.value)} onKeyDown={(event) => event.key === "Enter" && void loadProfile(phone)} aria-label="شماره موبایل" /><button onClick={() => void loadProfile(phone)} disabled={loading}>{loading ? "…" : "نمایش"}</button></div></div>
      {message && <div className="club-message">{message}</div>}
      <div className="club-summary-grid"><article className="club-points-card"><span className="club-card-kicker">YOUR MAHOUR POINTS</span><strong>{number(points)}</strong><span>امتیاز قابل استفاده</span><div className="club-progress"><i style={{ width: `${progress}%` }} /></div><div className="club-progress-label"><span>سطح {profile?.tier ?? "کلاسیک"}</span><span>{nextLevel ? `${number(nextLevel - points)} امتیاز تا سطح بعد` : "بالاترین سطح عضویت"}</span></div></article><article className="club-wallet-card"><div className="wallet-symbol">◌</div><span>اعتبار کیف پول</span><strong>{money(profile?.walletBalance ?? 0)}</strong><p>اعتبار شما هنگام تکمیل سفارش قابل استفاده است.</p><button onClick={() => { setDestination("wallet"); document.getElementById("rewards")?.scrollIntoView({ behavior: "smooth" }); }}>تبدیل امتیاز به اعتبار ←</button></article><article className="club-member-card"><span className="member-card-label">MEMBER SINCE</span><span className="member-card-logo">ماهور</span><span className="member-card-tier">{profile?.tier ?? "کلاسیک"} · MAHOUR CIRCLE</span><i>✳</i><small>NO. {phone.slice(-4) || "0000"}</small></article></div>

      <section className="club-tiers"><div className="club-section-title compact"><div><p className="eyebrow">با هر خرید، یک قدم جلوتر</p><h2>سطح‌های عضویت</h2></div><span>امتیازها با هر خرید و همراهی شما جمع می‌شوند.</span></div><div className="tier-grid"><article className={profile?.tier === "کلاسیک" ? "tier-card current" : "tier-card"}><span className="tier-number">01 / CLASSIC</span><strong>کلاسیک</strong><p>امتیاز خرید · دسترسی به کالکشن‌های تازه</p><span className="tier-requirement">شروع عضویت</span></article><article className={profile?.tier === "نقره‌ای" ? "tier-card current" : "tier-card"}><span className="tier-number">02 / SILVER</span><strong>نقره‌ای</strong><p>هدیه‌ی تولد · پیشنهادهای اختصاصی · ارسال رایگان</p><span className="tier-requirement">از ۸,۰۰۰ امتیاز</span></article><article className={profile?.tier === "طلایی" ? "tier-card current" : "tier-card"}><span className="tier-number">03 / GOLD</span><strong>طلایی</strong><p>خدمات ویژه · هدیه‌های فصلی · دسترسی زودتر</p><span className="tier-requirement">از ۲۵,۰۰۰ امتیاز</span></article></div></section>

      <section className="club-redeem-section" id="rewards"><div className="club-redeem-copy"><p className="eyebrow eyebrow-light">POINTS, YOUR WAY</p><h2>امتیازها را<br />به انتخاب خودتان خرج کنید.</h2><p>هر ۱,۰۰۰ امتیاز، ۱۰۰,۰۰۰ تومان اعتبار برای خرید بعدی شماست؛ یا آن را به یک کد هدیه‌ی ماهور تبدیل کنید.</p><Link href="/">ادامه‌ی خرید در ماهور <span>←</span></Link></div><div className="club-redeem-form"><h3>تبدیل امتیاز</h3><label>تعداد امتیاز<select value={pointsToRedeem} onChange={(event) => setPointsToRedeem(event.target.value)}>{[1000, 2000, 3000, 5000].map((value) => <option value={value} key={value}>{number(value)} امتیاز · {money(value / 1000 * 100000)}</option>)}</select></label><div className="redeem-destination"><button className={destination === "wallet" ? "selected" : ""} onClick={() => setDestination("wallet")}><span>اعتبار کیف پول</span><small>قابل استفاده در خرید بعدی</small></button><button className={destination === "coupon" ? "selected" : ""} onClick={() => setDestination("coupon")}><span>کد تخفیف</span><small>هدیه‌ای برای سفارش بعدی</small></button></div><button className="button button-light button-full" onClick={() => void redeem()} disabled={!profile || points < Number(pointsToRedeem)}>تبدیل امتیازهای من <span>←</span></button>{reward && <div className="reward-result">{reward.code ? <>کد هدیه‌ی شما: <b>{reward.code}</b></> : <>اعتبار <b>{money(reward.credit ?? 0)}</b> به کیف پول شما اضافه شد.</>}</div>}{message && <small className="redeem-error">{message}</small>}<small className="redeem-note">حداقل ۱,۰۰۰ امتیاز · هر امتیاز معادل ۱۰۰ تومان اعتبار</small></div></section>

      <section className="club-lower-grid"><article className="club-history"><div className="club-section-title compact"><div><p className="eyebrow">POINTS HISTORY</p><h2>رفت‌وآمد امتیازها</h2></div></div>{transactions.length ? <div className="club-transaction-list">{transactions.map((transaction) => <div className="club-transaction" key={transaction.id}><span className={`transaction-mark ${transaction.points < 0 ? "spent" : "earned"}`}>{transaction.points < 0 ? "−" : "+"}</span><div><strong>{transaction.description}</strong><span>{transaction.transactionType} · {new Date(transaction.createdAt).toLocaleDateString("fa-IR")}</span></div><b className={transaction.points < 0 ? "negative" : "positive"}>{transaction.points < 0 ? "−" : "+"}{number(Math.abs(transaction.points))}</b></div>)}</div> : <p className="club-empty-note">هنوز امتیازی ثبت نشده است. با اولین خرید، تاریخچه اینجا شکل می‌گیرد.</p>}</article><article className="club-orders"><div className="club-section-title compact"><div><p className="eyebrow">YOUR ORDERS</p><h2>سفارش‌های من</h2></div></div>{orders.length ? <div className="club-order-list">{orders.map((order) => <div className="club-order-line" key={order.orderCode}><div><strong>{order.orderCode}</strong><span>{new Date(order.createdAt).toLocaleDateString("fa-IR")} · {order.status}</span></div><b>{money(order.total)}</b></div>)}</div> : <div className="club-empty-note">هنوز سفارشی ثبت نشده است.<Link href="/">شروع خرید <span>←</span></Link></div>}<div className="club-favorite-note"><span>♡</span><div><strong>علاقه‌مندی‌ها</strong><small>{number(favoriteCount)} قطعه ذخیره‌شده در مرورگر شما</small></div><Link href="/">دیدن محصولات</Link></div></article></section>

      <div className="club-footer-note"><span>MAHOUR CIRCLE</span><span>هر انتخاب، بخشی از داستان شماست.</span><Link href="/">بازگشت به ماهور ←</Link></div>
    </section>
  </main>;
}
