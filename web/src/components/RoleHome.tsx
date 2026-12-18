"use client";
import { useEffect, useState } from "react";
import { IntroSheet } from "./IntroSheet";
import { getRole, setRole, type Role } from "./store";

const ROLES: [Role, string][] = [["young", "若手"], ["senpai", "先輩"], ["toryo", "棟梁"]];

// 立場の切り替え（デモ用）。選んだ立場はその端末にだけ覚える
export function RoleHome({ views, greeting }: { views: Record<Role, React.ReactNode>; greeting: Record<Role, { sub: React.ReactNode; name: string }> }) {
  const [role, set] = useState<Role>("young");
  useEffect(() => { set(getRole()); }, []);
  const choose = (r: Role) => { set(r); setRole(r); };
  return (
    <div className="stack">
      <div className="head">
        <div>
          <p className="sub">{greeting[role].sub}</p>
          <h1>{greeting[role].name}</h1>
        </div>
        <div className="head-right">
          <IntroSheet />
          <div className="glass seg dark" role="radiogroup" aria-label="立場の切り替え（デモ用）">
          {ROLES.map(([r, label]) => (
            <button key={r} type="button" role="radio" aria-checked={role === r} className={role === r ? "on" : ""} onClick={() => choose(r)}>{label}</button>
          ))}
          </div>
        </div>
      </div>
      {views[role]}
    </div>
  );
}
