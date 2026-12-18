// 案件メモ・先輩の確認・棟梁の画面の見本データ（すべて架空）。サーバーには何も保存しない
export type Status = "wait" | "comment" | "ok" | "none"; // 確認待ち／コメントあり／確認ずみ／確認を頼んでいない
export type CaseMemo = {
  id: string; caseId: string; date: string; author: string;
  asked?: { q: string; ids: string[] }; judgment: string; did: string;
  status: Status; comment?: string;
};

export const CASES = [
  { id: "aoki", name: "青木様邸", work: "外壁塗装" },
  { id: "minato", name: "港町アパート", work: "屋根" },
  { id: "ekimae", name: "駅前店舗", work: "鉄部塗装" },
] as const;

export const SAMPLE_MEMOS: CaseMemo[] = [
  { id: "c1", caseId: "aoki", date: "12/18", author: "佐々木さん", asked: { q: "2月の工事で10%値引きを頼まれた。どこまで？", ids: ["R19", "R20"] },
    judgment: "閑散期なので8%まで。残り2%は塗料のグレードで調整を提案", did: "見積書を8%引きで出し直し、塗料をシリコンに変える案を添えた", status: "wait" },
  { id: "c2", caseId: "aoki", date: "12/15", author: "佐々木さん", asked: { q: "北側の外壁、2回目はいつ塗る？", ids: ["R29"] },
    judgment: "翌日に回す", did: "指で触ってべたついたので翌朝に塗った", status: "comment",
    comment: "判断は合ってる。\nただ、冬は朝露があるから、塗るのは10時を過ぎてからにしよう。" },
  { id: "c3", caseId: "aoki", date: "12/12", author: "佐々木さん", asked: { q: "隣の塀まで45cm。挨拶だけでいい？", ids: ["R03"] },
    judgment: "60cm未満なので、承諾書をもらう", did: "お隣に説明して、承諾書にサインをもらった", status: "ok" },
  { id: "c4", caseId: "minato", date: "12/18", author: "森さん", asked: { q: "屋根の錆が広い", ids: ["R11"] },
    judgment: "ケレンを2種に上げて、見積もりを出し直す", did: "オーナーに写真を送って説明した", status: "wait" },
  { id: "c5", caseId: "minato", date: "12/16", author: "森さん", asked: { q: "入居者への告知はどうする？", ids: ["R12"] },
    judgment: "オーナーに告知を出してもらう", did: "告知の文を作ってオーナーに渡した", status: "wait" },
  { id: "c6", caseId: "ekimae", date: "12/09", author: "佐々木さん", judgment: "雨の予報なので鉄部のさび止めを1日ずらす", did: "店長に連絡して工程を組み直した", status: "ok" },
  { id: "c7", caseId: "ekimae", date: "12/06", author: "佐々木さん", judgment: "シャッターは営業の後に塗る", did: "夜に塗って翌朝までに乾かした", status: "ok" },
  { id: "c8", caseId: "ekimae", date: "12/04", author: "森さん", judgment: "手すりは2回塗り", did: "下塗りの後、翌日に上塗り", status: "ok" },
  { id: "c9", caseId: "ekimae", date: "12/02", author: "森さん", judgment: "看板の裏は塗らない", did: "見積もりから外した", status: "ok" },
];

// 若手が聞いたのに「記録がありません」だった質問（見本の回数）。この端末で記録がなかった質問も足して数える
export const NO_RECORD_SAMPLE = [
  { q: "太陽光パネルがある屋根の塗装", n: 6 },
  { q: "外壁がサイディングの目地の打ち替え時期", n: 4 },
  { q: "雪の多い年の、春の点検でまず見る所", n: 3 },
];
