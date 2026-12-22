import mongoose from "mongoose"

const AIRateLimitSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  endpoint: { type: String, required: true },
  windowStart: { type: Date, required: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
})

AIRateLimitSchema.index({ user: 1, endpoint: 1, windowStart: 1 }, { unique: true })
AIRateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export default mongoose.models.AIRateLimit || mongoose.model("AIRateLimit", AIRateLimitSchema)
