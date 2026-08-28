const tap = require("tap");
const {
  NewsProviderError,
  clearNewsCache,
  fetchPersonalizedNews,
} = require("../services/newsService");

tap.test("news service integrates with and caches NewsAPI responses", async (t) => {
  const originalApiKey = process.env.NEWS_API_KEY;
  process.env.NEWS_API_KEY = "test-api-key";
  clearNewsCache();

  t.teardown(() => {
    clearNewsCache();
    if (originalApiKey === undefined) {
      delete process.env.NEWS_API_KEY;
    } else {
      process.env.NEWS_API_KEY = originalApiKey;
    }
  });

  let requestCount = 0;
  let requestedUrl;
  const mockFetch = async (url) => {
    requestCount += 1;
    requestedUrl = url;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        status: "ok",
        articles: [
          {
            title: "A new discovery",
            description: "Scientists report a new result",
            url: "https://example.com/discovery",
            source: { name: "Example News" },
            author: "Reporter",
            publishedAt: "2026-08-28T10:00:00Z",
            urlToImage: "https://example.com/image.jpg",
          },
        ],
      }),
    };
  };

  const firstResponse = await fetchPersonalizedNews(
    ["science", "technology"],
    { fetchImpl: mockFetch, now: () => 1000 },
  );
  t.equal(firstResponse.cached, false);
  t.equal(firstResponse.providerConfigured, true);
  t.match(firstResponse.articles[0], {
    title: "A new discovery",
    source: "Example News",
    imageUrl: "https://example.com/image.jpg",
  });
  t.equal(requestedUrl.searchParams.get("q"), "science OR technology");
  t.equal(requestedUrl.searchParams.get("apiKey"), "test-api-key");

  const secondResponse = await fetchPersonalizedNews(
    ["technology", "science"],
    { fetchImpl: mockFetch, now: () => 2000 },
  );
  t.equal(secondResponse.cached, true);
  t.equal(requestCount, 1);
});

tap.test("news service converts provider failures to safe errors", async (t) => {
  const originalApiKey = process.env.NEWS_API_KEY;
  process.env.NEWS_API_KEY = "test-api-key";
  clearNewsCache();

  t.teardown(() => {
    clearNewsCache();
    if (originalApiKey === undefined) {
      delete process.env.NEWS_API_KEY;
    } else {
      process.env.NEWS_API_KEY = originalApiKey;
    }
  });

  const failingFetch = async () => ({
    ok: false,
    status: 429,
    json: async () => ({ status: "error", message: "quota exceeded" }),
  });

  await t.rejects(
    fetchPersonalizedNews(["business"], { fetchImpl: failingFetch }),
    NewsProviderError,
  );
});
