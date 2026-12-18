import Link from "next/link";
import { CommentNotice, SenpaiHome } from "@/components/CaseViews";
import { RoleHome } from "@/components/RoleHome";
import { ToryoHome } from "@/components/ToryoHome";
import { memos } from "@/lib/memos";
import { picksFor, TODAY } from "@/lib/today";

function HomeYoung() {
  const picks = picksFor(TODAY);
  const w = TODAY.weather;
  return (
    <>
      <section className="glass card weather" aria-label="今日の天気と現場">
        <svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#5b6f86" strokeWidth="1.6" strokeLinecap="round"><path d="M7 17a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.4A3.5 3.5 0 1 1 17.5 17z" /><path d="M9 20l-1 2M13 20l-1 2M17 20l-1 2" /></svg>
        <div className="grow">
          <p className="temp">{w.min}<small>℃</small> <span>/ {w.max}℃</span></p>
          <p className="muted">{w.text}（{w.rain}%）</p>
        </div>
        <div className="right">
          <p className="lab">今日の現場</p>
          <p className="strong">{TODAY.site.name}</p>
          <p className="muted">{TODAY.site.work}</p>
        </div>
      </section>

      <section className="glass card" aria-labelledby="picks">
        <div className="between"><h2 id="picks" className="lab">今日、気をつける判断</h2><span className="hint">天気と現場の条件から選びました</span></div>
        <ul className="rows">
          {picks.map((p) => (
            <li key={p.id}>
              <Link href={`/ai/memos?id=${p.id}`} className="row">
                <span className="rid">{p.id}</span>
                <span className="grow strong">{p.line}</span>
                <span className={`why ${p.kind}`}>{p.why}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CommentNotice />
    </>
  );
}


export default function Page() {
  return (
    <RoleHome
      greeting={{
        young: { sub: <>{TODAY.date}<span className="wide">おはようございます</span></>, name: TODAY.person },
        senpai: { sub: <>{TODAY.date}<span className="wide">確認待ちの案件メモ</span></>, name: "田中さん" },
        toryo: { sub: <>{TODAY.date}<span className="wide">若手が困っていること</span></>, name: "木村さん" },
      }}
      views={{ young: <HomeYoung />, senpai: <SenpaiHome />, toryo: <ToryoHome weak={memos.filter((m) => /^(不明|—)/.test(m.boundary)).map(({ id, title }) => ({ id, title }))} /> }}
    />
  );
}
