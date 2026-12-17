import "server-only";
import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { REGION } from "./config";

const bedrock = new BedrockRuntimeClient({ region: REGION });

// 段階1では疎通の確認だけ。段階3で「差し替えられる窓口」にする
export async function embedTitan(text: string): Promise<number[]> {
  const res = await bedrock.send(
    new InvokeModelCommand({
      modelId: "amazon.titan-embed-text-v2:0",
      contentType: "application/json",
      body: JSON.stringify({ inputText: text, dimensions: 1024 }),
    }),
  );
  return JSON.parse(new TextDecoder().decode(res.body)).embedding;
}
