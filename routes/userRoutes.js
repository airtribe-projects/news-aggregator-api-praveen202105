const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authenticate = require("../middlewares/authenticate");
const {
  validateLogin,
  validatePreferencesPayload,
  validateSignup,
} = require("../middlewares/validation");
const {
  createUser,
  findUserByEmail,
  updateUserPreferences,
} = require("../models/userStore");

const router = express.Router();

router.post("/signup", async (req, res, next) => {
  const validation = validateSignup(req.body);
  if (validation.error) {
    return res.status(400).json({ error: validation.error });
  }

  if (findUserByEmail(validation.value.email)) {
    return res.status(400).json({ error: "A user with this email already exists" });
  }

  try {
    const passwordHash = await bcrypt.hash(validation.value.password, 10);
    const user = createUser({
      name: validation.value.name,
      email: validation.value.email,
      passwordHash,
      preferences: validation.value.preferences,
    });

    if (!user) {
      return res
        .status(400)
        .json({ error: "A user with this email already exists" });
    }

    return res.status(200).json({
      message: "User created successfully",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        preferences: [...user.preferences],
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  const validation = validateLogin(req.body);
  if (validation.error) {
    return res.status(400).json({ error: validation.error });
  }

  const user = findUserByEmail(validation.value.email);
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  try {
    const matches = await bcrypt.compare(
      validation.value.password,
      user.passwordHash,
    );
    if (!matches) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { email: user.email },
      process.env.JWT_SECRET || "development-only-secret-change-me",
      {
        subject: user.id,
        expiresIn: process.env.JWT_EXPIRES_IN || "1h",
      },
    );

    return res.status(200).json({ token });
  } catch (error) {
    return next(error);
  }
});

router.get("/preferences", authenticate, (req, res) => {
  res.status(200).json({ preferences: [...req.user.preferences] });
});

router.put("/preferences", authenticate, (req, res) => {
  const validation = validatePreferencesPayload(req.body);
  if (validation.error) {
    return res.status(400).json({ error: validation.error });
  }

  const user = updateUserPreferences(req.user.id, validation.value);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  return res.status(200).json({
    message: "Preferences updated successfully",
    preferences: [...user.preferences],
  });
});

module.exports = router;
