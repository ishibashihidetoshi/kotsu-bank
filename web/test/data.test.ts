import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { Question, Rule } from "@/lib/schema";

const load = (f: string) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), "utf8"));
const rules = z.array(Rule).parse(load("rules.json"));
const questions = z.array(Question).parse(load("questions.json"));

describe("架空データ", () => {
  it("隠しルール30件、問題50問、ID の重複なし", () => {
    expect(rules).toHaveLength(30);
    expect(questions).toHaveLength(50);
    expect(new Set(rules.map((r) => r.id)).size).toBe(30);
    expect(new Set(questions.map((q) => q.id)).size).toBe(50);
  });

  it("問題が指すルールはすべて存在し、全ルールがどれかの問題に出る", () => {
    const ids = new Set(rules.map((r) => r.id));
    const used = new Set(questions.flatMap((q) => q.rule_ids));
    for (const id of used) expect(ids.has(id)).toBe(true);
    expect(used.size).toBe(30);
  });

  it("「記録にない」問題は10問で、ルールを指さない。ほかは必ず指す", () => {
    const none = questions.filter((q) => q.kind === "none");
    expect(none).toHaveLength(10);
    for (const q of questions) expect(q.rule_ids.length === 0).toBe(q.kind === "none");
    for (const q of questions.filter((q) => q.kind === "multi")) expect(q.rule_ids.length).toBeGreaterThan(1);
  });
});
