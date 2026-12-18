import "server-only";
import { createHmac } from "node:crypto";
import { DynamoDBClient, GetItemCommand, UpdateItemCommand, ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import { REGION } from "./config";

const db = new DynamoDBClient({ region: REGION });

// IP はそのまま保存しない。秘密の値で HMAC にしてから使う
export function hashIp(ip: string, salt: string): string {
  return createHmac("sha256", salt).update(ip).digest("hex");
}

// 日本時間の日付（1日の区切り）
export function dayKey(now: Date): string {
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

// 1つ数える。足したあとの回数を返す。上限に達していたら null。count < limit の条件つきで足すので、同時に来ても超えない
async function take(pk: string, limit: number, expiresAt: number): Promise<number | null> {
  try {
    const r = await db.send(
      new UpdateItemCommand({
        TableName: process.env.RATE_TABLE,
        Key: { pk: { S: pk } },
        UpdateExpression: "ADD #c :one SET expiresAt = if_not_exists(expiresAt, :exp)",
        ConditionExpression: "attribute_not_exists(#c) OR #c < :limit",
        ExpressionAttributeNames: { "#c": "count" },
        ExpressionAttributeValues: { ":one": { N: "1" }, ":limit": { N: String(limit) }, ":exp": { N: String(expiresAt) } },
        ReturnValues: "UPDATED_NEW",
      }),
    );
    return Number(r.Attributes?.count?.N ?? limit);
  } catch (e) {
    if (e instanceof ConditionalCheckFailedException) return null;
    throw e; // DynamoDB の故障は呼び出し側で「止める」に倒す
  }
}

export type Limits = { perIp: number; total: number };

// ponytail: 全体の枠を先に使うので、IP の上限で断られた分も全体に数えられる。全体300回に対して誤差は小さい
// 通れば、その人の今日の残り回数を返す
export async function takeQuota(ipHash: string, limits: Limits, now = new Date()): Promise<{ remaining: number } | "ip" | "total"> {
  const day = dayKey(now);
  const expiresAt = Math.floor(now.getTime() / 1000) + 24 * 3600; // 24時間で自動削除（TTL）
  if ((await take(`total#${day}`, limits.total, expiresAt)) === null) return "total";
  const used = await take(`ip#${day}#${ipHash}`, limits.perIp, expiresAt);
  if (used === null) return "ip";
  return { remaining: Math.max(0, limits.perIp - used) };
}

// 画面に出す「あと n 回」。数えずに読むだけ（読めなければ null で、画面は「1日○回まで」のまま）
export async function remainingToday(ipHash: string, perIp: number, now = new Date()): Promise<number | null> {
  try {
    const r = await db.send(new GetItemCommand({ TableName: process.env.RATE_TABLE, Key: { pk: { S: `ip#${dayKey(now)}#${ipHash}` } } }));
    return Math.max(0, perIp - Number(r.Item?.count?.N ?? 0));
  } catch {
    return null;
  }
}
