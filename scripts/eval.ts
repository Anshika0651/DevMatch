const fs = require("node:fs") as typeof import("node:fs")
const mongoose = require("mongoose") as typeof import("mongoose")
const User = (require("../models/User.ts") as { default: typeof import("../models/User.ts").default }).default
const { calculateCompatibility } = require("../lib/compatibility.ts") as typeof import("../lib/compatibility.ts")
const { cosineSimilarity, hybridMatchScore } = require("../lib/ai/similarity.ts") as typeof import("../lib/ai/similarity.ts")
const { getHybridWeights } = require("../lib/ai/provider.ts") as typeof import("../lib/ai/provider.ts")

type Pair = { queryId: string; candidateId: string; label: boolean }
type Method = "rule" | "embedding" | "hybrid"
const pairs = JSON.parse(fs.readFileSync("data/eval-pairs.json", "utf8")) as Pair[]

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.")
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "devMatch", serverSelectionTimeoutMS: 10_000 })
  try {
    const ids = [...new Set(pairs.flatMap((pair) => [pair.queryId, pair.candidateId]))]
    const users = await User.find({ githubId: { $in: ids } }).select("+embedding").lean()
    const byId = new Map(users.map((user: any) => [user.githubId, user]))
    const weights = getHybridWeights()
    const scores: Record<Method, { queryId: string; candidateId: string; label: boolean; score: number }[]> = { rule: [], embedding: [], hybrid: [] }
    for (const pair of pairs) {
      const query: any = byId.get(pair.queryId)
      const candidate: any = byId.get(pair.candidateId)
      if (!query || !candidate) continue
      const rule = calculateCompatibility(query, candidate).total
      const similarity = query.embedding?.length && candidate.embedding?.length ? cosineSimilarity(query.embedding, candidate.embedding) : null
      scores.rule.push({ ...pair, score: rule })
      scores.embedding.push({ ...pair, score: similarity === null ? 0 : (similarity + 1) / 2 })
      scores.hybrid.push({ ...pair, score: similarity === null ? rule : hybridMatchScore(rule, similarity, weights.rule, weights.interest) })
    }
    const report = Object.fromEntries((Object.keys(scores) as Method[]).map((method) => {
      const groups = new Map<string, typeof scores[Method]>()
      for (const row of scores[method]) groups.set(row.queryId, [...(groups.get(row.queryId) || []), row])
      const precisions: number[] = []
      const reciprocalRanks: number[] = []
      for (const rows of groups.values()) {
        const ranked = [...rows].sort((a, b) => b.score - a.score)
        precisions.push(ranked.slice(0, 5).filter((row) => row.label).length / 5)
        const firstGood = ranked.findIndex((row) => row.label)
        reciprocalRanks.push(firstGood < 0 ? 0 : 1 / (firstGood + 1))
      }
      const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
      return [method, { precisionAt5: Number(mean(precisions).toFixed(3)), mrr: Number(mean(reciprocalRanks).toFixed(3)) }]
    }))
    console.log(JSON.stringify({ labeledPairs: scores.rule.length, anchors: new Set(scores.rule.map((row) => row.queryId)).size, report, embeddingsPresent: users.filter((user: any) => user.embedding?.length).length }, null, 2))
  } finally { await mongoose.disconnect() }
}

main().catch(async () => {
  console.error("Evaluation failed; check the seeded profiles and MongoDB connection without sharing credentials.")
  await mongoose.disconnect().catch(() => undefined)
  process.exitCode = 1
})
