import { CaseList } from "@/components/CaseViews";

export const metadata = { title: "案件メモ | コツバンク" };

export default function Page() {
  return (
    <div className="stack">
      <div className="head"><div><p className="sub">自分の判断を残して、先輩に確かめる</p><h1 className="big">案件メモ</h1></div></div>
      <CaseList />
    </div>
  );
}
