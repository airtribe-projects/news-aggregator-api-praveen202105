const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validatePreferences(preferences) {
  if (!Array.isArray(preferences)) {
    return { error: "Preferences must be an array" };
  }

  if (preferences.length > 20) {
    return { error: "Preferences cannot contain more than 20 items" };
  }

  const normalized = [];
  for (const preference of preferences) {
    if (
      typeof preference !== "string" ||
      preference.trim() === "" ||
      preference.trim().length > 50
    ) {
      return {
        error: "Each preference must be a non-empty string up to 50 characters",
      };
    }

    const value = preference.trim().toLowerCase();
    if (!normalized.includes(value)) {
      normalized.push(value);
    }
  }

  return { value: normalized };
}

function validateSignup(body) {
  if (!isObject(body)) {
    return { error: "Request body must be a JSON object" };
  }

  if (
    typeof body.name !== "string" ||
    body.name.trim() === "" ||
    body.name.trim().length > 100
  ) {
    return { error: "Name is required and must be at most 100 characters" };
  }

  if (
    typeof body.email !== "string" ||
    body.email.length > 254 ||
    !EMAIL_PATTERN.test(body.email.trim())
  ) {
    return { error: "A valid email address is required" };
  }

  if (
    typeof body.password !== "string" ||
    body.password.length < 8 ||
    body.password.length > 128
  ) {
    return { error: "Password must contain between 8 and 128 characters" };
  }

  const preferences = validatePreferences(body.preferences);
  if (preferences.error) {
    return preferences;
  }

  return {
    value: {
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      password: body.password,
      preferences: preferences.value,
    },
  };
}

function validateLogin(body) {
  if (!isObject(body)) {
    return { error: "Request body must be a JSON object" };
  }

  if (
    typeof body.email !== "string" ||
    !EMAIL_PATTERN.test(body.email.trim()) ||
    typeof body.password !== "string" ||
    body.password === ""
  ) {
    return { error: "Valid email and password values are required" };
  }

  return {
    value: {
      email: body.email.trim().toLowerCase(),
      password: body.password,
    },
  };
}

function validatePreferencesPayload(body) {
  if (!isObject(body)) {
    return { error: "Request body must be a JSON object" };
  }

  return validatePreferences(body.preferences);
}

module.exports = {
  validateLogin,
  validatePreferencesPayload,
  validateSignup,
};
