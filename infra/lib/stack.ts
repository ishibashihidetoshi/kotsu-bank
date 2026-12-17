import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";
import { AttributeType, BillingMode, Table } from "aws-cdk-lib/aws-dynamodb";
import { PolicyStatement, Role, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { Alarm, ComparisonOperator, MathExpression, Metric, TreatMissingData } from "aws-cdk-lib/aws-cloudwatch";
import { SnsAction } from "aws-cdk-lib/aws-cloudwatch-actions";
import { Topic } from "aws-cdk-lib/aws-sns";
import { EmailSubscription } from "aws-cdk-lib/aws-sns-subscriptions";

export const EMBED_MODELS = ["amazon.titan-embed-text-v2:0", "cohere.embed-v4:0"];

export class KotsuBankStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps & { alarmEmail?: string }) {
    super(scope, id, props);

    // 回数制限：IP のハッシュと回数だけ。expiresAt を過ぎたら DynamoDB が自動で消す
    const table = new Table(this, "Rate", {
      tableName: "kotsu-bank-rate",
      partitionKey: { name: "pk", type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "expiresAt",
      removalPolicy: RemovalPolicy.DESTROY, // 中身は1日で消える数字だけなので、消しても困らない
    });

    // Amplify のサーバー側コードが使うロール。固定の鍵は作らない。権限は最小限
    const role = new Role(this, "AmplifyCompute", {
      roleName: "kotsu-bank-amplify-compute",
      assumedBy: new ServicePrincipal("amplify.amazonaws.com"),
      description: "kotsu-bank Next.js server side (Amplify SSR compute role)",
    });
    role.addToPolicy(new PolicyStatement({
      actions: ["bedrock:InvokeModel"],
      resources: EMBED_MODELS.map((m) => `arn:aws:bedrock:${this.region}::foundation-model/${m}`),
    }));
    role.addToPolicy(new PolicyStatement({
      actions: ["ssm:GetParameter"],
      resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/kotsu-bank/*`],
    }));
    // SecureString の復号：SSM 経由で、/kotsu-bank/ の値を開くときだけ
    role.addToPolicy(new PolicyStatement({
      actions: ["kms:Decrypt"],
      resources: [`arn:aws:kms:${this.region}:${this.account}:key/*`],
      conditions: {
        StringEquals: { "kms:ViaService": `ssm.${this.region}.amazonaws.com` },
        StringLike: { "kms:EncryptionContext:PARAMETER_ARN": `arn:aws:ssm:${this.region}:${this.account}:parameter/kotsu-bank/*` },
      },
    }));
    role.addToPolicy(new PolicyStatement({
      actions: ["dynamodb:UpdateItem", "dynamodb:GetItem"],
      resources: [table.tableArn],
    }));

    // Bedrock の呼び出しが1時間に500回を超えたらメール（ふだんは1日300回まで）
    const topic = new Topic(this, "Alarms", { topicName: "kotsu-bank-alarms" });
    if (props.alarmEmail) topic.addSubscription(new EmailSubscription(props.alarmEmail));
    const usingMetrics = Object.fromEntries(
      EMBED_MODELS.map((m, i) => [`m${i}`, new Metric({ namespace: "AWS/Bedrock", metricName: "Invocations", dimensionsMap: { ModelId: m }, statistic: "Sum", period: Duration.hours(1) })]),
    );
    new Alarm(this, "BedrockTooMany", {
      alarmName: "kotsu-bank-bedrock-too-many",
      metric: new MathExpression({ expression: Object.keys(usingMetrics).join("+"), usingMetrics, period: Duration.hours(1), label: "埋め込みの呼び出し回数" }),
      threshold: 500,
      evaluationPeriods: 1,
      comparisonOperator: ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: TreatMissingData.NOT_BREACHING,
    }).addAlarmAction(new SnsAction(topic));

    new CfnOutput(this, "ComputeRoleArn", { value: role.roleArn });
    new CfnOutput(this, "RateTableName", { value: table.tableName });
  }
}
