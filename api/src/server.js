import "dotenv/config";

import cors from "cors";
import express from "express";
import helmet from "helmet";
import { z } from "zod";

import { connectDatabase, disconnectDatabase } from "./database/connection.js";
import { healthRouter } from "./routes/health.js";

const environmentSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().min(1).optional(),
  ),
  CORS_ORIGINS: z
    .string()
    .min(1)
    .default(
      "http://localhost:8080,https://zilence-team.lovable.app,https://zilence-team-psi.vercel.app",
    ),
});

const parsedEnvironment = environmentSchema.safeParse(process.env);

if (!parsedEnvironment.success) {
  console.error("Configuração de ambiente inválida. Verifique PORT, MONGODB_URI e CORS_ORIGINS.");
  process.exit(1);
}

const environment = parsedEnvironment.data;
const allowedOrigins = new Set(
  environment.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

if (allowedOrigins.size === 0) {
  console.error("CORS_ORIGINS precisa conter ao menos uma origem autorizada.");
  process.exit(1);
}

for (const origin of allowedOrigins) {
  try {
    const url = new URL(origin);
    if (!["http:", "https:"].includes(url.protocol) || url.origin !== origin) {
      throw new Error("Origem inválida");
    }
  } catch {
    console.error(
      "CORS_ORIGINS contém uma origem inválida. Use apenas protocolo, domínio e porta.",
    );
    process.exit(1);
  }
}

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      const error = new Error("Origem não autorizada.");
      error.statusCode = 403;
      error.code = "ORIGIN_NOT_ALLOWED";
      callback(error);
    },
    methods: ["GET"],
    optionsSuccessStatus: 204,
  }),
);
app.use(express.json({ limit: "10kb" }));

app.use("/health", healthRouter);

app.use((_request, response) => {
  response.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Rota não encontrada.",
    },
  });
});

app.use((error, _request, response, _next) => {
  const receivedStatus = Number(error?.statusCode ?? error?.status);
  const statusCode =
    Number.isInteger(receivedStatus) && receivedStatus >= 400 && receivedStatus <= 599
      ? receivedStatus
      : 500;
  const isOriginError = error?.code === "ORIGIN_NOT_ALLOWED";

  if (statusCode >= 500) {
    console.error("Erro interno na API.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
  }

  response.status(statusCode).json({
    error: {
      code: isOriginError
        ? "ORIGIN_NOT_ALLOWED"
        : statusCode >= 500
          ? "INTERNAL_ERROR"
          : "INVALID_REQUEST",
      message: isOriginError
        ? "Origem não autorizada."
        : statusCode >= 500
          ? "Não foi possível concluir a solicitação."
          : "Solicitação inválida.",
    },
  });
});

const server = app.listen(environment.PORT, "0.0.0.0", () => {
  console.info(`ZILENCE API ouvindo na porta ${environment.PORT}.`);
  void connectDatabase(environment.MONGODB_URI);
});

server.on("error", () => {
  console.error("Não foi possível iniciar a API. Verifique a porta configurada.");
  process.exit(1);
});

let shuttingDown = false;

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`${signal} recebido. Encerrando a API.`);

  server.close(async () => {
    try {
      await disconnectDatabase();
      process.exit(0);
    } catch {
      process.exit(1);
    }
  });

  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
