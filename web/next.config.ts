import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"], // シミュレータの確認用（開発中だけ使われる） // 開発中の画面確認で、隅の印が入力欄やタブバーに重ならないように
  // 古い URL は新しい画面へ
  async redirects() {
    return [
      { source: "/interview", destination: "/ai", permanent: true },
      { source: "/ask", destination: "/ai", permanent: true },
      { source: "/eval", destination: "/about", permanent: true },
    ];
  },
  // 判断メモ（../data）を読むため、リポジトリ全体を root にする
  turbopack: { root: path.join(__dirname, "..") },
  outputFileTracingRoot: path.join(__dirname, ".."),
};

export default nextConfig;
