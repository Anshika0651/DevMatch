import assert from "node:assert/strict"
import test from "node:test"
import { cosineSimilarity, hybridMatchScore, similarityPercent } from "./similarity.ts"

test("cosine similarity is 1 for equal vectors", () => {
  assert.equal(cosineSimilarity([1, 2, 3], [1, 2, 3]), 1)
})

test("cosine similarity is 0 for orthogonal vectors", () => {
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0)
})

test("cosine similarity is -1 for opposite vectors", () => {
  assert.equal(cosineSimilarity([1, 0], [-1, 0]), -1)
})

test("empty, zero, mismatched, and invalid vectors safely return 0", () => {
  assert.equal(cosineSimilarity([], []), 0)
  assert.equal(cosineSimilarity([0, 0], [1, 1]), 0)
  assert.equal(cosineSimilarity([1], [1, 2]), 0)
  assert.equal(cosineSimilarity([Number.NaN], [1]), 0)
})

test("similarity percentages clamp to 0 through 100", () => {
  assert.equal(similarityPercent(-1), 0)
  assert.equal(similarityPercent(0), 50)
  assert.equal(similarityPercent(1), 100)
  assert.equal(similarityPercent(3), 100)
})

test("hybrid matching keeps rule score dominant at default-style weights", () => {
  assert.equal(hybridMatchScore(80, -1, 0.8, 0.2), 64)
  assert.equal(hybridMatchScore(80, 1, 0.8, 0.2), 84)
})
