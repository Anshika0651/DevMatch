import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import { scoreMatch } from "@/lib/ai/matching"
import { getAIProvider } from "@/lib/ai/provider"
import User from "@/models/User"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

export async function GET(_request: Request, context: RouteContext<"/api/users/[username]">) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await connectDB()
    const { username } = await context.params
    const [current, developer] = await Promise.all([
      User.findOne({ username: (session.user as { username: string }).username }).select("+embedding").lean(),
      User.findOne({ username: username.toLowerCase() }).select("+embedding").lean(),
    ])
    if (!current) return NextResponse.json({ error: "Your profile is not synced" }, { status: 404 })
    if (!developer) return NextResponse.json({ error: "Developer not found" }, { status: 404 })
    const { compatibility, embeddingSimilarity, usedAI } = scoreMatch(current, developer)
    return NextResponse.json({
      username: developer.username, name: developer.name, avatar: developer.avatar, bio: developer.bio,
      location: developer.location, topLanguages: developer.topLanguages || [], lookingFor: developer.lookingFor,
      goals: developer.goals, preferredRoles: developer.preferredRoles || [], availability: developer.availability,
      timezone: developer.timezone, githubUrl: developer.githubUrl, topRepos: developer.topRepos || [], followers: developer.followers,
      publicRepos: developer.publicRepos, compatibility,
      aiSkills: developer.aiSkills || { domains: [], projectTypes: [], seniority: "beginner" },
      embeddingSimilarity,
      aiStatus: usedAI ? "ready" : getAIProvider().available ? "no-profile-vectors" : "disabled",
    })
  } catch (error) {
    console.error("GET /api/users/[username] failed")
    return dbErrorResponse(error)
  }
}
