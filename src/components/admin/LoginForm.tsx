"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) return router.refresh();
      setError((await res.json()).error || "ההתחברות נכשלה");
    } catch {
      setError("אין חיבור לשרת");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-5 p-7">
        <div className="text-center">
          <div className="text-4xl">🔐</div>
          <h1 className="mt-2 text-2xl font-extrabold">כניסה לניהול האירוע</h1>
          <p className="mt-1 text-sm text-slate-500">הזינו את סיסמת המארגן</p>
        </div>
        <div>
          <label htmlFor="pw" className="label">סיסמה</label>
          <input id="pw" type="password" className="input" autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}
        <button className="btn-primary w-full" disabled={busy || !password}>{busy ? "מתחבר…" : "כניסה"}</button>
        <a href="/" className="block text-center text-sm text-slate-500 hover:underline">חזרה לדף האורחים</a>
      </form>
    </main>
  );
}
