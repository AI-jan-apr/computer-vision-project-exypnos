import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

/**
 * Root layout is required by the Next.js App Router (fonts, RTL, global styles).
 * Not listed in the MVP file plan but mandatory for a runnable app.
 */
const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "منصة الكيمياء التفاعلية",
  description: "دروس كيمياء ثلاثية الأبعاد مع دعم الإيماءات",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
