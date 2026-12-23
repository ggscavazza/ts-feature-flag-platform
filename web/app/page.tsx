"use client";

import { useEffect, useState } from "react";

interface Flag {
  key: string;
  enabled: boolean;
  rolloutPercentage: number;
}

const API = "http://localhost:3030/api/v1";

export default function Page() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [key, setKey] = useState("");
  const [pct, setPct] = useState(50);

  async function load() {
    const res = await fetch(`${API}/flags`);
    if (res.ok) setFlags((await res.json()) as Flag[]);
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveFlag(e: React.FormEvent) {
    e.preventDefault();
    await fetch(`${API}/flags/${encodeURIComponent(key)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: true, rolloutPercentage: pct }),
    });
    setKey("");
    await load();
  }

  return (
    <main style={{ maxWidth: 820, margin: "40px auto", padding: "0 16px" }}>
      <h1>Feature Flag Console (Next.js PWA)</h1>
      <form onSubmit={saveFlag} style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <input required placeholder="flag-key" value={key} onChange={(e) => setKey(e.target.value)} />
        <input type="number" min={0} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))} />
        <button type="submit">Save Flag</button>
      </form>
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 10 }}>
        {flags.map((f) => (
          <li key={f.key} style={{ padding: 12, background: "#0f172a", borderRadius: 8, border: "1px solid #1e293b" }}>
            <strong>{f.key}</strong> — {f.enabled ? "ON" : "OFF"} ({f.rolloutPercentage}%)
          </li>
        ))}
      </ul>
    </main>
  );
}
