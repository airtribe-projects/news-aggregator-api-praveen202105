const DEFAULT_NEWS_API_URL = "https://newsapi.org/v2/everything";
const newsCache = new Map();

class NewsProviderError extends Error {
  constructor(message, statusCode = 502) {
    super(message);
    this.name = "NewsProviderError";
    this.statusCode = statusCode;
  }
}

function readPositiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeArticle(article) {
  return {
    title: article.title || "Untitled article",
    description: article.description || null,
    url: article.url || null,
    source: article.source?.name || "Unknown source",
    author: article.author || null,
    publishedAt: article.publishedAt || null,
    imageUrl: article.urlToImage || null,
  };
}

function createCacheKey(preferences) {
  return [...new Set(preferences.map((item) => item.trim().toLowerCase()))]
    .sort()
    .join("|");
}

async function fetchPersonalizedNews(
  preferences,
  { fetchImpl = globalThis.fetch, now = Date.now } = {},
) {
  const apiKey = process.env.NEWS_API_KEY;
  if (!apiKey) {
    return { articles: [], cached: false, providerConfigured: false };
  }

  if (typeof fetchImpl !== "function") {
    throw new NewsProviderError("The server cannot contact the news provider");
  }

  const cacheKey = createCacheKey(preferences);
  const cacheTtlMs = readPositiveNumber(
    process.env.NEWS_CACHE_TTL_MS,
    5 * 60 * 1000,
  );
  const cached = newsCache.get(cacheKey);
  const currentTime = now();

  if (cached && currentTime - cached.createdAt < cacheTtlMs) {
    return {
      articles: cached.articles,
      cached: true,
      providerConfigured: true,
    };
  }

  const url = new URL(process.env.NEWS_API_URL || DEFAULT_NEWS_API_URL);
  url.searchParams.set("q", preferences.join(" OR "));
  url.searchParams.set("language", "en");
  url.searchParams.set("sortBy", "publishedAt");
  url.searchParams.set("pageSize", "20");
  url.searchParams.set("apiKey", apiKey);

  const timeoutMs = readPositiveNumber(process.env.NEWS_API_TIMEOUT_MS, 5000);

  let response;
  try {
    response = await fetchImpl(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new NewsProviderError("The news provider could not be reached");
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new NewsProviderError("The news provider returned invalid JSON");
  }

  if (!response.ok || !Array.isArray(payload.articles)) {
    throw new NewsProviderError("The news provider request failed");
  }

  const articles = payload.articles.map(normalizeArticle);
  newsCache.set(cacheKey, { createdAt: currentTime, articles });

  return { articles, cached: false, providerConfigured: true };
}

function clearNewsCache() {
  newsCache.clear();
}

module.exports = {
  NewsProviderError,
  clearNewsCache,
  fetchPersonalizedNews,
};
