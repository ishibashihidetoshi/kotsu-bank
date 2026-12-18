import { connection } from "next/server";
import { TabBar } from "@/components/TabBar";
import "./globals.css";

export const metadata = { title: "コツバンク", description: "熟練者の判断を聞き出し、残し、使い、確かめる AI のデモ（架空のデータ）" };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#EFECE6" };

// CSP の nonce を Next.js のスクリプトに付けるため、全ページを毎回描画する（静的に作ると nonce が付かず、スクリプトが止まる）
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="ja">
      <body>
        <div className="blob a" aria-hidden="true" />
        <div className="blob b" aria-hidden="true" />
        <main>{children}</main>
        <TabBar />
      </body>
    </html>
  );
}
