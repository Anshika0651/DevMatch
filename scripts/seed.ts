const mongoose = require("mongoose") as typeof import("mongoose")
const { loadEnvConfig } = require("@next/env") as typeof import("@next/env")

loadEnvConfig(process.cwd())

const User = mongoose.models.User || mongoose.model("User", new mongoose.Schema({
  githubId: { type: String, required: true, unique: true }, username: String, name: String, avatar: String,
  bio: String, location: String, topLanguages: [String], skills: [String], lookingFor: String, goals: String,
  topRepos: [{ name: String, description: String, stars: Number, language: String, url: String, readmeExcerpt: String }],
  githubUrl: String, followers: Number, publicRepos: Number, lastActive: Date,
  isSeed: { type: Boolean, default: false, index: true }, createdAt: { type: Date, default: Date.now },
}))

const developers = [
  ["Maya Chen", "Frontend engineer building fast, accessible design systems.", "San Francisco, USA", ["TypeScript", "React", "CSS"], "hackathon"],
  ["Lucas Moreau", "Backend developer focused on APIs, queues, and reliable services.", "Paris, France", ["Go", "PostgreSQL", "Docker"], "side-project"],
  ["Aisha Khan", "ML engineer turning research into useful product features.", "London, UK", ["Python", "PyTorch", "FastAPI"], "open-source"],
  ["Kenji Sato", "Mobile developer shipping delightful iOS and Android apps.", "Tokyo, Japan", ["Swift", "Kotlin", "Flutter"], "side-project"],
  ["Sofia Rivera", "Platform engineer who enjoys making deploys boring.", "Mexico City, Mexico", ["Kubernetes", "Terraform", "Go"], "hackathon"],
  ["Noah Williams", "Data engineer building clean pipelines and analytics tools.", "Austin, USA", ["Python", "SQL", "dbt"], "open-source"],
  ["Freya Olsen", "Product-minded frontend dev with a love for maps and climate tech.", "Copenhagen, Denmark", ["JavaScript", "Vue", "Mapbox"], "hackathon"],
  ["Arjun Mehta", "Distributed systems engineer; currently exploring event-driven apps.", "Bengaluru, India", ["Java", "Kafka", "Kubernetes"], "side-project"],
  ["Camila Costa", "Full-stack builder, open-source maintainer, and weekend hacker.", "São Paulo, Brazil", ["TypeScript", "Next.js", "MongoDB"], "open-source"],
  ["Ethan Park", "Computer vision researcher making practical tools for creators.", "Seoul, South Korea", ["Python", "OpenCV", "PyTorch"], "hackathon"],
  ["Amara Okafor", "DevOps and SRE engineer interested in observability.", "Lagos, Nigeria", ["Go", "Prometheus", "AWS"], "side-project"],
  ["Theo Martin", "Backend developer working on secure payments and fintech.", "Berlin, Germany", ["Rust", "PostgreSQL", "Redis"], "open-source"],
  ["Linh Nguyen", "UX-minded mobile engineer who prototypes quickly.", "Ho Chi Minh City, Vietnam", ["Kotlin", "React Native", "TypeScript"], "hackathon"],
  ["Zara Ali", "Data scientist focused on public health and responsible AI.", "Toronto, Canada", ["Python", "R", "Pandas"], "side-project"],
  ["Oliver Smith", "Frontend engineer building collaborative web products.", "Melbourne, Australia", ["React", "TypeScript", "GraphQL"], "open-source"],
  ["Isabella Rossi", "Cloud infrastructure developer working on developer tooling.", "Milan, Italy", ["Terraform", "AWS", "Python"], "hackathon"],
  ["Mateo García", "Game and graphics programmer, happiest close to the metal.", "Madrid, Spain", ["C++", "Rust", "Vulkan"], "side-project"],
  ["Nina Petrova", "ML platform engineer helping teams ship models safely.", "Sofia, Bulgaria", ["Python", "Docker", "Kubernetes"], "open-source"],
  ["David Kimani", "Backend and API developer building tools for local communities.", "Nairobi, Kenya", ["Node.js", "PostgreSQL", "Redis"], "hackathon"],
  ["Elena Fischer", "Accessibility-focused web developer and design systems contributor.", "Vienna, Austria", ["TypeScript", "Svelte", "CSS"], "open-source"],
] as const

// Synthetic repository examples give seeded profiles varied, clearly fictional project evidence.
const syntheticProjects = [
  { name: "rag-notes", description: "RAG chatbot with FastAPI, embeddings, and source citations.", readmeExcerpt: "Synthetic demo: ingest Markdown notes, index chunks, and answer questions with citations." },
  { name: "react-metrics", description: "Accessible React dashboard for live product analytics.", readmeExcerpt: "Synthetic demo: typed chart widgets, responsive layouts, and a reusable component system." },
  { name: "rust-workbench", description: "Rust CLI for validating and transforming local project data.", readmeExcerpt: "Synthetic demo: subcommands, streaming input, structured errors, and fast local processing." },
  { name: "flutter-fieldbook", description: "Flutter mobile app for offline field notes and team sync.", readmeExcerpt: "Synthetic demo: cross-platform screens, local-first storage, and background sync." },
  { name: "stream-pipeline", description: "Data pipeline for cleaning event streams and publishing metrics.", readmeExcerpt: "Synthetic demo: scheduled ingestion, schema checks, warehouse transforms, and monitoring." },
] as const

async function main() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error("MONGODB_URI is required to seed developers.")
  await mongoose.connect(uri, { dbName: "devMatch", serverSelectionTimeoutMS: 10_000 })
  try {
    if (process.argv.includes("--clear")) {
      const result = await User.deleteMany({ isSeed: true })
      console.log(`Removed ${result.deletedCount} seeded developers from devMatch.`)
      return
    }
    const now = Date.now()
    const writes = developers.map(([name, bio, location, topLanguages, lookingFor], index) => {
      const githubId = `devmatch-seed-${String(index + 1).padStart(3, "0")}`
      const username = `devmatch-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`
      return {
        updateOne: {
          filter: { githubId },
          update: { $set: {
            githubId, username, name, bio, location, topLanguages, skills: topLanguages,
            lookingFor, goals: `Looking for a ${lookingFor} collaborator.`,
            topRepos: [0, 1].map((offset) => {
              const project = syntheticProjects[(index + offset) % syntheticProjects.length]
              return { ...project, stars: (index * 13 + offset * 7) % 85, language: topLanguages[offset % topLanguages.length], url: `https://github.com/${username}/${project.name}` }
            }),
            avatar: `https://avatars.githubusercontent.com/u/${100000 + index}?v=4`,
            githubUrl: `https://github.com/${username}`, followers: 25 + (index * 37) % 1200,
            publicRepos: 8 + (index * 7) % 90,
            lastActive: new Date(now - ((index * 3) % 61) * 86_400_000), isSeed: true,
          } },
          upsert: true,
        },
      }
    })
    await User.bulkWrite(writes)
    console.log(`Processed ${developers.length} seeded developers in devMatch.`)
  } finally {
    await mongoose.disconnect()
  }
}

main().catch(async () => {
  if (!process.env.MONGODB_URI) {
    console.error("Seed failed: MONGODB_URI is missing. Add it to .env.local or the process environment.")
  } else {
    console.error("Seed failed to connect to MongoDB. Confirm the URI targets devMatch and the cluster allows this connection; details are omitted to protect credentials.")
  }
  await mongoose.disconnect().catch(() => undefined)
  process.exitCode = 1
})
