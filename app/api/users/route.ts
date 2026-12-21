import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import { calculateCompatibility } from "@/lib/compatibility"
import User from "@/models/User"
import Connection from "@/models/Connection"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

export async function GET() {
  try {
  const session = await getServerSession(authOptions)

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    await connectDB()
  } catch (error) {
    return dbErrorResponse(error)
  }

  const currentUser = await User.findOne({
    username: (session.user as { username: string }).username,
  })

  if (!currentUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  const filter: Record<string, unknown> = {
    _id: { $ne: currentUser._id },
  }

  if (currentUser.lookingFor) {
    filter.lookingFor = currentUser.lookingFor
  }

  const users = await User.find(filter).lean()

  const connections = await Connection.find({
    $or: [{ from: currentUser._id }, { to: currentUser._id }],
  }).lean()

  const connectionMap = new Map<string, string>()
  for (const conn of connections) {
    const otherId =
      conn.from.toString() === currentUser._id.toString()
        ? conn.to.toString()
        : conn.from.toString()
    connectionMap.set(otherId, conn.status)
  }

  const currentProfile = {
    topLanguages: currentUser.topLanguages,
    lookingFor: currentUser.lookingFor,
    lastActive: currentUser.lastActive,
  }

  const results = users
    .map((user) => ({
      _id: user._id,
      username: user.username,
      name: user.name,
      avatar: user.avatar,
      bio: user.bio,
      location: user.location,
      topLanguages: user.topLanguages,
      lookingFor: user.lookingFor,
      followers: user.followers,
      publicRepos: user.publicRepos,
      lastActive: user.lastActive,
      compatibilityScore: calculateCompatibility(currentProfile, {
        topLanguages: user.topLanguages,
        lookingFor: user.lookingFor,
        lastActive: user.lastActive,
      }),
      connectionStatus: connectionMap.get(user._id.toString()) || null,
    }))
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore)

  return NextResponse.json(results)
  } catch (error) {
    console.error("GET /api/users failed")
    return dbErrorResponse(error)
  }
}
