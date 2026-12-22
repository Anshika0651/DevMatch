export interface MatchProfile {
  topLanguages?: string[]
  lookingFor?: string
  lastActive?: Date | string | null
  timezone?: string
}

export interface CompatibilityResult {
  total: number
  complementarity: number
  goalMatch: number
  recency: number
  timezoneOverlap: number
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

  const timezoneOverlap = calculateTimezoneOverlap(current.timezone, other.timezone)

  const reasons: string[] = []
  if (complementary.length) reasons.push(`Brings ${complementary.slice(0, 3).join(", ")} to complement your stack`)
  if (goalMatch) reasons.push("Looking for the same kind of collaboration")
  if (recency >= 20) reasons.push("Recently active on GitHub")
  else if (recency > 0) reasons.push("Active on GitHub in the last three months")
  if (timezoneOverlap >= 8) reasons.push("Strong overlap in working hours")
  else if (timezoneOverlap > 0) reasons.push("Some shared working hours")
  if (!reasons.length) reasons.push("A developer with a different profile to explore")

  const rawTotal = complementarity + goalMatch + recency + timezoneOverlap
  return { total: Math.round((rawTotal / 110) * 100), complementarity, goalMatch, recency, timezoneOverlap, reasons }
}

function timezoneOffsetMinutes(timezone: string, date: Date): number | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(date)
    const values = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]))
    const localAsUtc = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second)
    return Math.round((localAsUtc - date.getTime()) / 60_000)
  } catch {
    return null
  }
}

function calculateTimezoneOverlap(currentTimezone?: string, otherTimezone?: string): number {
  if (!currentTimezone || !otherTimezone) return 0
  const now = new Date()
  const currentOffset = timezoneOffsetMinutes(currentTimezone, now)
  const otherOffset = timezoneOffsetMinutes(otherTimezone, now)
  if (currentOffset === null || otherOffset === null) return 0
  const overlapHours = Math.max(0, 8 - Math.abs(currentOffset - otherOffset) / 60)
  return Math.round((overlapHours / 8) * 10)
}
