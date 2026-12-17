import rulesJson from "../../../data/rules.json";
import titanJson from "../../../data/embeddings/titan-v2.json";
import cohereJson from "../../../data/embeddings/cohere-v4.json";
import { z } from "zod";
import { Rule } from "./schema";
export { memoText } from "./schema";

// 判断メモ＝隠しルール30件（架空）。DB に置かず、リポジトリの JSON から読む
export const memos = z.array(Rule).parse(rulesJson);

const Vectors = z.object({ model: z.string(), vectors: z.record(z.string(), z.array(z.number())) });
const vectors: Record<string, Record<string, number[]>> = {
  "titan-v2": Vectors.parse(titanJson).vectors,
  "cohere-v4": Vectors.parse(cohereJson).vectors,
};

export const memoVectors = (embedderId: string) => {
  const v = vectors[embedderId];
  if (!v) throw new Error(`埋め込みがありません: ${embedderId}`);
  return v;
};
