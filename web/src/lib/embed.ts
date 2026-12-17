import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { REGION } from "./region";

const bedrock = new BedrockRuntimeClient({ region: REGION });

async function invoke(modelId: string, body: object): Promise<any> {
  const res = await bedrock.send(new InvokeModelCommand({ modelId, contentType: "application/json", body: JSON.stringify(body) }));
  return JSON.parse(new TextDecoder().decode(res.body));
}

// 埋め込みの窓口。ここだけ差し替えれば、ほかのモデル（他社のものでも）に替えられる
// kind：検索される側（document）か、検索する側（query）か。区別するモデルでは精度が上がる
export type Embedder = {
  id: string;
  embed(texts: string[], kind: "document" | "query"): Promise<number[][]>;
};

const titan: Embedder = {
  id: "titan-v2",
  // Titan は1回に1文だけ。document と query の区別はない
  embed: (texts) => Promise.all(texts.map(async (t) => (await invoke("amazon.titan-embed-text-v2:0", { inputText: t, dimensions: 1024 })).embedding)),
};

const cohere: Embedder = {
  id: "cohere-v4",
  async embed(texts, kind) {
    const out: number[][] = [];
    for (let i = 0; i < texts.length; i += 96) { // 1回に96文まで
      const r = await invoke("cohere.embed-v4:0", {
        texts: texts.slice(i, i + 96),
        input_type: kind === "document" ? "search_document" : "search_query",
        embedding_types: ["float"],
      });
      out.push(...r.embeddings.float);
    }
    return out;
  },
};

export const EMBEDDERS = { [titan.id]: titan, [cohere.id]: cohere } as Record<string, Embedder>;

export function getEmbedder(id: string): Embedder {
  const e = EMBEDDERS[id];
  if (!e) throw new Error(`知らない埋め込み: ${id}`);
  return e;
}
