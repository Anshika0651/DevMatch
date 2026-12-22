# Matching and search

## Hybrid match score

The rule score remains the anchor: complementary languages contribute up to 40 points, a shared collaboration goal contributes 30, recent activity contributes 30, and timezone overlap adds a small 10-point bonus. When both profiles have vectors, the displayed score blends 80% of the rule score with 20% of semantic similarity by default. `MATCH_RULE_WEIGHT` and `MATCH_INTEREST_WEIGHT` can adjust that balance; weights are normalized before use. The blended result is scaled back to 0–100.

The model stores two vectors. `embedding` represents the full profile document: languages, repo names and descriptions, README excerpts, bio, and goals. Natural-language search compares a query embedding to this vector. `interestEmbedding` omits the language list and represents bio, goals, project names, descriptions, and README excerpts. Browse-to-browse hybrid matching compares interest vectors while language complementarity remains a separate rule signal. This reduces the chance that two developers score highly just because they use the same languages.

Vectors are regenerated when their source document hash changes or the last embedding is at least seven days old. If `OPENAI_API_KEY` is absent, profile sync skips embedding calls, browse uses rule-based scoring, and natural-language search reports that AI search is off. Provider errors also fall back to rule-based results.

## Natural-language search

Browse embeds a query on the server, compares it to stored full-profile vectors with cosine similarity, blends that relevance with the rule score, sorts the in-memory candidate list, and returns the first page. Search results include a short reason line. Text generation is available through the provider abstraction for later reranking or richer explanations, but the initial search does not make an extra LLM call.

## Atlas Vector Search migration

For the current small corpus, the API loads candidate vectors and scores them in application memory. At larger scale, create an Atlas Vector Search index over `embedding` with the model's vector dimensions and cosine similarity. Translate the query embedding into an Atlas `$vectorSearch` stage, apply user and visibility filters in the pipeline, and return a bounded top-K set. Keep the rule score and `interestEmbedding` blend as a post-retrieval rerank so complementary skills remain prominent. Rebuild the Atlas index and all profile vectors together whenever the embedding model changes; query and stored vectors must use the same model.
