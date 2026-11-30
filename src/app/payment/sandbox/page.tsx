import Link from "next/link";
import SubpageHeader from "@/components/subpage-header";

export const dynamic = "force-dynamic";

type SandboxPageProps = {
  searchParams: Promise<{
    orderCode?: string;
    method?: string;
    amount?: string;
    authority?: string;
  }>;
};

export default async function PaymentSandboxPage({ searchParams }: SandboxPageProps) {
  const params = await searchParams;
  const orderCode = params.orderCode ?? "MH-TEST";
  const method = params.method === "snappay" ? "snappay" : "card";
  const amount = Number(params.amount ?? 0);
  const authority = params.authority ?? "SBX-DEMO";
  const installment = Math.ceil(amount / 4);

  const successUrl = `/api/payments/callback?orderCode=${encodeURIComponent(orderCode)}&method=${method}&authority=${encodeURIComponent(authority)}&status=OK`;
  const cancelUrl = `/api/payments/callback?orderCode=${encodeURIComponent(orderCode)}&method=${method}&authority=${encodeURIComponent(authority)}&status=cancelled`;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "#fff" }}>
      <SubpageHeader />
      <main style={{ width: "min(560px, calc(100% - 32px))", margin: "48px auto", border: "1px solid #e5e4e0", padding: "32px 28px" }}>
        <p className="eyebrow" style={{ marginBottom: 12 }}>
          <span /> شبیه‌ساز درگاه پرداخت (محیط تست)
        </p>
        <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 500 }}>
          {method === "snappay" ? "پرداخت اقساطی اسنپ‌پی (SnappPay)" : "درگاه پرداخت اینترنتی زرین‌پال"}
        </h1>
        <p style={{ margin: "0 0 24px", color: "#6f6d66", fontSize: 12 }}>
          این صفحه برای تست کامل فرآیند پرداخت پیش از اتصال کلیدهای تجاری واقعی طراحی شده است.
        </p>

        <div style={{ borderTop: "1px solid #e5e4e0", borderBottom: "1px solid #e5e4e0", padding: "16px 0", marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: 13 }}>
            <span style={{ color: "#77756e" }}>کد سفارش</span>
            <strong style={{ direction: "ltr" }}>{orderCode}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: 13 }}>
            <span style={{ color: "#77756e" }}>شناسه تراکنش</span>
            <span style={{ direction: "ltr", fontSize: 11 }}>{authority}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}>
            <span style={{ color: "#77756e" }}>مبلغ قابل پرداخت</span>
            <strong>{amount.toLocaleString("fa-IR")} تومان</strong>
          </div>
        </div>

        {method === "snappay" && (
          <div style={{ background: "#f7f6f3", border: "1px solid #e5e4e0", padding: "14px 16px", marginBottom: 22 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <strong style={{ fontSize: 12 }}>برنامه ۴ قسط بدون سود اسنپ‌پی</strong>
              <span style={{ color: "#05a88a", fontWeight: 700, fontSize: 11, direction: "ltr" }}>SnappPay</span>
            </div>
            <p style={{ margin: 0, color: "#66645d", fontSize: 11 }}>
              قسط اول (هم‌اکنون): <strong>{installment.toLocaleString("fa-IR")} تومان</strong> — ۳ قسط بعدی سررسید ماهانه
            </p>
          </div>
        )}

        <div style={{ display: "grid", gap: 10 }}>
          <a href={successUrl} className="button button-dark button-full">
            تأیید و پرداخت موفق
          </a>
          <a href={cancelUrl} className="button button-full" style={{ borderColor: "#d5d4ce", background: "#fff", color: "#353532" }}>
            انصراف و بازگشت
          </a>
          <Link href="/" style={{ textAlign: "center", marginTop: 8, fontSize: 11, color: "#77756e", textDecoration: "underline" }}>
            بازگشت مستقیم به صفحه اصلی
          </Link>
        </div>
      </main>
    </div>
  );
}
