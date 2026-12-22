export default function LoadingState({ label = "Loading…" }: { label?: string }) {
  return <div role="status" style={{ background: "#0f1117", minHeight: "50vh", display: "grid", placeItems: "center", color: "#a3ff47", fontFamily: "Inter, sans-serif" }}>{label}</div>
}
