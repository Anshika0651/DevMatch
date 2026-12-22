import Link from "next/link"
import LanguageTag from "@/components/LanguageTag"

export interface DevCardUser {
  _id?: string
  username: string
  name?: string
  avatar?: string
  bio?: string
  location?: string
  topLanguages?: string[]
  compatibilityScore: number
  connectionStatus: string | null
  whyThisMatch?: string
}

export default function DevCard({ user, loading = false, onConnect }: { user: DevCardUser; loading?: boolean; onConnect?: () => void }) {
  const status = user.connectionStatus
  return <article className="card-hover" style={{ background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 16, padding: 20, transition: "all .2s" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
      <Link href={`/dev/${encodeURIComponent(user.username)}`} style={{ display: "flex", alignItems: "center", gap: 11, color: "inherit", textDecoration: "none", minWidth: 0 }}>
        <img src={user.avatar || "https://github.com/identicons/devmatch.png"} alt={`${user.username}'s avatar`} style={{ width: 46, height: 46, borderRadius: "50%", border: "1px solid #1e2d47" }} />
        <span><strong style={{ display: "block", color: "#fff", fontSize: 14 }}>{user.name || user.username}</strong><span style={{ color: "#5a6a8a", fontSize: 11 }}>@{user.username}{user.location ? ` · ${user.location}` : ""}</span></span>
      </Link>
      <div style={{ background: user.compatibilityScore >= 70 ? "#0d2b1a" : "#111827", border: "1px solid #1e2d47", borderRadius: 10, padding: "6px 9px", textAlign: "center", flexShrink: 0 }}><strong style={{ color: user.compatibilityScore >= 70 ? "#a3ff47" : "#6b7a99" }}>{user.compatibilityScore}%</strong><div style={{ color: "#5a6a8a", fontSize: 9 }}>match</div></div>
    </div>
    {user.bio && <p style={{ color: "#6b7a99", fontSize: 12, lineHeight: 1.5, margin: "12px 0" }}>{user.bio.length > 120 ? `${user.bio.slice(0, 120)}…` : user.bio}</p>}
    {user.whyThisMatch && <p style={{ color: "#b4a0ff", fontSize: 11, lineHeight: 1.45, margin: "10px 0" }}>✦ {user.whyThisMatch}</p>}
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "14px 0" }}>{user.topLanguages?.map((language, index) => <LanguageTag key={language} language={language} index={index} />)}</div>
    {onConnect && <button onClick={onConnect} disabled={loading || status === "pending" || status === "accepted"} style={{ width: "100%", border: "1px solid #1e2d47", borderRadius: 999, padding: "10px 14px", background: status === "accepted" ? "#0d2b1a" : status === "pending" ? "#111827" : "#a3ff47", color: status === "accepted" ? "#a3ff47" : status === "pending" ? "#6b7a99" : "#0f1117", fontSize: 12, fontWeight: 700, cursor: loading ? "wait" : "pointer" }}>{loading ? "Sending…" : status === "accepted" ? "Connected ✓" : status === "pending" ? "Request pending" : "Connect"}</button>}
  </article>
}
