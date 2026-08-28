const express = require("express");
const authenticate = require("../middlewares/authenticate");
const { fetchPersonalizedNews } = require("../services/newsService");

const router = express.Router();

router.get("/", authenticate, async (req, res, next) => {
  if (req.user.preferences.length === 0) {
    return res.status(200).json({
      news: [],
      cached: false,
      message: "Add at least one preference to receive personalized news",
    });
  }

  try {
    const result = await fetchPersonalizedNews(req.user.preferences);
    const response = {
      news: result.articles,
      cached: result.cached,
    };

    if (!result.providerConfigured) {
      response.message =
        "NEWS_API_KEY is not configured; returning an empty news feed";
    }

    return res.status(200).json(response);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
