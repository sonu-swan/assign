"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { askAI } from "../../lib/askAI";
import { EMPLOYEES, DIMS, getUser, avg, monthLabel } from "../../lib/users";

const thisMonth = () => new Date().toISOString().slice(0, 7);

export default function Manager() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [emp, setEmp] = useState(EMPLOYEES[0].id);
  const [month, setMonth] = useState(thisMonth());
  const [scores, setScores] = useState({ output_quality: 0, attendance: 0, teamwork: 0 });
  const [comment, setComment] = useState("");
  const [history, setHistory] = useState([]);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [ai, setAi] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    const u = getUser();
    if (!u || u.role !== "manager") return router.replace("/");
    setMe(u);
  }, [router]);

  const loadHistory = async () => {
    const { data } = await supabase.from("reviews").select("*")
      .eq("employee_id", emp).order("month", { ascending: false });
    setHistory(data || []);
  };
  useEffect(() => { if (me) { loadHistory(); setAi(""); } }, [emp, me]);

  // If a review already exists for this month, load it for editing.
  useEffect(() => {
    const ex = history.find((r) => r.month === month);
    if (ex) {
      setScores({ output_quality: ex.output_quality, attendance: ex.attendance, teamwork: ex.teamwork });
      setComment(ex.comment);
    } else {
      setScores({ output_quality: 0, attendance: 0, teamwork: 0 });
      setComment("");
    }
  }, [history, month]);

  const allScored = DIMS.every((d) => scores[d.key] > 0);
  const empName = EMPLOYEES.find((e) => e.id === emp).name;
  const pastText = history.filter((r) => r.month !== month).slice(0, 3)
    .map((r) => `${r.month}: quality ${r.output_quality}, attendance ${r.attendance}, teamwork ${r.teamwork}. "${r.comment}"`)
    .join("\n") || "No earlier reviews.";
  const scoreText = DIMS.map((d) => `${d.label}: ${scores[d.key]}/5`).join(", ");

  const runAI = async (kind) => {
    if (!allScored) return setMsg({ type: "err", text: "Give all 3 scores first." });
    setBusy(kind); setMsg({ type: "", text: "" }); setAi("");
    const base = `You help a manager write fair reviews. Use very simple English. Employee: ${empName}. Month: ${month}.
This month's scores (1 to 5): ${scoreText}.
Earlier reviews:\n${pastText}\n`;
    const prompt = kind === "draft"
      ? base + `Write a short feedback comment (max 90 words) the manager can edit. Mention one strength, one thing to fix, and one clear next step. Compare with earlier months if there is data. Do not invent facts. Plain text only.`
      : base + `The manager wrote this comment:\n"${comment}"\nList problems in 3 bullets max: (1) is it vague, (2) does it match the scores, (3) is anything unfair or missing an example. If it is good, say "No major issues." Then give a better version in 2 lines.`;
    try {
      const text = await askAI(prompt);
      if (kind === "draft") setComment(text.trim()); else setAi(text);
    } catch (e) { setMsg({ type: "err", text: e.message }); }
    setBusy("");
  };

  const submit = async () => {
    if (!allScored) return setMsg({ type: "err", text: "Give all 3 scores." });
    if (comment.trim().length < 10) return setMsg({ type: "err", text: "Write a comment (at least 10 characters)." });
    setBusy("save");
    const { error } = await supabase.from("reviews").upsert(
      { employee_id: emp, manager_id: me.id, month, ...scores, comment: comment.trim() },
      { onConflict: "employee_id,month" }
    );
    setBusy("");
    if (error) return setMsg({ type: "err", text: error.message });
    setMsg({ type: "ok", text: "Review saved." });
    loadHistory();
  };

  if (!me) return null;
  return (
    <div className="wrap">
      <div className="top">
        <h1>Manager: {me.name}</h1>
        <button className="ghost" onClick={() => { localStorage.removeItem("user"); router.push("/"); }}>Sign out</button>
      </div>

      <div className="card">
        <h2>Score a team member</h2>
        <div className="row">
          <div style={{ flex: 1, minWidth: 180 }}>
            <label htmlFor="emp">Employee</label>
            <select id="emp" value={emp} onChange={(e) => setEmp(e.target.value)}>
              {EMPLOYEES.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <label htmlFor="month">Month</label>
            <input id="month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
        </div>

        {DIMS.map((d) => (
          <div key={d.key}>
            <label>{d.label}</label>
            <div className="scale">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" className={scores[d.key] === n ? "on" : ""}
                  aria-pressed={scores[d.key] === n}
                  onClick={() => setScores({ ...scores, [d.key]: n })}>{n}</button>
              ))}
            </div>
          </div>
        ))}

        <label htmlFor="c">Comment</label>
        <textarea id="c" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write feedback with one real example." />

        <div className="row" style={{ marginTop: 12 }}>
          <button className="ghost" disabled={!!busy} onClick={() => runAI("draft")}>
            {busy === "draft" ? "Drafting…" : "Draft comment with AI"}
          </button>
          <button className="ghost" disabled={!!busy || !comment.trim()} onClick={() => runAI("check")}>
            {busy === "check" ? "Checking…" : "Check my comment"}
          </button>
          <button disabled={!!busy} onClick={submit}>{busy === "save" ? "Saving…" : "Submit review"}</button>
        </div>
        {msg.text && <p className={msg.type}>{msg.text}</p>}
        {ai && <div className="ai">{ai}</div>}
      </div>

      <div className="card">
        <h2>{empName}: past reviews</h2>
        {history.length === 0 && <p className="meta">No reviews yet.</p>}
        {history.map((r) => (
          <p key={r.id} className="meta">
            <b>{monthLabel(r.month)}</b> — average {avg(r)} (Q {r.output_quality}, A {r.attendance}, T {r.teamwork})
          </p>
        ))}
      </div>
    </div>
  );
}
