import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import User from "@/models/User"
import Notification from "@/models/Notification"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await connectDB()
    const user = await User.findOne({ username: (session.user as { username: string }).username })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: user._id }).populate("actor", "username name avatar").sort({ createdAt: -1 }).limit(10).lean(),
      Notification.countDocuments({ user: user._id, readAt: null }),
    ])
    return NextResponse.json({ notifications, unreadCount })
  } catch (error) {
    console.error("GET /api/notifications failed")
    return dbErrorResponse(error)
  }
}

export async function PATCH() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await connectDB()
    const user = await User.findOne({ username: (session.user as { username: string }).username })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
    await Notification.updateMany({ user: user._id, readAt: null }, { $set: { readAt: new Date() } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("PATCH /api/notifications failed")
    return dbErrorResponse(error)
  }
}
