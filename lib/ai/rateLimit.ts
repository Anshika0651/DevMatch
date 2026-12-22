import AIRateLimit from "@/models/AIRateLimit"
import { AI_CONFIG } from "@/lib/ai/config"

export async function allowAIRequest(userId: unknown, endpoint: string): Promise<boolean> {
  const now = Date.now()
  const bucketStartMs = Math.floor(now / AI_CONFIG.rateLimitWindowMs) * AI_CONFIG.rateLimitWindowMs
  const windowStart = new Date(bucketStartMs)
  try {
    const counter = await AIRateLimit.findOneAndUpdate(
      { user: userId, endpoint, windowStart },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(bucketStartMs + 2 * AI_CONFIG.rateLimitWindowMs) } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
    return (counter?.count || AI_CONFIG.requestsPerMinutePerUser + 1) <= AI_CONFIG.requestsPerMinutePerUser
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return allowAIRequest(userId, endpoint)
    console.error("AI rate limit check failed")
    return false
  }
}
