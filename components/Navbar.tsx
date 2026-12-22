"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signIn, signOut, useSession } from "next-auth/react"

const AUTH_LINKS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Browse", href: "/browse" },
  { label: "Connections", href: "/connections" },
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
