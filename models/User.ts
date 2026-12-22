import mongoose from "mongoose"

const UserSchema = new mongoose.Schema({
  githubId: { type: String, required: true, unique: true },
  username: String,
  name: String,
  avatar: String,
  bio: String,
  location: String,
  skills: [String],
  topLanguages: [String],
  lookingFor: String,
  goals: String,
  preferredRoles: { type: [String], default: [] },
  availability: String,
  timezone: String,
  githubUrl: String,
  topRepos: [{
    name: String,
    description: String,
    stars: Number,
    language: String,
    url: String,
  }],
  totalStars: { type: Number, default: 0 },
  lastPushDate: Date,
  isSeed: { type: Boolean, default: false, index: true },
  followers: Number,
  publicRepos: Number,
  lastActive: Date,
  createdAt: { type: Date, default: Date.now }
})

export default mongoose.models.User || mongoose.model("User", UserSchema)
