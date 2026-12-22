"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Navbar from "@/components/Navbar"
import { GLOBAL_STYLES } from "@/lib/ui"
import ErrorState from "@/components/ErrorState"
import { loadCurrentUser, readJsonResponse } from "@/lib/clientApi"
import StatCard from "@/components/StatCard"
import LanguageTag from "@/components/LanguageTag"

interface UserData {
  username: string
  name: string
  avatar: string
  bio?: string
  location?: string
  topLanguages: string[]
  lookingFor?: string
  publicRepos: number
  followers: number
  goals?: string
  preferredRoles?: string[]
  availability?: string
  timezone?: string
}

interface MatchUser {
  _id: string
  username: string
  name: string
  avatar: string
  topLanguages: string[]
  compatibilityScore: number
  connectionStatus: string | null
}

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [user, setUser] = useState<UserData | null>(null)
  const [matches, setMatches] = useState<MatchUser[]>([])
  const [connectionCount, setConnectionCount] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [highMatchCount, setHighMatchCount] = useState(0)
  const [lookingFor, setLookingFor] = useState("")
  const [goals, setGoals] = useState("")
  const [preferredRoles, setPreferredRoles] = useState<string[]>([])
  const [availability, setAvailability] = useState("flexible")
  const [timezone, setTimezone] = useState("")
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMessage, setProfileMessage] = useState("")
  const [dbError, setDbError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") router.push("/")
  }, [status, router])

  useEffect(() => {
    if (session) {
      loadCurrentUser<UserData>()
        .then((data) => {
          setUser(data)
          setLookingFor(data.lookingFor || "")
          setGoals(data.goals || "")
          setPreferredRoles(data.preferredRoles || [])
          setAvailability(data.availability || "flexible")
          setTimezone(data.timezone || "")
        })
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : "Could not load your profile."
          setDbError(message.includes("MongoDB") ? message : null)
          setLoadError(message)
        })

      fetch("/api/users")
        .then((response) => readJsonResponse<{ users: MatchUser[]; highMatchCount: number }>(response))
        .then((data) => {
          setMatches(data.users.slice(0, 3))
          setHighMatchCount(data.highMatchCount)
        })

      fetch("/api/connections")
        .then(readJsonResponse)
        .then((data: { accepted?: unknown[]; incoming?: unknown[] }) => {
          setConnectionCount(data.accepted?.length || 0)
          setPendingCount(data.incoming?.length || 0)
        })
    }
  }, [session])

  const updateLookingFor = async (value: string) => {
    setLookingFor(value)
    await fetch("/api/user", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lookingFor: value }),
    })
    const refreshed = await fetch("/api/users").then((response) => readJsonResponse<{ users: MatchUser[] }>(response))
    setMatches(refreshed.users.slice(0, 3))
  }

  const saveProfilePreferences = async () => {
    setProfileSaving(true)
    setProfileMessage("")
    try {
      const data = await readJsonResponse<UserData>(await fetch("/api/user", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goals, preferredRoles, availability, timezone }),
      }))
      setUser(data)
      setProfileMessage("Preferences saved")
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : "Could not save preferences")
    } finally { setProfileSaving(false) }
  }

  if (status === "loading") {
    return (
      <main
        style={{
          background: "#0f1117",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p style={{ color: "#a3ff47", fontFamily: "Inter, sans-serif" }}>
          Loading...
        </p>
      </main>
    )
  }

  if (dbError && !user) {
    return (
      <main
        style={{
          background: "#0f1117",
          minHeight: "100vh",
          fontFamily: "Inter, sans-serif",
        }}
      >
        <style>{GLOBAL_STYLES}</style>
        <Navbar />
        <div style={{ padding: "48px 36px", maxWidth: "560px" }}>
          <h1
            style={{
              fontFamily: "Syne, sans-serif",
              fontSize: "28px",
              fontWeight: 900,
              color: "#fff",
              marginBottom: "12px",
            }}
          >
            Database connection failed
          </h1>
          <p style={{ fontSize: "14px", color: "#9a6a6a", lineHeight: 1.6, marginBottom: "20px" }}>
            {dbError}
          </p>
          <p style={{ fontSize: "13px", color: "#5a6a8a", lineHeight: 1.6 }}>
            Open MongoDB Atlas → your cluster → Connect → copy the connection string →
            update <code style={{ color: "#a3ff47" }}>MONGODB_URI</code> in{" "}
            <code style={{ color: "#a3ff47" }}>.env.local</code>, then restart the dev server.
          </p>
        </div>
      </main>
    )
  }

  if (loadError && !user) return <main style={{ background: "#0f1117", minHeight: "100vh", padding: 36 }}><Navbar /><ErrorState title="Could not load your profile" message={loadError} onRetry={() => { setLoadError(null); setDbError(null); loadCurrentUser<UserData>().then((data) => { setUser(data); setLookingFor(data.lookingFor || "") }).catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Request failed")) }} /></main>

  if (!user) {
    return (
      <main
        style={{
          background: "#0f1117",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p style={{ color: "#a3ff47", fontFamily: "Inter, sans-serif" }}>
          Loading...
        </p>
      </main>
    )
  }

  return (
    <main
      style={{
        background: "#0f1117",
        minHeight: "100vh",
        fontFamily: "Inter, sans-serif",
      }}
    >
      <style>{GLOBAL_STYLES}</style>
      <Navbar />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "280px 1fr",
          minHeight: "calc(100vh - 57px)",
        }}
      >
        <aside
          style={{
            background: "#0d1120",
            borderRight: "1px solid #1e2236",
            padding: "24px 20px",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
          }}
        >
          <div
            style={{
              background: "#111827",
              border: "1px solid #1e2d47",
              borderRadius: "16px",
              padding: "20px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <span
              style={{
                position: "absolute",
                right: "12px",
                top: "8px",
                fontSize: "28px",
                color: "#1e2d47",
                fontWeight: 700,
              }}
            >
              {"{ }"}
            </span>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                marginBottom: "12px",
                overflow: "hidden",
                border: "2px solid #1e2d47",
              }}
            >
              <img
                src={user.avatar}
                alt="avatar"
                style={{ width: "100%", height: "100%" }}
              />
            </div>
            <p
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: "#fff",
                marginBottom: "2px",
              }}
            >
              {user.name || user.username}
            </p>
            <p
              style={{
                fontSize: "12px",
                color: "#5a6a8a",
                marginBottom: "12px",
              }}
            >
              @{user.username}{" "}
              {user.location ? `· ${user.location}` : ""}
            </p>
            {user.bio && (
              <p
                style={{
                  fontSize: "12px",
                  color: "#5a6a8a",
                  marginBottom: "12px",
                  lineHeight: 1.5,
                }}
              >
                {user.bio}
              </p>
            )}
            <div style={{ display: "flex", gap: "12px" }}>
              <div
                style={{
                  background: "#0d1120",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  flex: 1,
                }}
              >
                <div
                  style={{
                    fontSize: "18px",
                    fontWeight: 700,
                    color: "#a3ff47",
                  }}
                >
                  {user.publicRepos}
                </div>
                <div style={{ fontSize: "10px", color: "#5a6a8a" }}>Repos</div>
              </div>
              <div
                style={{
                  background: "#0d1120",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  flex: 1,
                }}
              >
                <div
                  style={{
                    fontSize: "18px",
                    fontWeight: 700,
                    color: "#a3ff47",
                  }}
                >
                  {user.followers}
                </div>
                <div style={{ fontSize: "10px", color: "#5a6a8a" }}>
                  Followers
                </div>
              </div>
            </div>
          </div>

          <div>
            <p
              style={{
                fontSize: "11px",
                color: "#5a6a8a",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "8px",
              }}
            >
              Top languages
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {user.topLanguages?.map((lang, i) => <LanguageTag key={lang} language={lang} index={i} />)}
            </div>
          </div>

          <div
            style={{
              background: "#111827",
              border: "1px solid #1e2d47",
              borderRadius: "12px",
              padding: "14px",
            }}
          >
            <p
              style={{
                fontSize: "12px",
                color: "#5a6a8a",
                marginBottom: "10px",
              }}
            >
              Looking for
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {[
                { value: "hackathon", label: "Hackathon teammate" },
                { value: "side-project", label: "Side project collab" },
                { value: "open-source", label: "Open source contrib" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  className="lf-btn"
                  onClick={() => updateLookingFor(opt.value)}
                  style={{
                    fontSize: "12px",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.2s",
                    background:
                      lookingFor === opt.value ? "#0d2b1a" : "transparent",
                    color:
                      lookingFor === opt.value ? "#a3ff47" : "#5a6a8a",
                    border:
                      lookingFor === opt.value
                        ? "1px solid #1a4a2a"
                        : "1px solid #1e2d47",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ background: "#111827", border: "1px solid #1e2d47", borderRadius: 12, padding: 14 }}>
            <p style={{ color: "#fff", fontSize: 12, fontWeight: 700, marginBottom: 9 }}>Collaboration profile</p>
            <textarea value={goals} onChange={(event) => setGoals(event.target.value)} maxLength={500} placeholder="What would you like to build?" style={{ width: "100%", minHeight: 56, resize: "vertical", boxSizing: "border-box", border: "1px solid #1e2d47", borderRadius: 8, padding: 8, background: "#0d1120", color: "#fff", fontSize: 11 }} />
            <p style={{ color: "#5a6a8a", fontSize: 10, margin: "10px 0 6px" }}>Preferred roles</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>{["Frontend", "Backend", "ML", "Mobile", "DevOps", "Data", "Design"].map((role) => { const selected = preferredRoles.includes(role); return <button key={role} onClick={() => setPreferredRoles((current) => selected ? current.filter((item) => item !== role) : [...current, role])} style={{ background: selected ? "#0d2b1a" : "transparent", color: selected ? "#a3ff47" : "#6b7a99", border: `1px solid ${selected ? "#1a4a2a" : "#1e2d47"}`, borderRadius: 999, padding: "5px 8px", fontSize: 9, cursor: "pointer" }}>{role}</button> })}</div>
            <label style={{ display: "block", color: "#5a6a8a", fontSize: 10, marginTop: 10 }}>Availability<select value={availability} onChange={(event) => setAvailability(event.target.value)} style={{ display: "block", width: "100%", marginTop: 4, padding: 7, color: "#fff", background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 7 }}><option value="flexible">Flexible</option><option value="full-time">Full-time</option><option value="part-time">Part-time</option><option value="weekends">Weekends</option><option value="not-sure">Not sure yet</option></select></label>
            <label style={{ display: "block", color: "#5a6a8a", fontSize: 10, marginTop: 9 }}>Timezone (IANA)<input value={timezone} onChange={(event) => setTimezone(event.target.value)} placeholder="America/Los_Angeles" style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 4, padding: 7, color: "#fff", background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 7, fontSize: 11 }} /></label>
            <button onClick={() => void saveProfilePreferences()} disabled={profileSaving} style={{ width: "100%", marginTop: 10, padding: "8px 10px", background: "#a3ff47", color: "#0f1117", border: 0, borderRadius: 999, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{profileSaving ? "Saving…" : "Save profile"}</button>
            {profileMessage && <p style={{ color: profileMessage === "Preferences saved" ? "#a3ff47" : "#ff8c42", fontSize: 10, marginTop: 7 }}>{profileMessage}</p>}
          </div>
        </aside>

        <div style={{ padding: "32px" }}>
          <p
            style={{
              fontSize: "11px",
              color: "#5a6a8a",
              textTransform: "uppercase",
              letterSpacing: "2px",
              marginBottom: "6px",
            }}
          >
            Welcome back
          </p>
          <h1
            style={{
              fontFamily: "Syne, sans-serif",
              fontSize: "40px",
              fontWeight: 900,
              color: "#fff",
              marginBottom: "4px",
            }}
          >
            Hey,{" "}
            <span style={{ color: "#a3ff47" }}>
              {user.name?.split(" ")[0] || user.username}
            </span>{" "}
            👋
          </h1>
          <p
            style={{
              fontSize: "14px",
              color: "#5a6a8a",
              marginBottom: "32px",
            }}
          >
            Your profile is live. Start finding teammates.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "12px",
              marginBottom: "24px",
            }}
          >
            {[
              { label: "Strong matches", value: highMatchCount },
              { label: "Pending requests", value: pendingCount },
              { label: "Connections", value: connectionCount },
            ].map((stat) => <StatCard key={stat.label} label={stat.label} value={stat.value} />)}
          </div>

          {matches.length > 0 && (
            <div style={{ marginBottom: "24px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "14px",
                }}
              >
                <p
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    color: "#fff",
                  }}
                >
                  Top matches
                </p>
                <Link
                  href="/browse"
                  className="nav-link"
                  style={{ fontSize: "12px" }}
                >
                  View all →
                </Link>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                {matches.slice(0, 3).map((match, i) => (
                  <div
                    key={match._id}
                    className="card-hover"
                    style={{
                      background: "#0d1120",
                      border: "1px solid #1e2d47",
                      borderRadius: "12px",
                      padding: "14px 16px",
                      flex: "1 1 250px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      transition: "all 0.2s",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "#2a3a5c",
                          width: "20px",
                        }}
                      >
                        #{i + 1}
                      </span>
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "50%",
                          overflow: "hidden",
                          border: "2px solid #1e2d47",
                        }}
                      >
                        <img
                          src={match.avatar}
                          alt={match.username}
                          style={{ width: "100%", height: "100%" }}
                        />
                      </div>
                      <div>
                        <p
                          style={{
                            fontSize: "14px",
                            fontWeight: 600,
                            color: "#fff",
                          }}
                        >
                          {match.name || match.username}
                        </p>
                        <div
                          style={{
                            display: "flex",
                            gap: "4px",
                            marginTop: "4px",
                          }}
                        >
                          {match.topLanguages?.slice(0, 3).map((lang, j) => <LanguageTag key={lang} language={lang} index={j} />)}
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        background:
                          match.compatibilityScore >= 70 ? "#0d2b1a" : "#111827",
                        border: `1px solid ${
                          match.compatibilityScore >= 70 ? "#1a4a2a" : "#1e2d47"
                        }`,
                        borderRadius: "10px",
                        padding: "8px 14px",
                        textAlign: "center",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "18px",
                          fontWeight: 700,
                          color:
                            match.compatibilityScore >= 70
                              ? "#a3ff47"
                              : "#6b7a99",
                        }}
                      >
                        {match.compatibilityScore}%
                      </div>
                      <div style={{ fontSize: "9px", color: "#5a6a8a" }}>
                        match
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div
            style={{
              background: "#0d1120",
              border: "1px solid #a3ff47",
              borderRadius: "14px",
              padding: "20px 24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <p
                style={{
                  fontSize: "14px",
                  fontWeight: 700,
                  color: "#fff",
                  marginBottom: "4px",
                }}
              >
                Ready to find your teammate?
              </p>
              <p style={{ fontSize: "12px", color: "#5a6a8a" }}>
                Browse devs matched to your stack and goals
              </p>
            </div>
            <Link
              href="/browse"
              style={{
                background: "#a3ff47",
                color: "#0f1117",
                fontSize: "13px",
                fontWeight: 700,
                padding: "10px 20px",
                borderRadius: "8px",
                border: "none",
                cursor: "pointer",
                whiteSpace: "nowrap",
                textDecoration: "none",
              }}
            >
              Browse matches →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
