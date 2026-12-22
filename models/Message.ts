import mongoose from "mongoose"

const MessageSchema = new mongoose.Schema({
  connection: { type: mongoose.Schema.Types.ObjectId, ref: "Connection", required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  readAt: Date,
  createdAt: { type: Date, default: Date.now },
})

MessageSchema.index({ connection: 1, createdAt: 1 })
MessageSchema.index({ recipient: 1, readAt: 1 })

export default mongoose.models.Message || mongoose.model("Message", MessageSchema)
