// AI を呼ぶ API に POST する。失敗しても形をそろえて返す（詳細は出さず、リクエストID だけ）
export async function post<T>(url: string, body: object): Promise<T & { error?: string; requestId?: string }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return await r.json();
  } catch {
    return { error: "うまくいきませんでした" } as T & { error: string };
  }
}

export function errorText(r: { error?: string; requestId?: string }) {
  return r.requestId ? `${r.error}（ID: ${r.requestId}）` : r.error;
}
