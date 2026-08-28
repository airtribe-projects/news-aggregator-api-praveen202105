const { randomUUID } = require("node:crypto");

const usersById = new Map();
const userIdsByEmail = new Map();

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function createUser({ name, email, passwordHash, preferences }) {
  const normalizedEmail = normalizeEmail(email);
  if (userIdsByEmail.has(normalizedEmail)) {
    return null;
  }

  const user = {
    id: randomUUID(),
    name,
    email: normalizedEmail,
    passwordHash,
    preferences: [...preferences],
  };

  usersById.set(user.id, user);
  userIdsByEmail.set(normalizedEmail, user.id);
  return user;
}

function findUserByEmail(email) {
  const userId = userIdsByEmail.get(normalizeEmail(email));
  return userId ? usersById.get(userId) : undefined;
}

function findUserById(id) {
  return usersById.get(id);
}

function updateUserPreferences(id, preferences) {
  const user = usersById.get(id);
  if (!user) {
    return null;
  }

  user.preferences = [...preferences];
  return user;
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  updateUserPreferences,
};
