import { App } from "aws-cdk-lib";
import { KotsuBankStack } from "../lib/stack.ts";

const app = new App();
new KotsuBankStack(app, "KotsuBank", {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: "ap-northeast-1" },
  // アラームの通知先。メールアドレスはリポジトリに書かず、デプロイ時に環境変数で渡す
  alarmEmail: process.env.ALARM_EMAIL,
});
