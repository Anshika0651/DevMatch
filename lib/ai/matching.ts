import { cosineSimilarity, hybridMatchScore, similarityPercent } from "@/lib/ai/similarity"
import type { MatchProfile } from "@/lib/compatibility"
import { calculateCompatibility } from "@/lib/compatibility"
import { getAIProvider, getHybridWeights } from "@/lib/ai/provider"

export function scoreMatch(current: MatchProfile & { embedding?: number[] }, other: MatchProfile & { embedding?: number[] }) {
  const rule = calculateCompatibility(current, other)
  if (!getAIProvider().available) return { compatibility: { ...rule, embeddingSimilarity: null }, embeddingSimilarity: null as number | null, usedAI: false }
  if (!current.embedding?.length || !other.embedding?.length) {
    return { compatibility: { ...rule, embeddingSimilarity: null }, embeddingSimilarity: null as number | null, usedAI: false }
  }
  const similarity = cosineSimilarity(current.embedding, other.embedding)
  if (!Number.isFinite(similarity)) return { compatibility: { ...rule, embeddingSimilarity: null }, embeddingSimilarity: null, usedAI: false }
  const weights = getHybridWeights()
  const embeddingSimilarity = similarityPercent(similarity)
  return {
    compatibility: { ...rule, total: hybridMatchScore(rule.total, similarity, weights.rule, weights.interest), embeddingSimilarity },
    embeddingSimilarity,
    usedAI: true,
  }
}
