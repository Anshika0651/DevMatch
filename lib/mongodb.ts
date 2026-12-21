import mongoose from "mongoose"

type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }
const globalWithMongoose = globalThis as typeof globalThis & { mongoose?: MongooseCache }
const cached = globalWithMongoose.mongoose || { conn: null, promise: null }
globalWithMongoose.mongoose = cached

export async function connectDB() {
  if (cached.conn) return cached.conn

  const MONGODB_URI = process.env.MONGODB_URI
  if (!MONGODB_URI) throw new Error("MONGODB_URI is not configured")

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        family: 4,
      })
      .then((mongooseInstance) => {
        return mongooseInstance
      })
      .catch((err) => {
        cached.promise = null
        console.error("MongoDB connection failed")
        throw err
      })
  }

  cached.conn = await cached.promise
  return cached.conn
}
