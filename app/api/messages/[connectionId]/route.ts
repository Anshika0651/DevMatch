import mongoose from "mongoose"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import Connection from "@/models/Connection"
import User from "@/models/User"
import Message from "@/models/Message"
import Notification from "@/models/Notification"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

async function acceptedConnection(connectionId: string, username: string) {
  if (!mongoose.isValidObjectId(connectionId)) return { error: NextResponse.json({ error: "Invalid connection id" }, { status: 400 }) }
  const user = await User.findOne({ username })
  if (!user) return { error: NextResponse.json({ error: "User not found" }, { status: 404 }) }
  const connection = await Connection.findOne({ _id: connectionId, status: "accepted", $or: [{ from: user._id }, { to: user._id }] })
  if (!connection) return { error: NextResponse.json({ error: "Accepted connection not found" }, { status: 404 }) }
  const recipient = connection.from.toString() === user._id.toString() ? connection.to : connection.from
  return { user, connection, recipient }
}

export async function GET(_request: Request, context: RouteContext<"/api/messages/[connectionId]">) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await connectDB()
    const { connectionId } = await context.params
    const access = await acceptedConnection(connectionId, (session.user as { username: string }).username)
    if (access.error) return access.error
    await Message.updateMany({ connection: access.connection!._id, recipient: access.user!._id, readAt: null }, { $set: { readAt: new Date() } })
    await Notification.updateMany({ user: access.user!._id, connection: access.connection!._id, type: "message", readAt: null }, { $set: { readAt: new Date() } })
    const messages = await Message.find({ connection: access.connection!._id }).populate("sender", "username name avatar").sort({ createdAt: 1 }).lean()
    return NextResponse.json(messages)
  } catch (error) {
    console.error("GET /api/messages/[connectionId] failed")
    return dbErrorResponse(error)
  }
}

export async function POST(request: Request, context: RouteContext<"/api/messages/[connectionId]">) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const body: unknown = await request.json().catch(() => null)
    const text = body && typeof body === "object" && "body" in body ? (body as { body?: unknown }).body : null
    if (typeof text !== "string" || !text.trim() || text.trim().length > 2000) {
      return NextResponse.json({ error: "Message must contain 1 to 2000 characters" }, { status: 400 })
    }
    await connectDB()
    const { connectionId } = await context.params
    const access = await acceptedConnection(connectionId, (session.user as { username: string }).username)
    if (access.error) return access.error
    const message = await Message.create({ connection: access.connection!._id, sender: access.user!._id, recipient: access.recipient, body: text.trim() })
    await Notification.create({ user: access.recipient, actor: access.user!._id, type: "message", connection: access.connection!._id, message: message._id, text: `New message from ${(session.user as { username: string }).username}` }).catch(() => console.error("Message notification failed"))
    return NextResponse.json(message, { status: 201 })
  } catch (error) {
    console.error("POST /api/messages/[connectionId] failed")
    return dbErrorResponse(error)
  }
}
