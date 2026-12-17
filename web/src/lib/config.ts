import "server-only";
import { z } from "zod";

// 秘密でない設定値だけ。足りなければ起動（最初の呼び出し）で失敗させる
const schema = z.object({
  DEMO_ENABLED: z.enum(["true", "false"]).transform((v) => v === "true"),
  RATE_TABLE: z.string().min(1),
  DAILY_LIMIT_PER_IP: z.coerce.number().int().positive().default(20),
  DAILY_LIMIT_TOTAL: z.coerce.number().int().positive().default(300),
  EMBED_MODEL: z.enum(["titan-v2", "cohere-v4"]).default("titan-v2"),
  SEARCH_K: z.coerce.number().int().min(1).max(10).default(3),
  ANSWER_MODEL: z.string().min(1).default("claude-haiku-5-5"),
});

export type Config = z.infer<typeof schema>;

export function parseConfig(env: Record<string, string | undefined>): Config {
  return schema.parse(env);
}

export const config = () => parseConfig(process.env);

export { REGION } from "./region";
