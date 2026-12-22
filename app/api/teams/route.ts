import mongoose from "mongoose"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import User from "@/models/User"
import Team from "@/models/Team"
import { calculateCompatibility } from "@/lib/compatibility"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await connectDB()
    const user = await User.findOne({ username: (session.user as { username: string }).username })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
    const teamId = new URL(request.url).searchParams.get("teamId")
    if (teamId) {
      if (!mongoose.isValidObjectId(teamId)) return NextResponse.json({ error: "Invalid team id" }, { status: 400 })
      const team = await Team.findOne({ _id: teamId, status: "open" }).populate("owner", "username name avatar topLanguages skills timezone").lean() as any
      if (!team) return NextResponse.json({ error: "Open team not found" }, { status: 404 })
      const ownerSkills = new Set([...(team.owner.skills || []), ...(team.owner.topLanguages || [])].map((skill: string) => skill.toLowerCase()))
      const missingSkills = (team.requiredSkills as string[]).filter((skill) => !ownerSkills.has(skill.toLowerCase()))
      const users = await User.find({ _id: { $ne: user._id }, username: { $ne: team.owner.username } }).lean()
      const candidates = users.map((candidate) => {
        const candidateSkills = new Set([...(candidate.skills || []), ...(candidate.topLanguages || [])].map((skill) => skill.toLowerCase()))
        const matchedSkills = missingSkills.filter((skill) => candidateSkills.has(skill.toLowerCase()))
        return { _id: candidate._id, username: candidate.username, name: candidate.name, avatar: candidate.avatar, bio: candidate.bio, topLanguages: candidate.topLanguages || [], matchedSkills, matchScore: missingSkills.length ? Math.round(matchedSkills.length / missingSkills.length * 100) : 0, compatibility: calculateCompatibility(user, candidate).total }
      }).filter((candidate) => candidate.matchedSkills.length > 0).sort((a, b) => b.matchScore - a.matchScore || b.compatibility - a.compatibility)
      return NextResponse.json({ team, missingSkills, candidates })
    }
    const teams = await Team.find({ status: "open" }).populate("owner", "username name avatar").sort({ createdAt: -1 }).lean()
    return NextResponse.json(teams.map((team: any) => ({ ...team, isMine: team.owner?._id?.toString() === user._id.toString() })))
  } catch (error) {
    console.error("GET /api/teams failed")
    return dbErrorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const body: unknown = await request.json().catch(() => null)
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
    const input = body as Record<string, unknown>
    if (typeof input.name !== "string" || !input.name.trim() || input.name.trim().length > 80) return NextResponse.json({ error: "Team name must contain 1 to 80 characters" }, { status: 400 })
    if (typeof input.description !== "string" || input.description.length > 500) return NextResponse.json({ error: "Description must be 500 characters or fewer" }, { status: 400 })
    if (!Array.isArray(input.requiredSkills) || input.requiredSkills.length < 1 || input.requiredSkills.length > 20 || input.requiredSkills.some((skill) => typeof skill !== "string" || !skill.trim() || skill.length > 50)) return NextResponse.json({ error: "Add 1 to 20 valid required skills" }, { status: 400 })
    await connectDB()
    const user = await User.findOne({ username: (session.user as { username: string }).username })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
    const requiredSkills = [...new Set((input.requiredSkills as string[]).map((skill) => skill.trim()).filter(Boolean))]
    const team = await Team.create({ name: input.name.trim(), description: input.description.trim(), requiredSkills, owner: user._id, members: [user._id] })
    return NextResponse.json(team, { status: 201 })
  } catch (error) {
    console.error("POST /api/teams failed")
    return dbErrorResponse(error)
  }
}
