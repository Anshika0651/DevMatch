import mongoose from "mongoose"

const TeamSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  requiredSkills: { type: [String], default: [] },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["open", "closed"], default: "open" },
  createdAt: { type: Date, default: Date.now },
})

TeamSchema.index({ status: 1, createdAt: -1 })

export default mongoose.models.Team || mongoose.model("Team", TeamSchema)
