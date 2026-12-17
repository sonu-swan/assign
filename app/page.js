"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { USERS } from "../lib/users";

export default function Login() {
  const router = useRouter();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const user = USERS.find((x) => x.username === u.trim() && x.password === p);
    if (!user) return setErr("Wrong username or password.");
    localStorage.setItem("user", JSON.stringify(user));
    router.push(user.role === "manager" ? "/manager" : "/employee");
  };

  return (
 
<div className="wrap login-page">
  <h1>Team Reviews</h1>
  <p className="meta">Sign in to continue.</p>

  <form className="card login-card" onSubmit={submit}>
    <label htmlFor="u">Username</label>
    <input
      id="u"
      value={u}
      onChange={(e) => setU(e.target.value)}
      autoFocus
    />

    <label htmlFor="p">Password</label>
    <input
      id="p"
      type="password"
      value={p}
      onChange={(e) => setP(e.target.value)}
    />

    {err && <p className="err">{err}</p>}

    <div style={{ marginTop: 16 }}>
      <button type="submit">Sign in</button>
    </div>
  </form>
</div>

  );
}
