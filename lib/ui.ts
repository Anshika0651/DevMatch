export const LANG_COLORS = [
  { bg: "#0d2b1a", color: "#a3ff47", border: "#1a4a2a" },
  { bg: "#0a2028", color: "#00d4ff", border: "#0f3a4a" },
  { bg: "#1a1035", color: "#b4a0ff", border: "#2d1f6e" },
  { bg: "#2a1500", color: "#ff8c42", border: "#4a2800" },
  { bg: "#1a0a28", color: "#ff6eb4", border: "#3a1a4a" },
]

export const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@800;900&family=Inter:wght@400;500;600&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  .nav-link { font-size: 13px; color: #6b7a99; text-decoration: none; transition: color 0.15s; }
  .nav-link:hover, .nav-link.active { color: #fff; }
  .btn-ghost:hover { background: #1e2236; }
  .btn-solid:hover { opacity: 0.9; }
  .card-hover:hover { border-color: #2a3a5c !important; transform: translateY(-2px); }
  .connect-btn:hover:not(:disabled) { opacity: 0.9; }
  .lf-btn:hover { border-color: #a3ff47 !important; color: #fff !important; }
`
