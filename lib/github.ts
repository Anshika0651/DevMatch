interface GitHubProfile {
  id: number
  login: string
  name: string | null
  avatar_url: string
  bio: string | null
  location: string | null
  followers: number
  public_repos: number
  html_url: string
}

interface GitHubRepo {
  name: string
  description: string | null
  stargazers_count: number
  language: string | null
  html_url: string
  pushed_at: string | null
  fork: boolean
}

async function fetchReadme(username: string, repo: string, accessToken: string): Promise<string> {
  try {
    const response = await fetch(`https://api.github.com/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}/readme`, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github.raw+json" },
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) return ""
    return (await response.text()).slice(0, 1800)
  } catch {
    return ""
  }
}

async function githubJson<T>(url: string, accessToken: string): Promise<T> {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(12_000),
  })
  if (!response.ok) {
    const message = response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0"
      ? "GitHub API rate limit reached. Try syncing again later."
      : `GitHub API request failed (${response.status}).`
    throw new Error(message)
  }
  return response.json() as Promise<T>
}

export async function fetchGitHubProfile(username: string, accessToken: string) {
  const [profileResult, reposResult] = await Promise.allSettled([
    githubJson<GitHubProfile>(`https://api.github.com/users/${encodeURIComponent(username)}`, accessToken),
    githubJson<GitHubRepo[]>(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=50&sort=updated`, accessToken),
  ])
  if (profileResult.status === "rejected" || !profileResult.value?.id) {
    throw new Error(profileResult.status === "rejected" ? profileResult.reason.message : "GitHub profile was empty.")
  }
  const profile = profileResult.value
  const repos = reposResult.status === "fulfilled" && Array.isArray(reposResult.value) ? reposResult.value : []
  const languageCounts: Record<string, number> = {}
  for (const repo of repos) if (repo.language) languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1
  const topLanguages = Object.entries(languageCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([language]) => language)
  const selectedRepos = [...repos].filter((repo) => !repo.fork).sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 5)
  const readmes = await Promise.allSettled(selectedRepos.map((repo) => fetchReadme(profile.login, repo.name, accessToken)))
  const topRepos = selectedRepos.map((repo, index) => ({
    name: repo.name,
    description: repo.description || "",
    stars: repo.stargazers_count || 0,
    language: repo.language || "",
    url: repo.html_url,
    readmeExcerpt: readmes[index].status === "fulfilled" ? readmes[index].value : "",
  }))
  const pushDates = repos.map((repo) => repo.pushed_at ? new Date(repo.pushed_at).getTime() : 0).filter(Number.isFinite)
  return {
    githubId: String(profile.id), username: profile.login, name: profile.name || profile.login,
    avatar: profile.avatar_url, bio: profile.bio || "", location: profile.location || "", topLanguages,
    followers: profile.followers || 0, publicRepos: profile.public_repos || 0, githubUrl: profile.html_url,
    topRepos, totalStars: repos.reduce((total, repo) => total + (repo.stargazers_count || 0), 0),
    lastPushDate: pushDates.length ? new Date(Math.max(...pushDates)) : null,
    reposSyncOk: reposResult.status === "fulfilled" && Array.isArray(reposResult.value),
  }
}
