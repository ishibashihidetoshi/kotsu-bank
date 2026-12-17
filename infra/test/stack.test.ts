import { describe, expect, it } from "vitest";
import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { KotsuBankStack } from "../lib/stack.ts";

const template = Template.fromStack(new KotsuBankStack(new App(), "T", { env: { account: "111111111111", region: "ap-northeast-1" } }));

describe("コンピューティングロールの権限", () => {
  const statements = Object.values(template.findResources("AWS::IAM::Policy"))
    .flatMap((p) => p.Properties.PolicyDocument.Statement as { Action: string | string[]; Resource: unknown }[]);

  it("決めた操作だけを持つ（増えたらテストが落ちる）", () => {
    const actions = statements.flatMap((s) => [s.Action].flat()).sort();
    expect(actions).toEqual(["bedrock:InvokeModel", "dynamodb:GetItem", "dynamodb:UpdateItem", "kms:Decrypt", "ssm:GetParameter"]);
  });

  it("どの権限も Resource が * ではない", () => {
    for (const s of statements) expect(JSON.stringify(s.Resource)).not.toBe('"*"');
  });

  it("Bedrock は東京の埋め込み2種だけ", () => {
    const bedrock = statements.find((s) => s.Action === "bedrock:InvokeModel")!;
    expect(bedrock.Resource).toEqual([
      "arn:aws:bedrock:ap-northeast-1::foundation-model/amazon.titan-embed-text-v2:0",
      "arn:aws:bedrock:ap-northeast-1::foundation-model/cohere.embed-v4:0",
    ]);
  });
});

it("回数テーブルは TTL つき", () => {
  template.hasResourceProperties("AWS::DynamoDB::Table", { TimeToLiveSpecification: { AttributeName: "expiresAt", Enabled: true } });
});

it("スナップショット", () => {
  expect(template.toJSON()).toMatchSnapshot();
});
