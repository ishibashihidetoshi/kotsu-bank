import Link from "next/link";

// 上の切り替え（聞く／棟梁の判断メモ など）
export function Seg({ items, current, label }: { items: { href: string; label: React.ReactNode }[]; current: string; label: string }) {
  return (
    <nav className="glass seg" aria-label={label}>
      {items.map((x) => (
        <Link key={x.href} href={x.href} className={x.href === current ? "on" : ""} aria-current={x.href === current ? "page" : undefined}>{x.label}</Link>
      ))}
    </nav>
  );
}
