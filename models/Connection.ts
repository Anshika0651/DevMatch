import mongoose from "mongoose"

const ConnectionSchema = new mongoose.Schema({
  pairKey: { type: String, required: true },
  from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: {
    type: String,
    enum: ["pending", "accepted", "declined"],
    default: "pending",
  },
  message: { type: String, maxlength: 500 },
  createdAt: { type: Date, default: Date.now },
})

ConnectionSchema.index({ pairKey: 1 }, { unique: true, partialFilterExpression: { pairKey: { $type: "string" } }, name: "unique_connection_pair" })

export default mongoose.models.Connection ||
  mongoose.model("Connection", ConnectionSchema)
