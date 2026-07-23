const express = require("express");
const path = require("path");

const recordsRoutes = require("./routes/recordsRoutes");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const { ensureDataReady } = require("./services/recordsService");

function createApp() {
  const app = express();
  const rootDir = path.resolve(__dirname, "..");

  app.use(express.json());
  app.use(express.static(path.join(rootDir, "public", "frontend")));

  ensureDataReady();
  app.use("/api/records", recordsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
