import Link from "next/link";

const STEPS = [
  ["/interview", "聞き出す", "聞き手AI が、ベテラン役AI から「受ける／断る／いくら」の判断を聞き出します。あなたも直接聞いてみられます。"],
  ["/interview", "残す", "聞き出した判断を「条件・判断・理由・境目」のメモにします。形が外れたメモは捨てます。"],
  ["/ask", "使う", "若手の質問に、近いメモを探して根拠つきで答えます。記録にないことは「記録がありません」と答えます。"],
  ["/eval", "測る", "答えの正答率、検索の当たり方、聞き出せたルールの数を、問題を決めて数えています。"],
] as const;

export default function Page() {
  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">かもめ工務店（架空）・塗装の判断</p>
        <h1>引退する棟梁の「勘」を、若手が使える判断メモに</h1>
        <p>木村 棟梁（架空、64歳）は、外壁・屋根の塗装の「受けるか、断るか、いくらか」を40年決めてきました。口ぐせは「見りゃ分かる」。その判断を AI で聞き出し、残し、若手が使えるようにするデモです。</p>
        <div className="row">
          <Link href="/interview" className="button primary">聞き取りを見る</Link>
          <Link href="/ask" className="button">若手として質問する</Link>
        </div>
      </section>
      <ol className="cards">
        {STEPS.map(([href, title, text], i) => (
          <li key={title}>
            <Link href={href}>
              <span className="num">{i + 1}</span>
              <strong>{title}</strong>
              <span>{text}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
