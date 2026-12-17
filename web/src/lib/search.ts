// 向きの近さ（コサイン類似度）。1 に近いほど意味が近い
export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

// ponytail: 30件なので全件と比べる。数千件を超えたらベクトル用の検索（OpenSearch など）を考える
export function topK(query: number[], vectors: Record<string, number[]>, k = 3): { id: string; score: number }[] {
  return Object.entries(vectors)
    .map(([id, v]) => ({ id, score: cosine(query, v) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
