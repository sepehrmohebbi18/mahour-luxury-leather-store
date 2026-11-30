export type PaymentMethod = "card" | "snappay";

export type PaymentSessionInput = {
  orderCode: string;
  amount: number;
  callbackUrl: string;
  phone: string;
};

export type PaymentSession = {
  redirectUrl: string;
  authority: string;
  mode: "live" | "sandbox";
};

export interface PaymentProviderAdapter {
  createSession(input: PaymentSessionInput): Promise<PaymentSession>;
  verifyPayment(authority: string, amount: number): Promise<{ verified: boolean; referenceId?: string }>;
}

class SandboxPaymentAdapter implements PaymentProviderAdapter {
  constructor(private readonly method: PaymentMethod) {}

  async createSession(input: PaymentSessionInput): Promise<PaymentSession> {
    const authority = `SBX-${this.method.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
    const params = new URLSearchParams({
      orderCode: input.orderCode,
      method: this.method,
      amount: String(input.amount),
      authority,
      callbackUrl: input.callbackUrl,
    });
    return {
      authority,
      redirectUrl: `/payment/sandbox?${params.toString()}`,
      mode: "sandbox",
    };
  }

  async verifyPayment(authority: string): Promise<{ verified: boolean; referenceId?: string }> {
    return {
      verified: authority.startsWith("SBX-"),
      referenceId: `REF-${authority.slice(-6)}`,
    };
  }
}

class ZarinpalAdapter implements PaymentProviderAdapter {
  constructor(private readonly merchantId: string) {}

  async createSession(input: PaymentSessionInput): Promise<PaymentSession> {
    const response = await fetch("https://payment.zarinpal.com/pg/v4/payment/request.json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        merchant_id: this.merchantId,
        amount: input.amount * 10, // Toman to Rial
        callback_url: `${input.callbackUrl}?method=card&orderCode=${encodeURIComponent(input.orderCode)}`,
        description: `پرداخت سفارش ${input.orderCode} فروشگاه ماهور`,
        metadata: { mobile: input.phone },
      }),
    });
    const payload = (await response.json()) as { data?: { code?: number; authority?: string } };
    const authority = payload.data?.authority;
    if (payload.data?.code !== 100 || !authority) {
      throw new Error("ایجاد تراکنش زرین‌پال ناموفق بود.");
    }
    return {
      authority,
      redirectUrl: `https://payment.zarinpal.com/pg/StartPay/${authority}`,
      mode: "live",
    };
  }

  async verifyPayment(authority: string, amount: number): Promise<{ verified: boolean; referenceId?: string }> {
    const response = await fetch("https://payment.zarinpal.com/pg/v4/payment/verify.json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        merchant_id: this.merchantId,
        amount: amount * 10,
        authority,
      }),
    });
    const payload = (await response.json()) as { data?: { code?: number; ref_id?: number } };
    const verified = payload.data?.code === 100 || payload.data?.code === 101;
    return { verified, referenceId: payload.data?.ref_id ? String(payload.data.ref_id) : undefined };
  }
}

class SnappPayAdapter implements PaymentProviderAdapter {
  private readonly baseUrl = process.env.SNAPPAY_BASE_URL || "https://fms-gateway-staging.apps.public.okd4.teh-1.snappcloud.io";

  private async getAccessToken(): Promise<string> {
    const clientId = process.env.SNAPPAY_CLIENT_ID ?? "";
    const clientSecret = process.env.SNAPPAY_CLIENT_SECRET ?? "";
    const username = process.env.SNAPPAY_USERNAME ?? "";
    const password = process.env.SNAPPAY_PASSWORD ?? "";
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const body = new URLSearchParams({ grant_type: "password", scope: "online-merchant", username, password });
    const response = await fetch(`${this.baseUrl}/api/online/v1/oauth/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const payload = (await response.json()) as { access_token?: string };
    if (!payload.access_token) throw new Error("احراز هویت اسنپ‌پی ناموفق بود.");
    return payload.access_token;
  }

  async createSession(input: PaymentSessionInput): Promise<PaymentSession> {
    const token = await this.getAccessToken();
    const response = await fetch(`${this.baseUrl}/api/online/payment/v1/token`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: input.amount * 10,
        mobile: input.phone,
        paymentMethodTypeDto: "INSTALLMENT",
        returnURL: `${input.callbackUrl}?method=snappay&orderCode=${encodeURIComponent(input.orderCode)}`,
        transactionId: input.orderCode,
      }),
    });
    const payload = (await response.json()) as { successful?: boolean; response?: { paymentToken?: string; paymentPageUrl?: string } };
    if (!payload.successful || !payload.response?.paymentPageUrl || !payload.response.paymentToken) {
      throw new Error("درخواست پرداخت اسنپ‌پی ایجاد نشد.");
    }
    return {
      authority: payload.response.paymentToken,
      redirectUrl: payload.response.paymentPageUrl,
      mode: "live",
    };
  }

  async verifyPayment(authority: string): Promise<{ verified: boolean; referenceId?: string }> {
    const token = await this.getAccessToken();
    const response = await fetch(`${this.baseUrl}/api/online/payment/v1/verify`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ paymentToken: authority }),
    });
    const payload = (await response.json()) as { successful?: boolean; response?: { transactionId?: string } };
    return { verified: Boolean(payload.successful), referenceId: payload.response?.transactionId };
  }
}

export function getPaymentAdapter(method: PaymentMethod): PaymentProviderAdapter {
  const demoMode = process.env.PAYMENT_DEMO_MODE === "true";
  if (!demoMode && method === "card" && process.env.ZARINPAL_MERCHANT_ID) {
    return new ZarinpalAdapter(process.env.ZARINPAL_MERCHANT_ID);
  }
  if (!demoMode && method === "snappay" && process.env.SNAPPAY_CLIENT_ID && process.env.SNAPPAY_CLIENT_SECRET) {
    return new SnappPayAdapter();
  }
  return new SandboxPaymentAdapter(method);
}

export function getPaymentProviderStatus() {
  const cardConfigured = Boolean(process.env.ZARINPAL_MERCHANT_ID);
  const snappayConfigured = Boolean(process.env.SNAPPAY_CLIENT_ID && process.env.SNAPPAY_CLIENT_SECRET);
  return {
    card: {
      provider: "زرین‌پال / درگاه شاپرکی",
      configured: cardConfigured,
      adapterReady: true,
      mode: cardConfigured && process.env.PAYMENT_DEMO_MODE !== "true" ? "live" : "sandbox",
    },
    snappay: {
      provider: "اسنپ‌پی",
      configured: snappayConfigured,
      adapterReady: true,
      mode: snappayConfigured && process.env.PAYMENT_DEMO_MODE !== "true" ? "live" : "sandbox",
      installments: 4,
      interestFree: true,
    },
  };
}
