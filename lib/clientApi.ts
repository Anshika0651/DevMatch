export async function readJsonResponse<T = Record<string, unknown>>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const detail = data && typeof data === "object" ? (data.details || data.error) : null
    throw new Error(typeof detail === "string" ? detail : `Request failed (${response.status})`)
  }
  return data as T
}

export async function loadCurrentUser<T = Record<string, unknown>>() {
  let response = await fetch("/api/user")
  if (response.status === 404) {
    const sync = await fetch("/api/user/sync", { method: "POST" })
    await readJsonResponse(sync)
    response = await fetch("/api/user")
  }
  return readJsonResponse<T>(response)
}

export async function loadDevelopers<T>(search = "") {
  const endpoint = `/api/users${search}`
  let response = await fetch(endpoint)
  if (response.status === 404) {
    await readJsonResponse(await fetch("/api/user/sync", { method: "POST" }))
    response = await fetch(endpoint)
  }
  return readJsonResponse<T>(response)
}
