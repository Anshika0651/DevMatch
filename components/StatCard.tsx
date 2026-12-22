export default function StatCard({ label, value, color = "#a3ff47" }: { label: string; value: string | number; color?: string }) {
  return <div style={{ background: "#0d1120", border: "1px solid #1e2d47", borderRadius: 12, padding: "15px 18px" }}><div style={{ fontFamily: "Syne, sans-serif", fontSize: 24, fontWeight: 900, color }}>{value}</div><div style={{ fontSize: 11, color: "#6b7a99", marginTop: 3 }}>{label}</div></div>
}
