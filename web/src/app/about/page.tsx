import { EvalTables } from "@/components/EvalTables";

export const metadata = { title: "このデモについて | コツバンク" };

export default function Page() {
  return (
    <div className="stack prose">
      <h1>このデモについて</h1>
      <p>熟練者の判断を「聞き出す・残す・使う・確かめる」AI のデモです。ポートフォリオとして作りました。登場する会社（かもめ工務店）・人物（木村 棟梁、佐々木さん、田中さん、森さん）・地名・金額・年数は、すべて架空です。</p>

      <h2>入力したことの行き先</h2>
      <ul>
        <li>質問は、検索のために Amazon Bedrock（AWS の東京リージョン）の埋め込みモデルに送ります。</li>
        <li>答えを作るために、Anthropic の Claude API に送ります。</li>
        <li>入力も答えも保存しません。ログに残すのは、リクエストID・処理時間・成否だけです。</li>
        <li>回数の上限のため、IP アドレスを秘密の値でハッシュ化したものと回数だけを記録し、24時間以内に消します。</li>
        <li>案件メモ・先輩の確認・棟梁に聞いて作った判断メモは、その端末の中（localStorage）にだけ残り、サーバーには送りません。</li>
        <li>ホームの天気はデモ用の固定の値です。本番では気象庁などの予報を使う想定です。「今日、気をつける判断」は AI を使わず、天気と現場の条件で選んでいます。</li>
        <li>個人情報や会社の情報は入力しないでください。</li>
      </ul>

      <h2>使っている AI</h2>
      <ul>
        <li>若手への答え：Claude Haiku 5.5。50問の評価で、より大きなモデルと正答率がほぼ同じで、費用は約40分の1でした。</li>
        <li>検索：Cohere Embed v4（Amazon Bedrock）。Titan Text Embeddings V2 と比べて、正解のメモを1位に出す割合が高かったためです。</li>
        <li>ベテラン役・メモにまとめる：Claude Haiku 5.5。</li>
        <li>評価の聞き手と採点：Claude Sonnet 5.5（手元で実行。このサイトでは動かしていません）。</li>
      </ul>

      <h2>守っていること</h2>
      <ul>
        <li>Cloudflare Turnstile で人間の確認をしてから AI を呼びます。1人1日20回、全体で1日300回までです。</li>
        <li>AI の答えは決めた形かどうかを確かめ、渡していないメモを根拠にした答えは捨てます。</li>
        <li>プロンプトと採点基準は公開しています。秘密なのは API の鍵だけです。</li>
      </ul>
      <EvalTables />
    </div>
  );
}
