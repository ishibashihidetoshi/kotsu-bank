// 一時的：本番でどのヘッダーが届くかを確かめるだけ。IP そのものは返さない。確認後すぐ消す
export async function GET(req: Request) {
  const xff = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const viewer = req.headers.get("cloudfront-viewer-address");
  return Response.json({
    names: [...req.headers.keys()].sort(),
    xffCount: xff.length,
    xffHas203: xff.map((v) => v === "203.0.113.7"),
    viewerSet: !!viewer,
    viewerEqualsXffLast: viewer ? viewer.replace(/:\d+$/, "").replace(/^\[|\]$/g, "") === xff.at(-1) : null,
  });
}
