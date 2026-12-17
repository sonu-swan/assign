"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { askAI } from "../../lib/askAI";
import { DIMS, getUser, avg, monthLabel, nameOf } from "../../lib/users";

export default function Employee() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ai, setAi] = useState("");
  const [aiErr, setAiErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const u = getUser();
    if (!u || u.role !== "employee") return router.replace("/");
    setMe(u);
    supabase.from("reviews").select("*").eq("employee_id", u.id)
      .order("month", { ascending: false })
      .then(({ data }) => { setRows(data || []); setLoading(false); });
  }, [router]);

  const explain = async () => {
    setBusy(true); setAi(""); setAiErr("");
    const hist = [...rows].reverse().map((r) =>
      `${r.month}: quality ${r.output_quality}, attendance ${r.attendance}, teamwork ${r.teamwork}. Manager said: "${r.comment}"`).join("\n");
    const prompt = `You are a coach for an employee. Use very simple English, no jargon.
Here is their review history (oldest first):\n${hist}
Reply in this format:
- Trend: one line (getting better, worse, or flat, and in which area)
- Top strength: one line
- Biggest gap: one line
- Next 30 days: 3 specific actions
Use only the data given. Do not invent facts.`;
    try { setAi(await askAI(prompt)); } catch (e) { setAiErr(e.message); }
    setBusy(false);
  };

  if (!me) return null;
  const mean = (k) => rows.length ? (rows.reduce((s, r) => s + r[k], 0) / rows.length).toFixed(1) : "–";

  return (
    <div className="wrap">
      <div className="top">
        <h1>Hi, {me.name}</h1>
        <button className="ghost" onClick={() => { localStorage.removeItem("user"); router.push("/"); }}>Sign out</button>
      </div>

      <div className="card">
        <h2>Your averages</h2>
        <div className="stats">
          {DIMS.map((d) => <div className="stat" key={d.key}><b>{mean(d.key)}</b>{d.label}</div>)}
        </div>
        <div style={{ marginTop: 14 }}>
          <button className="ghost" disabled={busy || rows.length === 0} onClick={explain}>
            {busy ? "Thinking…" : "Explain my progress with AI"}
          </button>
          {aiErr && <p className="err">{aiErr}</p>}
          {ai && <div className="ai">{ai}</div>}
        </div>
      </div>

      <div className="card">
        <h2>Your timeline</h2>
        {loading && <p className="meta">Loading…</p>}
        {!loading && rows.length === 0 && <p className="meta">No reviews yet. Your manager's reviews will show here.</p>}
        <div className="timeline">
          {rows.map((r) => (
            <div className="item" key={r.id}>
              <h3 style={{ margin: 0 }}>{monthLabel(r.month)} — {avg(r)} / 5</h3>
              <div className="pills">
                {DIMS.map((d) => <span className="pill" key={d.key}>{d.label}: {r[d.key]}</span>)}
              </div>
              <p style={{ margin: "6px 0" }}>{r.comment}</p>
              <span className="meta">by {nameOf(r.manager_id)} on {new Date(r.created_at).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
