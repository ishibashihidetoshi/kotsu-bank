import Link from "next/link";
import { connection } from "next/server";
import "./globals.css";

export const metadata = { title: "コツバンク（kotsu-bank）", description: "熟練者の判断を聞き出し、残し、使い、測る AI のデモ（架空のデータ）" };

const NAV = [
  ["/interview", "聞き取り"],
  ["/ask", "質問"],
  ["/eval", "評価"],
  ["/about", "このデモについて"],
] as const;

// CSP の nonce を Next.js のスクリプトに付けるため、全ページを毎回描画する（静的に作ると nonce が付かず、スクリプトが止まる）
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="ja">
      <body>
        <header className="site">
          <Link href="/" className="brand">コツバンク</Link>
          <nav aria-label="ページ">
            {NAV.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site">登場する会社・人物・数字はすべて架空です。</footer>
      </body>
    </html>
  );
}
