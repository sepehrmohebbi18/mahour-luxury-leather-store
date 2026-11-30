import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import "./subpages.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-vazir",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ماهور | چرم طبیعی، برای هر روزِ ماندگار",
    template: "%s | ماهور",
  },
  description: "کیف، کفش و اکسسوری چرم طبیعی زنانه؛ طراحی ماندگار با ارسال سراسری و امکان خرید حضوری از شعب ماهور.",
  applicationName: "ماهور",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className={vazirmatn.className}>{children}</body>
    </html>
  );
}
