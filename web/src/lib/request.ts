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

// ponytail: x-forwarded-for の先頭を使う。偽装できないかは段階1の本番で確かめる
export function clientIp(headers: Headers): string | undefined {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
}
