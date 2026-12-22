import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import Connection from "@/models/Connection"
import Message from "@/models/Message"
import User from "@/models/User"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await connectDB()
    const user = await User.findOne({ username: (session.user as { username: string }).username })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
    const connections = await Connection.find({ status: "accepted", $or: [{ from: user._id }, { to: user._id }] })
      .populate("from", "username name avatar").populate("to", "username name avatar").sort({ createdAt: -1 }).lean()
    const messages = connections.length ? await Message.find({ connection: { $in: connections.map((c) => c._id) } }).sort({ createdAt: -1 }).lean() : []
    const latest = new Map<string, typeof messages[number]>()
    for (const message of messages) if (!latest.has(message.connection.toString())) latest.set(message.connection.toString(), message)
    const items = connections.map((connection: any) => ({
      _id: connection._id,
      other: connection.from?._id?.toString() === user._id.toString() ? connection.to : connection.from,
      latestMessage: latest.get(connection._id.toString()) || null,
    }))
    return NextResponse.json(items)
  } catch (error) {
    console.error("GET /api/messages failed")
    return dbErrorResponse(error)
  }
}
