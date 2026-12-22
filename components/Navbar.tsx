"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signIn, signOut, useSession } from "next-auth/react"
import { useEffect, useState } from "react"

const AUTH_LINKS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Browse", href: "/browse" },
  { label: "Connections", href: "/connections" },
  { label: "Messages", href: "/messages" },
  { label: "Hackathons", href: "/hackathons" },
]

const PUBLIC_LINKS = [
  { label: "Browse", href: "/browse" },
  { label: "Dashboard", href: "/dashboard" },
]

export default function Navbar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const isAuthed = !!session
  const avatar = session?.user?.image
  const [unread, setUnread] = useState(0)
  const [notifications, setNotifications] = useState<{ _id: string; text: string; type: string; readAt?: string }[]>([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  useEffect(() => {
    if (!isAuthed) return
    const load = async () => {
      const response = await fetch("/api/notifications")
      const data = await response.json().catch(() => null)
      if (response.ok && data) { setUnread(data.unreadCount || 0); setNotifications(data.notifications || []) }
    }
    void load()
    const timer = setInterval(() => void load(), 20_000)
    return () => clearInterval(timer)
  }, [isAuthed])

  const markAllRead = async () => {
    const response = await fetch("/api/notifications", { method: "PATCH" })
    if (response.ok) { setUnread(0); setNotifications((items) => items.map((item) => ({ ...item, readAt: new Date().toISOString() }))) }
  }

  const links = isAuthed ? AUTH_LINKS : PUBLIC_LINKS

  return (
    <nav
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "16px 36px",
        borderBottom: "1px solid #1e2236",
      }}
    >
      <Link
        href={isAuthed ? "/dashboard" : "/"}
        style={{
          fontFamily: "Syne, sans-serif",
          fontSize: "20px",
          fontWeight: 900,
          color: "#fff",
          letterSpacing: "-0.5px",
          textDecoration: "none",
        }}
      >
        Dev<span style={{ color: "#a3ff47" }}>Match</span>
      </Link>

      <div style={{ display: "flex", gap: "28px" }}>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`nav-link${pathname === l.href ? " active" : ""}`}
          >
            {l.label}
          </Link>
        ))}
      </div>

      <div style={{ display: "flex", gap: "10px" }}>
        {isAuthed ? (
          <>
          <div style={{ position: "relative" }}>
            <button aria-label={`${unread} unread notifications`} onClick={() => setNotificationsOpen((open) => !open)} style={{ position: "relative", background: "transparent", color: "#fff", border: "1px solid #2a3050", borderRadius: 999, padding: "7px 11px", cursor: "pointer" }}>♢{unread > 0 && <span style={{ position: "absolute", top: -5, right: -5, minWidth: 17, height: 17, borderRadius: 99, background: "#a3ff47", color: "#0f1117", fontSize: 9, fontWeight: 800, display: "grid", placeItems: "center", padding: "0 4px" }}>{unread > 99 ? "99+" : unread}</span>}</button>
            {notificationsOpen && <div style={{ position: "absolute", right: 0, top: 42, width: 300, zIndex: 20, background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 12, boxShadow: "0 12px 35px #0008", padding: 12 }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 4px 9px" }}><strong style={{ fontSize: 12 }}>Notifications</strong><button onClick={() => void markAllRead()} style={{ border: 0, background: "none", color: "#a3ff47", fontSize: 10, cursor: "pointer" }}>Mark all read</button></div>{notifications.length ? notifications.slice(0, 6).map((item) => <Link key={item._id} href={item.type === "message" ? "/messages" : "/connections"} onClick={() => setNotificationsOpen(false)} style={{ display: "block", padding: 9, borderRadius: 8, background: item.readAt ? "transparent" : "#151b2b", color: "#cdd5e3", textDecoration: "none", fontSize: 11, lineHeight: 1.4, marginTop: 4 }}>{item.text}</Link>) : <p style={{ color: "#6b7a99", fontSize: 11, padding: 8 }}>You’re all caught up.</p>}</div>}
          </div>
          {avatar && <img src={avatar} alt="Your GitHub avatar" style={{ width: 32, height: 32, borderRadius: "50%", border: "1px solid #2a3050" }} />}
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            style={{
              background: "transparent",
              border: "1px solid #2a3050",
              color: "#6b7a99",
              padding: "7px 16px",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            Logout
          </button>
          </>
        ) : (
          <>
            <button
              className="btn-ghost"
              onClick={() => signIn("github")}
              style={{
                fontSize: "13px",
                color: "#fff",
                background: "transparent",
                border: "1px solid #2a3050",
                padding: "7px 16px",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              Login
            </button>
            <button
              className="btn-solid"
              onClick={() => signIn("github")}
              style={{
                fontSize: "13px",
                color: "#0f1117",
                background: "#a3ff47",
                border: "none",
                padding: "7px 16px",
                borderRadius: "8px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Sign up
            </button>
          </>
        )}
      </div>
    </nav>
  )
}
