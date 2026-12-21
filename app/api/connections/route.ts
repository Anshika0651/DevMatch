import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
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

  const connections = await Connection.find({
    $or: [{ from: currentUser._id }, { to: currentUser._id }],
  })
    .populate("from", "username name avatar")
    .populate("to", "username name avatar")
    .sort({ createdAt: -1 })
    .lean()

  return NextResponse.json(connections)
  } catch (error) {
    console.error("GET /api/connections failed")
    return dbErrorResponse(error)
  }
}

export async function POST(req: Request) {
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

  const body: unknown = await req.json().catch(() => null)
  const toUserId = body && typeof body === "object" && "toUserId" in body ? (body as { toUserId?: unknown }).toUserId : null

  if (typeof toUserId !== "string" || !toUserId) {
    return NextResponse.json({ error: "Missing toUserId" }, { status: 400 })
  }

  const currentUser = await User.findOne({
    username: (session.user as { username: string }).username,
  })

  if (!currentUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  if (currentUser._id.toString() === toUserId) {
    return NextResponse.json(
      { error: "Cannot connect with yourself" },
      { status: 400 }
    )
  }

  const targetUser = await User.findById(toUserId)
  if (!targetUser) {
    return NextResponse.json({ error: "Target user not found" }, { status: 404 })
  }

  const existing = await Connection.findOne({
    $or: [
      { from: currentUser._id, to: toUserId },
      { from: toUserId, to: currentUser._id },
    ],
  })

  if (existing) {
    return NextResponse.json(
      { error: "Connection already exists", status: existing.status },
      { status: 409 }
    )
  }

  const connection = await Connection.create({
    from: currentUser._id,
    to: toUserId,
    status: "pending",
  })

  return NextResponse.json(connection, { status: 201 })
  } catch (error) {
    console.error("POST /api/connections failed")
    return dbErrorResponse(error)
  }
}
