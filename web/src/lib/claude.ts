import "server-only";
import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | undefined;

export function claude(apiKey: string): Anthropic {
  client ??= new Anthropic({ apiKey, maxRetries: 1, timeout: 60_000 });
  return client;
}
