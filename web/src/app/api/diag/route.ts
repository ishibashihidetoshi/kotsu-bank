// 一時的：本番でどのヘッダーが届くかを確かめるだけ。IP そのものは返さない。確認後すぐ消す
export async function GET(req: Request) {
  const xff = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const viewer = (req.headers.get("cloudfront-viewer-address") ?? "").replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
  return Response.json({ xffCount: xff.length, viewerIndexInXff: xff.indexOf(viewer), viewerIs203: viewer === "203.0.113.7" });
}
