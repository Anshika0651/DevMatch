import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import { calculateCompatibility } from "@/lib/compatibility"
import User from "@/models/User"
import Connection from "@/models/Connection"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await connectDB()
    const currentUser = await User.findOne({ username: (session.user as { username: string }).username })
    if (!currentUser) return NextResponse.json({ error: "User not found" }, { status: 404 })

    const params = new URL(request.url).searchParams
    const requestedPage = Number.parseInt(params.get("page") || "1", 10)
    const requestedLimit = Number.parseInt(params.get("limit") || "20", 10)
    const page = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1
    const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(50, requestedLimit)) : 20
    const lookingFor = params.get("lookingFor")
    const filter: Record<string, unknown> = { _id: { $ne: currentUser._id } }
    if (lookingFor) filter.lookingFor = lookingFor
    const [users, connections] = await Promise.all([
      User.find(filter).lean(),
      Connection.find({ $or: [{ from: currentUser._id }, { to: currentUser._id }] }).lean(),
    ])
    const connectionMap = new Map<string, string>()
    for (const connection of connections) {
      const otherId = connection.from.toString() === currentUser._id.toString() ? connection.to.toString() : connection.from.toString()
      connectionMap.set(otherId, connection.status)
    }
    const results = users.map((user) => {
      const compatibility = calculateCompatibility(currentUser, user)
      return {
        _id: user._id, username: user.username, name: user.name, avatar: user.avatar, bio: user.bio,
        location: user.location, topLanguages: user.topLanguages || [], lookingFor: user.lookingFor,
        followers: user.followers, publicRepos: user.publicRepos, lastActive: user.lastActive,
        compatibilityScore: compatibility.total, compatibility, connectionStatus: connectionMap.get(user._id.toString()) || null,
      }
    }).sort((a, b) => b.compatibilityScore - a.compatibilityScore)
    const total = results.length
    return NextResponse.json({ users: results.slice((page - 1) * limit, page * limit), page, limit, total, pages: Math.ceil(total / limit), highMatchCount: results.filter((user) => user.compatibilityScore >= 70).length })
  } catch (error) {
    console.error("GET /api/users failed")
    return dbErrorResponse(error)
  }
}
