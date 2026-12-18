"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "ホーム", icon: <path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z" /> },
  { href: "/ai", label: "AI", icon: <><path d="M4 5h16v11H9l-5 4z" /><path d="M12 8l.9 1.8L15 10.5l-2.1.7L12 13l-.9-1.8-2.1-.7 2.1-.7z" fill="currentColor" stroke="none" /></> },
  { href: "/memo", label: "メモ", icon: <path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7" /> },
];

export function TabBar() {
  const path = usePathname();
  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <nav className="glass tabbar" aria-label="タブ">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className={on(t.href) ? "tab on" : "tab"} aria-current={on(t.href) ? "page" : undefined}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">{t.icon}</svg>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
