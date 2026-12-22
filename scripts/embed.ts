import mongoose from "mongoose"
import User from "../models/User.ts"
import { createEmbeddingUpdate } from "../lib/ai/profile.ts"
import { getAIProvider } from "../lib/ai/provider.ts"

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.")
  const provider = getAIProvider()
  if (!provider.available) { console.log("AI provider is off; no embeddings were created."); return }
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "devMatch", serverSelectionTimeoutMS: 10_000 })
  let updated = 0
  let current = 0
  let failed = 0
  try {
    const users = await User.find({}).select("+embedding")
    for (const user of users) {
      try {
        const update = await createEmbeddingUpdate(user)
        if (!update) { current++; continue }
        await User.updateOne({ _id: user._id }, { $set: update })
        updated++
      } catch {
        failed++
        console.error("One profile embedding failed; continuing with the remaining profiles.")
      }
    }
  } finally { await mongoose.disconnect() }
  console.log(`Embedding run complete: ${updated} updated, ${current} already current, ${failed} failed.`)
}

main().catch(async () => {
  console.error("Embedding run failed; check MONGODB_URI and database access without sharing credentials.")
  await mongoose.disconnect().catch(() => undefined)
  process.exitCode = 1
})
