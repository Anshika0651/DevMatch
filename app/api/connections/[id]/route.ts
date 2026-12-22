import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { connectDB } from "@/lib/mongodb"
import User from "@/models/User"
import Connection from "@/models/Connection"
import Notification from "@/models/Notification"
import { dbErrorResponse } from "@/lib/dbError"
import { NextResponse } from "next/server"

export async function PATCH(request: Request, context: RouteContext<"/api/connections/[id]">) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const body: unknown = await request.json().catch(() => null)
    const status = body && typeof body === "object" && "status" in body ? (body as { status?: unknown }).status : null
    if (status !== "accepted" && status !== "declined") {
      return NextResponse.json({ error: "Status must be accepted or declined" }, { status: 400 })
    }
    await connectDB()
    const user = await User.findOne({ username: (session.user as { username: string }).username })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
    const { id } = await context.params
    const connection = await Connection.findOneAndUpdate(
      { _id: id, to: user._id, status: "pending" },
      { $set: { status } },
      { new: true },
    )
    if (!connection) return NextResponse.json({ error: "Pending request not found" }, { status: 404 })
    if (status === "accepted") {
      await Notification.create({ user: connection.from, actor: user._id, type: "accepted", connection: connection._id, text: `${user.name || user.username} accepted your connection request` }).catch(() => console.error("Connection acceptance notification failed"))
    }
    return NextResponse.json(connection)
  } catch (error) {
    console.error("PATCH /api/connections/[id] failed")
    return dbErrorResponse(error)
  }
}
