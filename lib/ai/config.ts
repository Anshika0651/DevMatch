function positiveWeight(key: string, fallback: number) {
  const raw = process.env[key]
  if (!raw?.trim()) return fallback
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 ? value : fallback
}

const rawRuleWeight = positiveWeight("MATCH_RULE_WEIGHT", 0.8)
const rawInterestWeight = positiveWeight("MATCH_INTEREST_WEIGHT", 0.2)
const weightTotal = rawRuleWeight + rawInterestWeight || 1

export const AI_CONFIG = {
  provider: process.env.AI_PROVIDER || "openai",
  embeddingModel: process.env.EMBEDDING_MODEL || "text-embedding-3-small",
  llmModel: process.env.LLM_MODEL || "gpt-5.4-mini",
  ruleWeight: rawRuleWeight / weightTotal,
  interestWeight: rawInterestWeight / weightTotal,
  embeddingsPerRequest: 1,
  requestsPerMinutePerUser: 20,
  rateLimitWindowMs: 60_000,
}
