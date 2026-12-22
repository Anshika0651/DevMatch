"use client"

import { useCallback, useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Navbar from "@/components/Navbar"
import DevCard, { type DevCardUser } from "@/components/DevCard"
import LoadingState from "@/components/LoadingState"
import ErrorState from "@/components/ErrorState"
import { loadDevelopers, readJsonResponse } from "@/lib/clientApi"

type Developer = DevCardUser & { compatibility: { total: number; complementarity: number; goalMatch: number; recency: number; reasons: string[] } }
type Result = { users: Developer[]; pages: number; total: number; aiStatus?: string }
const initial: Result = { users: [], pages: 1, total: 0, aiStatus: "disabled" }

export default function Browse() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [result, setResult] = useState(initial)
  const [page, setPage] = useState(1)
  const [goal, setGoal] = useState("")
  const [searchText, setSearchText] = useState("")
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async (pageNumber: number, lookingFor: string, searchQuery: string) => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(pageNumber), limit: "12" })
    if (lookingFor) params.set("lookingFor", lookingFor)
    if (searchQuery) params.set("q", searchQuery)
    try { setResult(await loadDevelopers<Result>(`?${params}`)); setError(null) }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load developers") }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { if (status === "unauthenticated") router.push("/") }, [status, router])
  useEffect(() => { if (session) void refresh(page, goal, query) }, [session, page, goal, query, refresh])
  const connect = async (id: string, message?: string) => {
    setConnecting(id)
    try { await readJsonResponse(await fetch("/api/connections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ toUserId: id, message }) })); setResult((prev) => ({ ...prev, users: prev.users.map((user) => user._id === id ? { ...user, connectionStatus: "pending" } : user) })) }
    catch (e) { setError(e instanceof Error ? e.message : "Could not send connection request") }
    finally { setConnecting(null) }
  }
  if (status === "loading" || loading && !result.users.length && !error) return <LoadingState label="Finding developers…" />
  return <main style={{ background: "#0f1117", minHeight: "100vh", color: "#fff", fontFamily: "Inter, sans-serif" }}><Navbar /><div style={{ maxWidth: 1120, margin: "0 auto", padding: "34px 24px" }}>
    <p style={{ fontSize: 11, color: "#5a6a8a", textTransform: "uppercase", letterSpacing: 2 }}>Discover</p><h1 style={{ fontFamily: "Syne, sans-serif", fontSize: 42, margin: "7px 0" }}>Browse <span style={{ color: "#a3ff47" }}>developers</span></h1><p style={{ fontSize: 14, color: "#6b7a99", marginBottom: 22 }}>People with complementary skills, ranked by fit.</p>
    <form onSubmit={(event) => { event.preventDefault(); setPage(1); setQuery(searchText.trim()) }} style={{ display: "flex", gap: 8, marginBottom: 12 }}><input value={searchText} onChange={(event) => setSearchText(event.target.value)} maxLength={500} placeholder="Search: someone who knows FastAPI and has built RAG apps" style={{ flex: 1, minWidth: 0, background: "#0d1120", color: "#fff", border: "1px solid #1e2d47", borderRadius: 999, padding: "11px 15px", fontSize: 12 }} /><button type="submit" style={pagerStyle}>Search</button>{query && <button type="button" onClick={() => { setSearchText(""); setQuery(""); setPage(1) }} style={{ ...pagerStyle, color: "#6b7a99" }}>Clear</button>}</form>
    <label style={{ display: "flex", alignItems: "center", gap: 10, color: "#6b7a99", fontSize: 12, marginBottom: 12 }}>Collaboration goal <select value={goal} onChange={(event) => { setPage(1); setGoal(event.target.value) }} style={{ background: "#0d1120", color: "#fff", border: "1px solid #1e2d47", borderRadius: 8, padding: "8px 10px" }}><option value="">All goals</option><option value="hackathon">Hackathon teammate</option><option value="side-project">Side project</option><option value="open-source">Open source</option></select></label>
    <p style={{ color: result.aiStatus === "ready" ? "#00d4ff" : "#ff8c42", fontSize: 11, margin: "0 0 14px" }}>{result.aiStatus === "ready" ? query ? "AI semantic search and hybrid matching are active." : "Hybrid semantic matching is active." : result.aiStatus === "disabled" ? "AI is off because OPENAI_API_KEY is not configured. Rule-based compatibility is active." : result.aiStatus === "no-profile-vectors" ? "Profile vectors aren’t ready yet. Rule-based compatibility is active." : "AI search is unavailable right now. Rule-based compatibility is active."}</p>
    {error && <div style={{ marginBottom: 18 }}><ErrorState title="Browse request failed" message={error} onRetry={() => void refresh(page, goal, query)} /></div>}
    {loading ? <LoadingState label="Loading developers…" /> : result.users.length === 0 ? <div style={{ background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 14, padding: 35, color: "#6b7a99" }}>No developers match this filter yet.</div> : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 15 }}>{result.users.map((user) => <DevCard key={user._id} user={user} loading={connecting === user._id} onConnect={() => user._id && void connect(user._id)} />)}</div>}
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, margin: "24px 0", color: "#6b7a99", fontSize: 12 }}><button disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} style={pagerStyle}>← Previous</button><span>Page {page} of {Math.max(1, result.pages)} · {result.total} developers</span><button disabled={page >= result.pages || loading} onClick={() => setPage((value) => value + 1)} style={pagerStyle}>Next →</button></div>
  </div></main>
}

const pagerStyle = { background: "#0d1120", color: "#a3ff47", border: "1px solid #1e2d47", borderRadius: 999, padding: "8px 12px", cursor: "pointer" }
