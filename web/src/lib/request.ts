import "server-only";

// ほかのサイトからの呼び出しを断る（Origin が自分のホストと同じときだけ通す）
export function sameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

// 訪問者の IP。x-forwarded-for の先頭は訪問者が偽装できる（本番で確認済み）ので使わない。
// CloudFront が付ける cloudfront-viewer-address（"IP:ポート"）は上書きできなかった。手元の開発だけ x-forwarded-for を使う
export function clientIp(headers: Headers, dev = process.env.NODE_ENV !== "production"): string | undefined {
  const viewer = headers.get("cloudfront-viewer-address");
  if (viewer) return viewer.replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
  return dev ? headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined : undefined;
}
