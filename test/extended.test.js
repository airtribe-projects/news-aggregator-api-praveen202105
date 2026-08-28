const tap = require("tap");
const supertest = require("supertest");
const app = require("../app");

const server = supertest(app);

tap.test("extended authentication and personalization behavior", async (t) => {
  const signupPayload = {
    name: "  Lois Lane  ",
    email: "LOIS@DAILYPLANET.COM",
    password: "StrongPass123!",
    preferences: ["Technology", "science", "technology"],
  };

  const signupResponse = await server.post("/users/signup").send(signupPayload);
  t.equal(signupResponse.status, 200);
  t.match(signupResponse.body.user, {
    name: "Lois Lane",
    email: "lois@dailyplanet.com",
    preferences: ["technology", "science"],
  });
  t.notOk(Object.hasOwn(signupResponse.body.user, "password"));
  t.notOk(Object.hasOwn(signupResponse.body.user, "passwordHash"));

  const duplicateResponse = await server.post("/users/signup").send({
    ...signupPayload,
    email: "lois@dailyplanet.com",
  });
  t.equal(duplicateResponse.status, 400);

  const invalidSignups = [
    {
      email: "person@example.com",
      password: "StrongPass123!",
      preferences: [],
    },
    {
      name: "Person",
      email: "not-an-email",
      password: "StrongPass123!",
      preferences: [],
    },
    {
      name: "Person",
      email: "person@example.com",
      password: "short",
      preferences: [],
    },
    {
      name: "Person",
      email: "person@example.com",
      password: "StrongPass123!",
      preferences: "technology",
    },
    {
      name: "Person",
      email: "person@example.com",
      password: "StrongPass123!",
      preferences: [""],
    },
  ];

  for (const payload of invalidSignups) {
    const response = await server.post("/users/signup").send(payload);
    t.equal(response.status, 400);
    t.type(response.body.error, "string");
  }

  const missingLoginValueResponse = await server
    .post("/users/login")
    .send({ email: "lois@dailyplanet.com" });
  t.equal(missingLoginValueResponse.status, 400);

  const unknownLoginResponse = await server.post("/users/login").send({
    email: "unknown@example.com",
    password: "StrongPass123!",
  });
  t.equal(unknownLoginResponse.status, 401);

  const loginResponse = await server.post("/users/login").send({
    email: "lois@dailyplanet.com",
    password: signupPayload.password,
  });
  t.equal(loginResponse.status, 200);
  t.type(loginResponse.body.token, "string");
  const token = loginResponse.body.token;

  const authFailures = [
    {},
    { Authorization: token },
    { Authorization: "Bearer invalid-token" },
    { Authorization: `Basic ${token}` },
  ];

  for (const headers of authFailures) {
    const response = await server.get("/users/preferences").set(headers);
    t.equal(response.status, 401);
    t.type(response.body.error, "string");
  }

  const preferencesResponse = await server
    .get("/users/preferences")
    .set("Authorization", `Bearer ${token}`);
  t.equal(preferencesResponse.status, 200);
  t.same(preferencesResponse.body.preferences, ["technology", "science"]);

  const invalidPreferencesResponse = await server
    .put("/users/preferences")
    .set("Authorization", `Bearer ${token}`)
    .send({ preferences: ["science", 42] });
  t.equal(invalidPreferencesResponse.status, 400);

  const updateResponse = await server
    .put("/users/preferences")
    .set("Authorization", `Bearer ${token}`)
    .send({ preferences: ["Sports", "technology", "sports"] });
  t.equal(updateResponse.status, 200);
  t.same(updateResponse.body.preferences, ["sports", "technology"]);

  const newsResponse = await server
    .get("/news")
    .set("Authorization", `Bearer ${token}`);
  t.equal(newsResponse.status, 200);
  t.same(newsResponse.body.news, []);
  t.equal(newsResponse.body.cached, false);
  t.match(newsResponse.body.message, /NEWS_API_KEY/);

  const clearPreferencesResponse = await server
    .put("/users/preferences")
    .set("Authorization", `Bearer ${token}`)
    .send({ preferences: [] });
  t.equal(clearPreferencesResponse.status, 200);

  const emptyNewsResponse = await server
    .get("/news")
    .set("Authorization", `Bearer ${token}`);
  t.equal(emptyNewsResponse.status, 200);
  t.same(emptyNewsResponse.body.news, []);
  t.match(emptyNewsResponse.body.message, /preference/);

  const malformedJsonResponse = await server
    .post("/users/signup")
    .set("Content-Type", "application/json")
    .send('{"name":');
  t.equal(malformedJsonResponse.status, 400);
  t.equal(malformedJsonResponse.body.error, "Request body contains invalid JSON");

  const unknownRouteResponse = await server.get("/unknown-route");
  t.equal(unknownRouteResponse.status, 404);
  t.equal(unknownRouteResponse.body.error, "Route not found");
});
