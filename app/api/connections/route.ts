import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import User from "@/models/User"
import Connection from "@/models/Connection"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"
import mongoose from "mongoose"
import Notification from "@/models/Notification"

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

  const withPeer = connections.map((c: any) => ({
    ...c,
    other: c.from?._id?.toString() === currentUser._id.toString() ? c.to : c.from,
  }))
  return NextResponse.json({
    incoming: withPeer.filter((c: any) => c.to?._id?.toString() === currentUser._id.toString() && c.status === "pending"),
    outgoing: withPeer.filter((c: any) => c.from?._id?.toString() === currentUser._id.toString() && c.status === "pending"),
    accepted: withPeer.filter((c: any) => c.status === "accepted"),
    all: withPeer,
  })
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
  const message = body && typeof body === "object" && "message" in body ? (body as { message?: unknown }).message : undefined

  if (typeof toUserId !== "string" || !mongoose.isValidObjectId(toUserId)) {
    return NextResponse.json({ error: "Missing toUserId" }, { status: 400 })
  }
  if (message !== undefined && (typeof message !== "string" || message.length > 500)) {
    return NextResponse.json({ error: "Message must be 500 characters or fewer" }, { status: 400 })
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

  const pairKey = [currentUser._id.toString(), toUserId].sort().join(":")

  const existing = await Connection.findOne({
    $or: [
      { from: currentUser._id, to: toUserId },
      { from: toUserId, to: currentUser._id },
    ],
  })

  if (existing) {
    if (existing.status === "declined") {
      existing.pairKey = pairKey
      existing.from = currentUser._id
      existing.to = targetUser._id
      existing.status = "pending"
      existing.message = typeof message === "string" ? message.trim() : undefined
      await existing.save()
      await Notification.create({ user: targetUser._id, actor: currentUser._id, type: "request", connection: existing._id, text: `${currentUser.name || currentUser.username} sent you a connection request` }).catch(() => console.error("Connection request notification failed"))
      return NextResponse.json(existing, { status: 200 })
    }
    return NextResponse.json(
      { error: "Connection already exists", status: existing.status },
      { status: 409 }
    )
  }

  const connection = await Connection.create({
    pairKey,
    from: currentUser._id,
    to: toUserId,
    status: "pending",
    ...(message ? { message: message.trim() } : {}),
  })
  await Notification.create({ user: targetUser._id, actor: currentUser._id, type: "request", connection: connection._id, text: `${currentUser.name || currentUser.username} sent you a connection request` }).catch(() => console.error("Connection request notification failed"))

  return NextResponse.json(connection, { status: 201 })
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "A request for this developer already exists" }, { status: 409 })
    }
    console.error("POST /api/connections failed")
    return dbErrorResponse(error)
  }
}
