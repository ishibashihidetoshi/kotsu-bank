import { CaseDetail } from "@/components/CaseViews";

export const metadata = { title: "案件メモ | コツバンク" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <div className="stack"><CaseDetail id={(await params).id} /></div>;
}
