import mongoose from "mongoose"

const NotificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  type: { type: String, enum: ["request", "accepted", "message"], required: true },
  connection: { type: mongoose.Schema.Types.ObjectId, ref: "Connection" },
  message: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
  text: { type: String, required: true, maxlength: 200 },
  readAt: Date,
  createdAt: { type: Date, default: Date.now },
})

NotificationSchema.index({ user: 1, readAt: 1, createdAt: -1 })

export default mongoose.models.Notification || mongoose.model("Notification", NotificationSchema)
