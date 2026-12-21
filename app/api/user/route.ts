import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import User from "@/models/User"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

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
  const allowed = ["lookingFor", "goals"] as const
  const update: Record<string, string> = {}
  for (const field of allowed) {
    if (field in input) {
      if (typeof input[field] !== "string" || input[field].length > 500) {
        return NextResponse.json({ error: `Invalid ${field}` }, { status: 400 })
      }
      update[field] = input[field] as string
    }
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
  return NextResponse.json(user)
  } catch (error) {
    console.error("PATCH /api/user failed")
    return dbErrorResponse(error)
  }
}
