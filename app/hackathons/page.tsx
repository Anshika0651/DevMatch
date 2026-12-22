"use client"

import { useCallback, useEffect, useState } from "react"
import type { FormEvent } from "react"
import Navbar from "@/components/Navbar"
import ErrorState from "@/components/ErrorState"
import LoadingState from "@/components/LoadingState"
import { readJsonResponse } from "@/lib/clientApi"

type TeamSummary = { _id: string; name: string; description: string; requiredSkills: string[]; owner: { username: string; name?: string }; isMine: boolean }
type Candidate = { _id: string; username: string; name?: string; avatar?: string; bio?: string; matchedSkills: string[]; matchScore: number }
type TeamDetail = { team: TeamSummary; missingSkills: string[]; candidates: Candidate[] }

export default function HackathonsPage() {
  const [teams, setTeams] = useState<TeamSummary[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [detail, setDetail] = useState<TeamDetail | null>(null)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [skills, setSkills] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [inviting, setInviting] = useState<string | null>(null)
  const refresh = useCallback(async () => {
    try { const items = await readJsonResponse<TeamSummary[]>(await fetch("/api/teams")); setTeams(items); if (!selected && items.length) setSelected(items[0]._id); setError(null) }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load teams") }
    finally { setLoading(false) }
  }, [selected])
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    if (!selected) { setDetail(null); return }
    fetch(`/api/teams?teamId=${encodeURIComponent(selected)}`).then((response) => readJsonResponse<TeamDetail>(response)).then(setDetail).catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load candidates"))
  }, [selected])
  const createTeam = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    try {
      const team = await readJsonResponse<TeamSummary>(await fetch("/api/teams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description, requiredSkills: skills.split(",").map((skill) => skill.trim()).filter(Boolean) }) }))
      setName(""); setDescription(""); setSkills(""); await refresh(); setSelected(team._id)
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create team") }
    finally { setSaving(false) }
  }
  const invite = async (candidate: Candidate) => {
    setInviting(candidate._id)
    try {
      await readJsonResponse(await fetch("/api/connections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ toUserId: candidate._id, message: `Invitation: ${detail?.team.name} is looking for ${candidate.matchedSkills.join(", ")}. Interested in joining?` }) }))
      setError(null)
    } catch (e) { setError(e instanceof Error ? e.message : "Could not send invitation") }
    finally { setInviting(null) }
  }
  return <main style={{ minHeight: "100vh", background: "#0f1117", color: "#fff", fontFamily: "Inter, sans-serif" }}><Navbar /><div style={{ maxWidth: 1140, margin: "0 auto", padding: "32px 22px" }}>
    <p style={{ color: "#5a6a8a", textTransform: "uppercase", letterSpacing: 2, fontSize: 11 }}>Build together</p><h1 style={{ fontFamily: "Syne, sans-serif", fontSize: 40, margin: "6px 0" }}>Hackathon teams</h1><p style={{ color: "#6b7a99", fontSize: 13, marginBottom: 22 }}>List the skills you need and discover developers who can fill the gaps.</p>
    {error && <div style={{ marginBottom: 14 }}><ErrorState title="Team update failed" message={error} /></div>}
    <div style={{ display: "grid", gridTemplateColumns: "minmax(260px, 340px) 1fr", gap: 18, alignItems: "start" }}>
      <div><form onSubmit={createTeam} style={{ background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 15, padding: 18 }}><h2 style={{ fontFamily: "Syne, sans-serif", fontSize: 19, marginBottom: 14 }}>Create a team</h2><input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Team name" style={inputStyle} /><textarea maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What are you building?" style={{ ...inputStyle, minHeight: 75, resize: "vertical" }} /><input required value={skills} onChange={(event) => setSkills(event.target.value)} placeholder="Skills needed, comma separated" style={inputStyle} /><button disabled={saving} style={buttonStyle}>{saving ? "Creating…" : "Create team"}</button></form>
        <h2 style={{ fontFamily: "Syne, sans-serif", fontSize: 18, margin: "22px 0 10px" }}>Open teams</h2>{loading ? <LoadingState label="Loading teams…" /> : teams.length ? <div style={{ display: "grid", gap: 8 }}>{teams.map((team) => <button key={team._id} onClick={() => setSelected(team._id)} style={{ textAlign: "left", padding: 13, background: selected === team._id ? "#151b2b" : "#0d1120", color: "#fff", border: `1px solid ${selected === team._id ? "#a3ff47" : "#1e2d47"}`, borderRadius: 12, cursor: "pointer" }}><strong>{team.name}</strong><span style={{ display: "block", color: "#5a6a8a", fontSize: 11, marginTop: 4 }}>by {team.owner.name || team.owner.username}</span></button>)}</div> : <p style={{ color: "#6b7a99", fontSize: 12 }}>No teams yet. Start one above.</p>}</div>
      <section style={{ background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 15, padding: 18, minHeight: 260 }}>{detail ? <><h2 style={{ fontFamily: "Syne, sans-serif", fontSize: 23 }}>{detail.team.name}</h2><p style={{ color: "#6b7a99", fontSize: 12, lineHeight: 1.6, margin: "8px 0 13px" }}>{detail.team.description || "No description yet."}</p><div style={{ color: "#5a6a8a", fontSize: 11, marginBottom: 20 }}>Needs: {detail.missingSkills.join(", ") || "No missing skills"}</div><h3 style={{ fontSize: 13, marginBottom: 10 }}>Best skill fits</h3>{detail.candidates.length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>{detail.candidates.map((candidate) => <article key={candidate._id} style={{ border: "1px solid #1e2d47", borderRadius: 12, padding: 13 }}><div style={{ display: "flex", alignItems: "center", gap: 9 }}><img src={candidate.avatar || ""} alt="" style={{ width: 38, height: 38, borderRadius: "50%" }} /><div><strong style={{ fontSize: 13 }}>{candidate.name || candidate.username}</strong><div style={{ color: "#5a6a8a", fontSize: 10 }}>@{candidate.username}</div></div><strong style={{ marginLeft: "auto", color: "#a3ff47" }}>{candidate.matchScore}%</strong></div>{candidate.bio && <p style={{ color: "#6b7a99", fontSize: 11, lineHeight: 1.5, margin: "10px 0" }}>{candidate.bio}</p>}<p style={{ color: "#00d4ff", fontSize: 11, margin: "8px 0" }}>Fills: {candidate.matchedSkills.join(", ")}</p><button onClick={() => void invite(candidate)} disabled={inviting === candidate._id} style={buttonStyle}>{inviting === candidate._id ? "Inviting…" : "Invite to team"}</button></article>)}</div> : <p style={{ color: "#6b7a99", fontSize: 12 }}>No developers with these skills yet. Try adding more skill names.</p>}</> : <p style={{ color: "#6b7a99", fontSize: 13 }}>{loading ? "Loading team…" : "Choose a team to see its skill gaps and ranked candidates."}</p>}</section>
    </div>
  </div></main>
}

const inputStyle = { width: "100%", boxSizing: "border-box" as const, marginBottom: 9, padding: "10px 12px", border: "1px solid #1e2d47", borderRadius: 9, background: "#111827", color: "#fff", fontSize: 12 }
const buttonStyle = { background: "#a3ff47", color: "#0f1117", border: 0, borderRadius: 999, padding: "9px 14px", fontWeight: 700, cursor: "pointer", fontSize: 12 }
