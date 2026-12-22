import { createHash } from "node:crypto"
import { getAIProvider } from "./provider"

export type ProfileSource = {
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

export function profileContentHash(profile: ProfileSource): string {
  return hashProfileDocument(buildProfileDocument(profile))
}

export function needsEmbedding(contentHash: string, storedHash?: string, updatedAt?: Date | string | null, now = Date.now()): boolean {
  if (!storedHash || contentHash !== storedHash || !updatedAt) return true
  const timestamp = new Date(updatedAt).getTime()
  return !Number.isFinite(timestamp) || now - timestamp >= 7 * 24 * 60 * 60 * 1000
}

export async function createEmbeddingUpdate(profile: ProfileSource & {
  embedding?: number[]
  embeddingModel?: string
  contentHash?: string
  embeddingUpdatedAt?: Date | string | null
}) {
  const provider = getAIProvider()
  if (!provider.available || !provider.embeddingModel) return null
  const document = buildProfileDocument(profile)
  const contentHash = hashProfileDocument(document)
  const outdated = !profile.embedding?.length || profile.embeddingModel !== provider.embeddingModel || needsEmbedding(contentHash, profile.contentHash, profile.embeddingUpdatedAt)
  if (!outdated) return null
  const embedding = await provider.embed(document)
  return embedding ? { embedding, embeddingModel: provider.embeddingModel, contentHash, embeddingUpdatedAt: new Date() } : null
}
