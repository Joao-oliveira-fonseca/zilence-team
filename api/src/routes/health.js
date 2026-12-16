import { Router } from "express";

import { getDatabaseStatus } from "../database/connection.js";

export const healthRouter = Router();

healthRouter.get("/", (_request, response) => {
  response.set("Cache-Control", "no-store");
  const database = getDatabaseStatus();
  const available = database.connected || !database.configured;

  response.status(available ? 200 : 503).json({
    status: available ? "ok" : "degraded",
    service: "zilence-api",
    timestamp: new Date().toISOString(),
    database,
  });
});
