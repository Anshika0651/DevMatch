export interface MatchProfile {
  topLanguages?: string[]
  lookingFor?: string
  lastActive?: Date | string | null
}

export interface CompatibilityResult {
  total: number
  complementarity: number
  goalMatch: number
  recency: number
  reasons: string[]
}

export function calculateCompatibility(current: MatchProfile, other: MatchProfile): CompatibilityResult {
  const currentLanguages = new Set((current.topLanguages || []).map((language) => language.toLowerCase()))
  const complementary = (other.topLanguages || []).filter((language) => !currentLanguages.has(language.toLowerCase()))
  const complementarity = Math.min(40, complementary.length * 10)
  const goalMatch = current.lookingFor && other.lookingFor && current.lookingFor === other.lookingFor ? 30 : 0
  let recency = 0
  if (other.lastActive) {
    const timestamp = new Date(other.lastActive).getTime()
    if (Number.isFinite(timestamp)) {
      const daysSince = Math.max(0, (Date.now() - timestamp) / 86_400_000)
      if (daysSince <= 7) recency = 30
      else if (daysSince <= 30) recency = 20
      else if (daysSince <= 90) recency = 10
    }
  }

  const reasons: string[] = []
  if (complementary.length) reasons.push(`Brings ${complementary.slice(0, 3).join(", ")} to complement your stack`)
  if (goalMatch) reasons.push("Looking for the same kind of collaboration")
  if (recency >= 20) reasons.push("Recently active on GitHub")
  else if (recency > 0) reasons.push("Active on GitHub in the last three months")
  if (!reasons.length) reasons.push("A developer with a different profile to explore")

  return { total: complementarity + goalMatch + recency, complementarity, goalMatch, recency, reasons }
}
