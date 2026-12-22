import { LANG_COLORS } from "@/lib/ui"

export default function LanguageTag({ language, index = 0 }: { language: string; index?: number }) {
  const color = LANG_COLORS[index % LANG_COLORS.length]
  return <span style={{ fontSize: 11, padding: "4px 10px", borderRadius: 20, fontWeight: 600, background: color.bg, color: color.color, border: `1px solid ${color.border}` }}>{language}</span>
}
