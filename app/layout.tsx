import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "どうぶつマッチ",
  description: "同じどうぶつを3つ集めて消そう！",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
