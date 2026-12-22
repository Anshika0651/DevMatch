"use client"

import { useCallback, useEffect, useState } from "react"
import type { FormEvent } from "react"
import Navbar from "@/components/Navbar"
import ErrorState from "@/components/ErrorState"
import LoadingState from "@/components/LoadingState"
import { readJsonResponse } from "@/lib/clientApi"

type Peer = { username: string; name?: string; avatar?: string }
type Conversation = { _id: string; other: Peer; latestMessage: { body: string; createdAt: string } | null }
type ThreadMessage = { _id: string; body: string; createdAt: string; sender: { username: string; name?: string; avatar?: string } }

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [messages, setMessages] = useState<ThreadMessage[]>([])
  const [body, setBody] = useState("")
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const refreshConversations = useCallback(async () => {
    try {
      const items = await readJsonResponse<Conversation[]>(await fetch("/api/messages"))
      setConversations(items)
      if (!selected && items.length) setSelected(items[0]._id)
      setError(null)
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load conversations") }
    finally { setLoading(false) }
  }, [selected])
  const refreshThread = useCallback(async (id: string) => {
    try { setMessages(await readJsonResponse<ThreadMessage[]>(await fetch(`/api/messages/${id}`))) }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load messages") }
  }, [])
  useEffect(() => { void refreshConversations(); const timer = setInterval(() => void refreshConversations(), 8000); return () => clearInterval(timer) }, [refreshConversations])
  useEffect(() => {
    if (!selected) return
    void refreshThread(selected)
    const timer = setInterval(() => void refreshThread(selected), 4000)
    return () => clearInterval(timer)
  }, [selected, refreshThread])
  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (!selected || !body.trim()) return
    setSending(true)
    try {
      await readJsonResponse(await fetch(`/api/messages/${selected}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) }))
      setBody("")
      await refreshThread(selected)
      await refreshConversations()
    } catch (e) { setError(e instanceof Error ? e.message : "Could not send message") }
    finally { setSending(false) }
  }
  const active = conversations.find((item) => item._id === selected)
  return <main style={{ minHeight: "100vh", background: "#0f1117", color: "#fff", fontFamily: "Inter, sans-serif" }}><Navbar /><div style={{ maxWidth: 1120, margin: "0 auto", padding: "30px 22px" }}>
    <h1 style={{ fontFamily: "Syne, sans-serif", fontSize: 38, marginBottom: 5 }}>Messages</h1><p style={{ color: "#6b7a99", fontSize: 13, marginBottom: 20 }}>Chat with developers you’ve connected with.</p>
    {error && <div style={{ marginBottom: 12 }}><ErrorState title="Message update failed" message={error} /></div>}
    {loading ? <LoadingState label="Loading conversations…" /> : conversations.length === 0 ? <div style={{ background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 14, padding: 24, color: "#6b7a99" }}>Messages are available after a connection request is accepted. Visit <a href="/connections" style={{ color: "#a3ff47" }}>Connections</a> to see your network.</div> : <div style={{ minHeight: 560, display: "grid", gridTemplateColumns: "minmax(220px, 300px) 1fr", background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 16, overflow: "hidden" }}>
      <aside style={{ borderRight: "1px solid #1e2236" }}>{conversations.map((conversation) => <button key={conversation._id} onClick={() => setSelected(conversation._id)} style={{ display: "flex", width: "100%", textAlign: "left", gap: 10, padding: 14, background: selected === conversation._id ? "#151b2b" : "transparent", color: "#fff", border: 0, borderBottom: "1px solid #1e2236", cursor: "pointer" }}><img src={conversation.other.avatar || ""} alt="" style={{ width: 38, height: 38, borderRadius: "50%" }} /><span style={{ minWidth: 0 }}><strong style={{ display: "block", fontSize: 13 }}>{conversation.other.name || conversation.other.username}</strong><span style={{ display: "block", color: "#5a6a8a", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 4 }}>{conversation.latestMessage?.body || "Start a conversation"}</span></span></button>)}</aside>
      <section style={{ display: "flex", flexDirection: "column", minWidth: 0 }}><header style={{ padding: "14px 18px", borderBottom: "1px solid #1e2236", fontWeight: 700 }}>{active?.other.name || active?.other.username || "Conversation"}</header><div style={{ flex: 1, padding: 18, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", maxHeight: 440 }}>{messages.map((message) => <div key={message._id} style={{ alignSelf: message.sender.username === active?.other.username ? "flex-start" : "flex-end", maxWidth: "78%", background: message.sender.username === active?.other.username ? "#151b2b" : "#0d2b1a", border: "1px solid #1e2d47", borderRadius: 14, padding: "10px 13px" }}><p style={{ fontSize: 13, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{message.body}</p><time style={{ display: "block", color: "#5a6a8a", fontSize: 9, textAlign: "right", marginTop: 5 }}>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></div>)}</div><form onSubmit={send} style={{ display: "flex", gap: 9, padding: 14, borderTop: "1px solid #1e2236" }}><input value={body} onChange={(event) => setBody(event.target.value)} maxLength={2000} placeholder="Write a message…" style={{ flex: 1, minWidth: 0, background: "#111827", color: "#fff", border: "1px solid #1e2d47", borderRadius: 999, padding: "11px 14px" }} /><button disabled={sending || !body.trim()} style={{ background: "#a3ff47", color: "#0f1117", border: 0, borderRadius: 999, padding: "0 17px", fontWeight: 700, cursor: "pointer" }}>{sending ? "Sending…" : "Send"}</button></form></section>
    </div>}
  </div></main>
}
