import { getServerSession } from "next-auth"
import { getToken } from "next-auth/jwt"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import User from "@/models/User"
import { fetchGitHubProfile } from "@/lib/github"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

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

    await User.findOneAndUpdate(
      { githubId: data.githubId },
      { ...data, lastActive: new Date() },
      { upsert: true, returnDocument: "after" }
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(
      "SYNC ERROR:",
      error instanceof Error ? `${error.name}: ${error.message}` : error
    )
    return dbErrorResponse(error)
  }
}