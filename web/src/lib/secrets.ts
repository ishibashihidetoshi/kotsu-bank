import "server-only";
import { GetParameterCommand, SSMClient } from "@aws-sdk/client-ssm";
import { REGION } from "./config";

const ssm = new SSMClient({ region: REGION });
const cache = new Map<string, Promise<string>>();

type Name = "anthropic-api-key" | "turnstile-secret" | "ip-hash-salt";

// 鍵は SSM からだけ読む。権限は Amplify のコンピューティングロール（固定の鍵なし）
export function secret(name: Name): Promise<string> {
  let p = cache.get(name);
  if (!p) {
    p = ssm
      .send(new GetParameterCommand({ Name: `/kotsu-bank/${name}`, WithDecryption: true }))
      .then((r) => {
        const v = r.Parameter?.Value;
        if (!v) throw new Error(`SSM の値がありません: ${name}`);
        return v;
      });
    p.catch(() => cache.delete(name)); // 失敗は覚えない（次で読み直す）
    cache.set(name, p);
  }
  return p;
}
