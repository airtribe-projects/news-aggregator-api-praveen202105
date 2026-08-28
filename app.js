require("dotenv").config({ quiet: true });

const express = require("express");
const userRoutes = require("./routes/userRoutes");
const newsRoutes = require("./routes/newsRoutes");
const { NewsProviderError } = require("./services/newsService");

const app = express();

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.status(200).json({ message: "Welcome to the News Aggregator API" });
});

app.use("/users", userRoutes);
app.use("/news", newsRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Request body contains invalid JSON" });
  }

  if (error instanceof NewsProviderError) {
    return res.status(error.statusCode).json({ error: error.message });
  }

  console.error(error);
  return res.status(500).json({ error: "Internal server error" });
});

if (require.main === module) {
  const configuredPort = Number.parseInt(process.env.PORT, 10);
  const port =
    Number.isInteger(configuredPort) && configuredPort > 0
      ? configuredPort
      : 3000;

  app.listen(port, () => {
    console.log(`Server is listening on ${port}`);
  });
}

module.exports = app;
