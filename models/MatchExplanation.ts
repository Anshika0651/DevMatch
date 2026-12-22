import mongoose from "mongoose"

const MatchExplanationSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  fromContentHash: { type: String, required: true },
  toContentHash: { type: String, required: true },
  text: { type: String, required: true, maxlength: 700 },
  model: { type: String, default: "rule-based" },
  createdAt: { type: Date, default: Date.now },
})

MatchExplanationSchema.index({ from: 1, to: 1 }, { unique: true })

export default mongoose.models.MatchExplanation || mongoose.model("MatchExplanation", MatchExplanationSchema)
