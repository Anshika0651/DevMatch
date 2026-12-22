import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import User from "@/models/User"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"
import { createEmbeddingUpdate, buildProfileDocument, profileContentHash } from "@/lib/ai/profile"
import { getAIProvider } from "@/lib/ai/provider"
import { allowAIRequest } from "@/lib/ai/rateLimit"
import { extractAISkills } from "@/lib/ai/skills"

export async function GET() {
  try {
  const session = await getServerSession(authOptions)

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

    await connectDB()

  const user = await User.findOne({ username: (session.user as any).username })

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  return NextResponse.json(user)
  } catch (error) {
    console.error("GET /api/user failed")
    return dbErrorResponse(error)
  }
}

export async function PATCH(req: Request) {
  try {
  const session = await getServerSession(authOptions)

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

    await connectDB()
  const body: unknown = await req.json().catch(() => null)
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Request body must be an object" }, { status: 400 })
  }
  const input = body as Record<string, unknown>
  const update: Record<string, unknown> = {}
  for (const field of ["lookingFor", "goals"] as const) {
    if (field in input) {
      if (typeof input[field] !== "string" || input[field].length > 500) {
        return NextResponse.json({ error: `Invalid ${field}` }, { status: 400 })
      }
      update[field] = input[field] as string
    }
  }
  if ("preferredRoles" in input) {
    const roles = input.preferredRoles
    if (!Array.isArray(roles) || roles.length > 10 || roles.some((role) => typeof role !== "string" || role.length > 50)) {
      return NextResponse.json({ error: "preferredRoles must be a list of up to 10 role names" }, { status: 400 })
    }
    update.preferredRoles = [...new Set(roles.map((role: string) => role.trim()).filter(Boolean))]
  }
  if ("availability" in input) {
    const values = ["flexible", "full-time", "part-time", "weekends", "not-sure"]
    if (typeof input.availability !== "string" || !values.includes(input.availability)) {
      return NextResponse.json({ error: "Invalid availability" }, { status: 400 })
    }
    update.availability = input.availability
  }
  if ("timezone" in input) {
    const timezone = input.timezone
    if (typeof timezone !== "string" || timezone.length > 80) {
      return NextResponse.json({ error: "Invalid timezone" }, { status: 400 })
    }
    if (timezone) {
      try { new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format() }
      catch { return NextResponse.json({ error: "Use a valid IANA timezone, such as Europe/Paris" }, { status: 400 }) }
    }
    update.timezone = timezone
  }
  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "No supported fields provided" }, { status: 400 })
  }

  const user = await User.findOneAndUpdate(
    { username: (session.user as any).username },
    { $set: update },
    { new: true }
  )

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
  try {
    const provider = getAIProvider()
    if (provider.available && await allowAIRequest(user._id, "profile")) {
      const fullUser = await User.findById(user._id).select("+embedding")
      if (fullUser) {
        const embeddingUpdate = await createEmbeddingUpdate(fullUser)
        const contentHash = profileContentHash(fullUser)
        const aiSkills = fullUser.aiSkillsContentHash === contentHash ? null : await extractAISkills(buildProfileDocument(fullUser), provider)
        const $set = { ...(embeddingUpdate || {}), ...(aiSkills ? { aiSkills, aiSkillsContentHash: contentHash, aiSkillsUpdatedAt: new Date() } : {}) }
        if (Object.keys($set).length) await User.updateOne({ _id: user._id }, { $set })
      }
    }
  } catch {
    console.error("Profile preference saved; embedding refresh failed")
  }
  return NextResponse.json(user)
  } catch (error) {
    console.error("PATCH /api/user failed")
    return dbErrorResponse(error)
  }
}
