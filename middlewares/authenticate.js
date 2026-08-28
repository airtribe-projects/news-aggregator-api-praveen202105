const jwt = require("jsonwebtoken");
const { findUserById } = require("../models/userStore");

function authenticate(req, res, next) {
  const authorization = req.get("Authorization");
  if (!authorization) {
    return res.status(401).json({ error: "Authentication token is required" });
  }

  const [scheme, token, extra] = authorization.trim().split(/\s+/);
  if (scheme !== "Bearer" || !token || extra) {
    return res.status(401).json({ error: "Bearer token is invalid" });
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET || "development-only-secret-change-me",
    );
    const user = findUserById(payload.sub);

    if (!user) {
      return res.status(401).json({ error: "Token user no longer exists" });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ error: "Token is invalid or expired" });
  }
}

module.exports = authenticate;
