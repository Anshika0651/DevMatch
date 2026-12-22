import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import { calculateCompatibility } from "@/lib/compatibility"
import { cosineSimilarity, hybridMatchScore, similarityPercent } from "@/lib/ai/similarity"
import { getAIProvider, getHybridWeights } from "@/lib/ai/provider"
import User from "@/models/User"
import Connection from "@/models/Connection"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"
import { allowAIRequest } from "@/lib/ai/rateLimit"

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await connectDB()
    const currentUser = await User.findOne({ username: (session.user as { username: string }).username }).select("+embedding")
    if (!currentUser) return NextResponse.json({ error: "User not found" }, { status: 404 })

    const params = new URL(request.url).searchParams
    const requestedPage = Number.parseInt(params.get("page") || "1", 10)
    const requestedLimit = Number.parseInt(params.get("limit") || "20", 10)
    const page = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1
    const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(50, requestedLimit)) : 20
    const lookingFor = params.get("lookingFor")
    const query = (params.get("q") || "").trim().slice(0, 500)
    const filter: Record<string, unknown> = { _id: { $ne: currentUser._id } }
    if (lookingFor) filter.lookingFor = lookingFor
    const [users, connections] = await Promise.all([
      User.find(filter).select("+embedding").lean(),
      Connection.find({ $or: [{ from: currentUser._id }, { to: currentUser._id }] }).lean(),
    ])
    const connectionMap = new Map<string, string>()
    for (const connection of connections) {
      const otherId = connection.from.toString() === currentUser._id.toString() ? connection.to.toString() : connection.from.toString()
      connectionMap.set(otherId, connection.status)
    }

    const provider = getAIProvider()
    const weights = getHybridWeights()
    let queryVector: number[] | null = null
    let aiStatus = provider.available ? "ready" : "disabled"
    if (query && provider.available) {
      if (!await allowAIRequest(currentUser._id, "search")) aiStatus = "rate-limited"
      else {
        try { queryVector = await provider.embed(query) }
        catch { aiStatus = "unavailable" }
      }
    }
    const hasCandidateEmbeddings = users.some((user) => Array.isArray(user.embedding) && user.embedding.length > 0)
    if (provider.available && (!hasCandidateEmbeddings || (!currentUser.embedding?.length && !query))) aiStatus = "no-profile-vectors"
    if (query && provider.available && !queryVector) aiStatus = "unavailable"

    const results = users.map((user) => {
      const base = calculateCompatibility(currentUser, user)
      const interestVector = provider.available ? query ? queryVector : Array.isArray(currentUser.embedding) ? currentUser.embedding : null : null
      const similarity = interestVector && Array.isArray(user.embedding) ? cosineSimilarity(interestVector, user.embedding) : null
      const compatibilityScore = similarity === null ? base.total : hybridMatchScore(base.total, similarity, weights.rule, weights.interest)
      const text = [user.bio, user.goals, ...(user.topLanguages || []), ...(user.topRepos || []).flatMap((repo: any) => [repo.name, repo.description, repo.readmeExcerpt])].filter(Boolean).join(" ").toLowerCase()
      const keywords = query.toLowerCase().split(/[^a-z0-9+#.-]+/).filter((word) => word.length > 2)
      const matchedTerms = [...new Set(keywords.filter((word) => text.includes(word)))].slice(0, 3)
      const whyThisMatch = query
        ? matchedTerms.length ? `Profile mentions ${matchedTerms.join(", ")}.` : similarity !== null ? "Their project profile is semantically related to your search." : base.reasons[0]
        : base.reasons[0]
      return {
        _id: user._id, username: user.username, name: user.name, avatar: user.avatar, bio: user.bio,
        location: user.location, topLanguages: user.topLanguages || [], lookingFor: user.lookingFor,
        followers: user.followers, publicRepos: user.publicRepos, lastActive: user.lastActive,
        compatibilityScore, compatibility: { ...base, total: compatibilityScore, embeddingSimilarity: similarity === null ? null : similarityPercent(similarity) },
        interestSimilarity: similarity === null ? null : similarityPercent(similarity), whyThisMatch,
        connectionStatus: connectionMap.get(user._id.toString()) || null,
      }
    }).sort((a, b) => b.compatibilityScore - a.compatibilityScore)
    const total = results.length
    return NextResponse.json({
      users: results.slice((page - 1) * limit, page * limit), page, limit, total, pages: Math.ceil(total / limit),
      highMatchCount: results.filter((user) => user.compatibilityScore >= 70).length,
      aiStatus: query ? aiStatus : provider.available && hasCandidateEmbeddings && currentUser.embedding?.length ? "ready" : provider.available ? "no-profile-vectors" : "disabled",
    })
  } catch (error) {
    console.error("GET /api/users failed")
    return dbErrorResponse(error)
  }
}
