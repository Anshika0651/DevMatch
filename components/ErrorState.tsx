export default function ErrorState({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return <section role="alert" style={{ background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 14, padding: 24, maxWidth: 620 }}>
    <h2 style={{ color: "#fff", fontFamily: "Syne, sans-serif", margin: "0 0 8px" }}>{title}</h2>
    <p style={{ color: "#6b7a99", fontSize: 14, lineHeight: 1.6, margin: "0 0 16px" }}>{message}</p>
    {onRetry && <button onClick={onRetry} style={{ background: "#a3ff47", color: "#0f1117", border: 0, borderRadius: 999, padding: "9px 16px", fontWeight: 700, cursor: "pointer" }}>Try again</button>}
  </section>
}
