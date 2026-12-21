export interface MatchProfile {
  topLanguages?: string[]
  lookingFor?: string
  lastActive?: Date | string
}

export function calculateCompatibility(
  current: MatchProfile,
  other: MatchProfile
): number {
  let score = 0

  const myLangs = current.topLanguages || []
  const theirLangs = other.topLanguages || []
  const complementary = theirLangs.filter((l) => !myLangs.includes(l))
  score += Math.min(40, complementary.length * 10)

  if (
    current.lookingFor &&
    other.lookingFor &&
    current.lookingFor === other.lookingFor
  ) {
    score += 30
  }

  if (other.lastActive) {
    const daysSince =
      (Date.now() - new Date(other.lastActive).getTime()) / (1000 * 60 * 60 * 24)
    if (daysSince <= 7) score += 30
    else if (daysSince <= 30) score += 20
    else if (daysSince <= 90) score += 10
  }

  return score
}
