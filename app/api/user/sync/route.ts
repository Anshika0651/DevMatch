import { getServerSession } from "next-auth"
import { getToken } from "next-auth/jwt"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import User from "@/models/User"
import { fetchGitHubProfile } from "@/lib/github"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"
import { createEmbeddingUpdate, buildProfileDocument, profileContentHash } from "@/lib/ai/profile"
import { getAIProvider } from "@/lib/ai/provider"
import { allowAIRequest } from "@/lib/ai/rateLimit"
import { extractAISkills } from "@/lib/ai/skills"

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await connectDB()

    const token = await getToken({
      req: req as never,
      secret: process.env.NEXTAUTH_SECRET,
    })

    if (!token?.accessToken) {
      return NextResponse.json(
        { error: "GitHub access is unavailable. Please sign in again." },
        { status: 401 }
      )
    }

    const data = await fetchGitHubProfile(
      (session.user as any).username,
      String(token.accessToken)
    )

    const { reposSyncOk, ...profileData } = data
    const update = reposSyncOk
      ? profileData
      : Object.fromEntries(Object.entries(profileData).filter(([key]) => !["topLanguages", "topRepos", "totalStars", "lastPushDate"].includes(key)))
    const syncedUser = await User.findOneAndUpdate(
      { githubId: data.githubId },
      { ...update, lastActive: new Date() },
      { upsert: true, returnDocument: "after" }
    )

    if (syncedUser) {
      try {
        const provider = getAIProvider()
        const contentHash = profileContentHash(syncedUser)
        if (provider.available && await allowAIRequest(syncedUser._id, "sync")) {
          const embeddingUpdate = await createEmbeddingUpdate(syncedUser)
          const aiSkills = syncedUser.aiSkillsContentHash === contentHash ? null : await extractAISkills(buildProfileDocument(syncedUser), provider)
          const $set = { ...(embeddingUpdate || {}), ...(aiSkills ? { aiSkills, aiSkillsContentHash: contentHash, aiSkillsUpdatedAt: new Date() } : {}) }
          if (Object.keys($set).length) await User.updateOne({ _id: syncedUser._id }, { $set })
        }
      } catch {
        console.error("Profile embedding update failed; GitHub sync completed without an AI vector")
      }
    }

    return NextResponse.json({ success: true, aiStatus: getAIProvider().available ? "ready" : "disabled" })
  } catch (error) {
    console.error("POST /api/user/sync failed")
    if (error instanceof Error && (error.message.startsWith("GitHub API") || error.message.startsWith("GitHub profile"))) {
      return NextResponse.json({ error: "GitHub sync failed", details: error.message }, { status: 502 })
    }
    return dbErrorResponse(error)
  }
}
