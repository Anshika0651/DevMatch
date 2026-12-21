import { NextResponse } from "next/server"

export function dbErrorResponse(error: unknown) {
  console.error("Database operation failed")

  return NextResponse.json(
    {
      error: "Database connection failed",
      details:
        "Could not connect to MongoDB. Check your MONGODB_URI in .env.local and ensure your Atlas cluster is running.",
    },
    { status: 503 }
  )
}
