import "server-only";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

// Turnstile のトークンをサーバー側で検証する。検証できなければ false（止める側に倒す）
export async function verifyTurnstile(
  token: string,
  secretKey: string,
  ip: string | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  if (!token) return false;
  const body = new URLSearchParams({ secret: secretKey, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetchFn(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: unknown; "error-codes"?: unknown };
    if (data.success !== true) console.log(JSON.stringify({ turnstileErrors: data["error-codes"] })); // 原因のコードだけ（秘密ではない）
    return data.success === true;
  } catch {
    return false;
  }
}
