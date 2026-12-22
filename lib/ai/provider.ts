export interface AIProvider {
  name: string
  available: boolean
  embed(input: string): Promise<number[] | null>
  generate(input: string, instructions: string): Promise<string | null>
}

class DisabledProvider implements AIProvider {
  name = process.env.AI_PROVIDER || "openai"
  available = false
  async embed() { return null }
  async generate() { return null }
}

class OpenAIProvider implements AIProvider {
  name = "openai"
  available = true
  private apiKey = process.env.OPENAI_API_KEY!
  private embeddingModel = process.env.EMBEDDING_MODEL || "text-embedding-3-small"
  private llmModel = process.env.LLM_MODEL || "gpt-5.4-mini"

  async embed(input: string): Promise<number[] | null> {
    if (!input.trim()) return null
    const response = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: this.embeddingModel, input: input.slice(0, 24_000), encoding_format: "float" }),
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) throw new Error(`Embedding provider request failed (${response.status}).`)
    const data: unknown = await response.json()
    if (!data || typeof data !== "object" || !("data" in data)) return null
    const vector = (data as { data?: { embedding?: unknown }[] }).data?.[0]?.embedding
    return Array.isArray(vector) && vector.every((value) => typeof value === "number") ? vector : null
  }

  async generate(input: string, instructions: string): Promise<string | null> {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: this.llmModel, instructions, input: input.slice(0, 12_000), max_output_tokens: 500 }),
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) throw new Error(`Text generation request failed (${response.status}).`)
    const data: unknown = await response.json()
    if (!data || typeof data !== "object" || !("output" in data)) return null
    const output = (data as { output?: { content?: { type?: string; text?: string }[] }[] }).output || []
    const text = output.flatMap((item) => item.content || []).filter((part) => part.type === "output_text").map((part) => part.text || "").join("\n").trim()
    return text || null
  }
}

export function getAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER || "openai"
  if (provider === "openai" && process.env.OPENAI_API_KEY) return new OpenAIProvider()
  return new DisabledProvider()
}

export function getHybridWeights() {
  const read = (key: string, fallback: number) => {
    const value = Number(process.env[key])
    return Number.isFinite(value) && value >= 0 ? value : fallback
  }
  let rule = read("MATCH_RULE_WEIGHT", 0.8)
  let interest = read("MATCH_INTEREST_WEIGHT", 0.2)
  if (rule + interest === 0) { rule = 0.8; interest = 0.2 }
  const sum = rule + interest
  return { rule: rule / sum, interest: interest / sum }
}
