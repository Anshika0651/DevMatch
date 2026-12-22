"use client"

import { useCallback, useEffect, useState } from "react"
import Navbar from "@/components/Navbar"
import LoadingState from "@/components/LoadingState"
import ErrorState from "@/components/ErrorState"
import { readJsonResponse } from "@/lib/clientApi"

type Person = { username: string; name?: string; avatar?: string }
type Connection = { _id: string; from: Person; to: Person; other: Person; status: string; message?: string; createdAt: string }
type Lists = { incoming: Connection[]; outgoing: Connection[]; accepted: Connection[]; all: Connection[] }
const EMPTY: Lists = { incoming: [], outgoing: [], accepted: [], all: [] }

export default function ConnectionsPage() {
  const [tab, setTab] = useState<"incoming" | "outgoing" | "accepted">("incoming")
  const [lists, setLists] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => {
    setLoading(true)
    try { setLists(await readJsonResponse<Lists>(await fetch("/api/connections"))); setError(null) }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load connections") }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void refresh() }, [refresh])
  const decide = async (id: string, status: "accepted" | "declined") => {
    try { await readJsonResponse(await fetch(`/api/connections/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) })); await refresh() }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update request") }
  }
  const items = lists[tab]
  return <main style={{ minHeight: "100vh", background: "#0f1117", color: "#fff", fontFamily: "Inter, sans-serif" }}><Navbar /><div style={{ maxWidth: 900, margin: "0 auto", padding: "36px 24px" }}>
    <p style={{ color: "#5a6a8a", textTransform: "uppercase", letterSpacing: 2, fontSize: 11 }}>Your network</p><h1 style={{ fontFamily: "Syne, sans-serif", fontSize: 40, margin: "8px 0 24px" }}>Connections</h1>
    <div style={{ display: "flex", gap: 8, marginBottom: 22, flexWrap: "wrap" }}>{(["incoming", "outgoing", "accepted"] as const).map((key) => <button key={key} onClick={() => setTab(key)} style={{ background: tab === key ? "#a3ff47" : "#0d1120", color: tab === key ? "#0f1117" : "#6b7a99", border: "1px solid #1e2d47", borderRadius: 999, padding: "9px 15px", fontWeight: 700, cursor: "pointer" }}>{key === "incoming" ? "Incoming" : key === "outgoing" ? "Sent" : "Connected"} · {lists[key].length}</button>)}</div>
    {loading ? <LoadingState label="Loading connections…" /> : error ? <ErrorState title="Connections unavailable" message={error} onRetry={() => void refresh()} /> : items.length === 0 ? <div style={{ padding: 28, background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 14, color: "#6b7a99" }}>Nothing here yet. Browse developers to find your next teammate.</div> : <div style={{ display: "grid", gap: 12 }}>{items.map((item) => { const person = item.other; return <article key={item._id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap", padding: 16, background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 14 }}><div style={{ display: "flex", alignItems: "center", gap: 12 }}><img src={person.avatar || ""} alt="" style={{ width: 44, height: 44, borderRadius: "50%" }} /><div><a href={`/dev/${encodeURIComponent(person.username)}`} style={{ color: "#fff", fontWeight: 700, textDecoration: "none" }}>{person.name || person.username}</a><p style={{ color: "#5a6a8a", fontSize: 12, marginTop: 3 }}>@{person.username}{item.message ? ` · ${item.message}` : ""}</p></div></div>{tab === "incoming" ? <div style={{ display: "flex", gap: 8 }}><button onClick={() => void decide(item._id, "accepted")} style={{ border: 0, background: "#a3ff47", borderRadius: 999, padding: "8px 13px", fontWeight: 700, cursor: "pointer" }}>Accept</button><button onClick={() => void decide(item._id, "declined")} style={{ border: "1px solid #2a3050", color: "#6b7a99", background: "transparent", borderRadius: 999, padding: "8px 13px", cursor: "pointer" }}>Decline</button></div> : <span style={{ color: tab === "accepted" ? "#a3ff47" : "#6b7a99", fontSize: 12 }}>{tab === "accepted" ? "Connected ✓" : "Request sent"}</span>}</article> })}</div>}
  </div></main>
}
