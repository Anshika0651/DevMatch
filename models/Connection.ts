import mongoose from "mongoose"

const ConnectionSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: {
    type: String,
    enum: ["pending", "accepted", "declined"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now },
})

ConnectionSchema.index({ from: 1, to: 1 }, { unique: true })

export default mongoose.models.Connection ||
  mongoose.model("Connection", ConnectionSchema)
