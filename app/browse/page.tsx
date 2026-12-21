"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Navbar from "@/components/Navbar"
import { GLOBAL_STYLES, LANG_COLORS } from "@/lib/ui"
import ErrorState from "@/components/ErrorState"
import { loadDevelopers, readJsonResponse } from "@/lib/clientApi"

interface DevUser {
  _id: string
  username: string
  name: string
  avatar: string
  bio?: string
  location?: string
  topLanguages: string[]
  lookingFor?: string
  compatibilityScore: number
  connectionStatus: string | null
}

const LOOKING_FOR_LABELS: Record<string, string> = {
  hackathon: "Hackathon teammate",
  "side-project": "Side project collab",
  "open-source": "Open source contrib",
}

export default function Browse() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [users, setUsers] = useState<DevUser[]>([])
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [connectError, setConnectError] = useState<string | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") router.push("/")
  }, [status, router])

  useEffect(() => {
    if (session) {
      loadDevelopers<DevUser[]>()
        .then((data) => {
          setUsers(Array.isArray(data) ? data : [])
          setLoading(false)
        })
        .catch((error: unknown) => {
          setError(error instanceof Error ? error.message : "Could not reach the server.")
          setLoading(false)
        })
    }
  }, [session])

  const handleConnect = async (userId: string) => {
    setConnecting(userId)
    setConnectError(null)
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId: userId }),
      })

      const data = await res.json().catch(() => ({}))

      if (res.ok || res.status === 409) {
        setUsers((prev) =>
          prev.map((u) =>
            u._id === userId
              ? { ...u, connectionStatus: u.connectionStatus || "pending" }
              : u
          )
        )
      } else {
        setConnectError(data.details || data.error || "Connection request failed")
      }
    } catch {
      setConnectError("Could not reach the server")
    } finally {
      setConnecting(null)
    }
  }

  if (status === "loading" || loading) {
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

      <div style={{ padding: "32px 36px" }}>
        <p
          style={{
            fontSize: "11px",
            color: "#5a6a8a",
            textTransform: "uppercase",
            letterSpacing: "2px",
            marginBottom: "6px",
          }}
        >
          Discover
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
          Browse <span style={{ color: "#a3ff47" }}>developers</span>
        </h1>
        <p style={{ fontSize: "14px", color: "#5a6a8a", marginBottom: "32px" }}>
          Developers matched to your stack and goals, ranked by compatibility.
        </p>

        {(error || connectError) && (
          <div
            style={{
              background: "#2a1010",
              border: "1px solid #5a2020",
              borderRadius: "12px",
              padding: "14px 18px",
              marginBottom: "24px",
            }}
          >
            <p style={{ fontSize: "13px", fontWeight: 600, color: "#ff6b6b", marginBottom: "4px" }}>
              {error ? "Failed to load developers" : "Connection failed"}
            </p>
            <p style={{ fontSize: "12px", color: "#9a6a6a", lineHeight: 1.5 }}>
              {error || connectError}
            </p>
          </div>
        )}

        {error ? <ErrorState title="Could not load developers" message={error} onRetry={() => { setLoading(true); setError(null); loadDevelopers<DevUser[]>().then((items) => setUsers(Array.isArray(items) ? items : [])).catch((e: unknown) => setError(e instanceof Error ? e.message : "Request failed")).finally(() => setLoading(false)) }} /> : users.length === 0 ? (
          <div
            style={{
              background: "#0d1120",
              border: "1px solid #1e2d47",
              borderRadius: "14px",
              padding: "48px",
              textAlign: "center",
            }}
          >
            <p style={{ fontSize: "16px", color: "#fff", marginBottom: "8px" }}>
              No matches yet
            </p>
            <p style={{ fontSize: "13px", color: "#5a6a8a" }}>
              Set your &quot;Looking for&quot; preference on the dashboard, or check
              back as more devs join.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: "16px",
            }}
          >
            {users.map((user) => (
              <div
                key={user._id}
                className="card-hover"
                style={{
                  background: "#0d1120",
                  border: "1px solid #1e2d47",
                  borderRadius: "16px",
                  padding: "20px",
                  transition: "all 0.2s",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    marginBottom: "14px",
                  }}
                >
                  <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "50%",
                        overflow: "hidden",
                        border: "2px solid #1e2d47",
                        flexShrink: 0,
                      }}
                    >
                      <img
                        src={user.avatar}
                        alt={user.username}
                        style={{ width: "100%", height: "100%" }}
                      />
                    </div>
                    <div>
                      <p
                        style={{
                          fontSize: "15px",
                          fontWeight: 700,
                          color: "#fff",
                          marginBottom: "2px",
                        }}
                      >
                        {user.name || user.username}
                      </p>
                      <p style={{ fontSize: "12px", color: "#5a6a8a" }}>
                        @{user.username}
                        {user.location ? ` · ${user.location}` : ""}
                      </p>
                    </div>
                  </div>
                  <div
                    style={{
                      background:
                        user.compatibilityScore >= 70
                          ? "#0d2b1a"
                          : user.compatibilityScore >= 40
                            ? "#1a2236"
                            : "#111827",
                      border: `1px solid ${
                        user.compatibilityScore >= 70 ? "#1a4a2a" : "#1e2d47"
                      }`,
                      borderRadius: "10px",
                      padding: "6px 10px",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "16px",
                        fontWeight: 700,
                        color:
                          user.compatibilityScore >= 70 ? "#a3ff47" : "#6b7a99",
                      }}
                    >
                      {user.compatibilityScore}%
                    </div>
                    <div style={{ fontSize: "9px", color: "#5a6a8a" }}>match</div>
                  </div>
                </div>

                {user.bio && (
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#5a6a8a",
                      lineHeight: 1.5,
                      marginBottom: "12px",
                    }}
                  >
                    {user.bio.length > 120
                      ? user.bio.slice(0, 120) + "..."
                      : user.bio}
                  </p>
                )}

                {user.lookingFor && (
                  <p
                    style={{
                      fontSize: "11px",
                      color: "#6b7a99",
                      marginBottom: "10px",
                    }}
                  >
                    Looking for:{" "}
                    <span style={{ color: "#a3ff47" }}>
                      {LOOKING_FOR_LABELS[user.lookingFor] || user.lookingFor}
                    </span>
                  </p>
                )}

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "6px",
                    marginBottom: "16px",
                  }}
                >
                  {user.topLanguages?.map((lang, i) => {
                    const c = LANG_COLORS[i % LANG_COLORS.length]
                    return (
                      <span
                        key={lang}
                        style={{
                          fontSize: "11px",
                          padding: "4px 10px",
                          borderRadius: "20px",
                          fontWeight: 600,
                          background: c.bg,
                          color: c.color,
                          border: `1px solid ${c.border}`,
                        }}
                      >
                        {lang}
                      </span>
                    )
                  })}
                </div>

                <ConnectButton
                  status={user.connectionStatus}
                  loading={connecting === user._id}
                  onConnect={() => handleConnect(user._id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}

function ConnectButton({
  status,
  loading,
  onConnect,
}: {
  status: string | null
  loading: boolean
  onConnect: () => void
}) {
  if (status === "accepted") {
    return (
      <button
        disabled
        style={{
          width: "100%",
          background: "#0d2b1a",
          color: "#a3ff47",
          fontSize: "13px",
          fontWeight: 600,
          padding: "10px",
          borderRadius: "8px",
          border: "1px solid #1a4a2a",
          cursor: "default",
        }}
      >
        Connected ✓
      </button>
    )
  }

  if (status === "pending") {
    return (
      <button
        disabled
        style={{
          width: "100%",
          background: "#111827",
          color: "#6b7a99",
          fontSize: "13px",
          fontWeight: 600,
          padding: "10px",
          borderRadius: "8px",
          border: "1px solid #1e2d47",
          cursor: "default",
        }}
      >
        Request sent
      </button>
    )
  }

  return (
    <button
      className="connect-btn"
      onClick={onConnect}
      disabled={loading}
      style={{
        width: "100%",
        background: "#a3ff47",
        color: "#0f1117",
        fontSize: "13px",
        fontWeight: 700,
        padding: "10px",
        borderRadius: "8px",
        border: "none",
        cursor: loading ? "wait" : "pointer",
        opacity: loading ? 0.7 : 1,
      }}
    >
      {loading ? "Sending..." : "Connect"}
    </button>
  )
}
