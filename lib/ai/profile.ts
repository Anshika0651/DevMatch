import { createHash } from "node:crypto"

type ProfileSource = {
  topLanguages?: string[]
  bio?: string
  goals?: string
  topRepos?: { name?: string; description?: string; readmeExcerpt?: string }[]
}

export function buildProfileDocument(profile: ProfileSource): string {
  const repos = (profile.topRepos || []).slice(0, 5).map((repo) => [
    `Repository: ${repo.name || ""}`,
    `Description: ${repo.description || ""}`,
    `README excerpt: ${(repo.readmeExcerpt || "").slice(0, 1800)}`,
  ].join("\n"))
  return [
    `Languages: ${(profile.topLanguages || []).join(", ")}`,
    `Bio: ${(profile.bio || "").slice(0, 600)}`,
    `Project goals and interests: ${(profile.goals || "").slice(0, 1200)}`,
    ...repos,
  ].join("\n\n").slice(0, 12_000)
}

export function hashProfileDocument(document: string): string {
  return createHash("sha256").update(document).digest("hex")
}

export function needsEmbedding(currentHash: string, storedHash?: string, updatedAt?: Date | string | null, now = Date.now()): boolean {
  if (!storedHash || currentHash !== storedHash || !updatedAt) return true
  const timestamp = new Date(updatedAt).getTime()
  return !Number.isFinite(timestamp) || now - timestamp >= 7 * 24 * 60 * 60 * 1000
}
