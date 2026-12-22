export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (!a.length || a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let index = 0; index < a.length; index++) {
    const left = a[index]
    const right = b[index]
    if (!Number.isFinite(left) || !Number.isFinite(right)) return 0
    dot += left * right
    normA += left * left
    normB += right * right
  }
  if (normA === 0 || normB === 0) return 0
  return Math.max(-1, Math.min(1, dot / Math.sqrt(normA * normB)))
}

export function similarityPercent(similarity: number): number {
  return Math.round(Math.max(0, Math.min(1, (similarity + 1) / 2)) * 100)
}

export function hybridMatchScore(ruleScore: number, similarity: number, ruleWeight: number, interestWeight: number): number {
  const denominator = ruleWeight + interestWeight
  if (denominator <= 0) return Math.round(ruleScore)
  return Math.round((ruleScore * ruleWeight + similarityPercent(similarity) * interestWeight) / denominator)
}
