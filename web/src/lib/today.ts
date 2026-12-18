// 今日の天気と現場（デモ用の固定の値）。本番では気象庁などの予報と、工程表を使う想定
export const TODAY = {
  date: "12月18日（金）",
  weather: { min: 3, max: 9, text: "午後から雨", rain: 60 },
  site: { name: "青木様邸", work: "外壁 上塗り2回目", neighborGapCm: 45 },
  person: "佐々木さん",
} as const;

type Pick = { id: string; line: string; why: string; kind: "cold" | "rain" | "site" };

// 「今日、気をつける判断」：天気と現場の条件に当たる判断メモを選ぶ（AI は使わない。毎回同じ結果になる）
export function picksFor(t: typeof TODAY): Pick[] {
  const out: Pick[] = [];
  if (t.weather.min <= 5) out.push({ id: "R29", line: "冬は塗り重ねの間を1日空ける。急いでも縮めない", why: `${t.weather.min}℃`, kind: "cold" });
  if (t.weather.rain >= 50) out.push({ id: "R28", line: "降水確率50%以上は塗らない。養生と下地に切り替える", why: `雨 ${t.weather.rain}%`, kind: "rain" });
  if (t.site.neighborGapCm < 60) out.push({ id: "R03", line: "隣の塀まで60cm未満。承諾書があるか確かめる", why: t.site.name, kind: "site" });
  return out;
}
