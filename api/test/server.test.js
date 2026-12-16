import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import net from "node:net";
import { after, before, test } from "node:test";

let child;
let baseUrl;

before(async () => {
  const socket = net.createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  baseUrl = `http://127.0.0.1:${port}`;

  child = spawn(process.execPath, ["src/server.js"], {
    cwd: new URL("../", import.meta.url),
    env: {
      ...process.env,
      PORT: String(port),
      MONGODB_URI: "",
      CORS_ORIGINS: "https://zilence-team.lovable.app",
      DOTENV_CONFIG_PATH: "/dev/null",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("API não iniciou")), 10_000);
    child.once("error", reject);
    child.once("exit", () => reject(new Error("API encerrou antes de iniciar")));
    child.stdout.on("data", (data) => {
      if (data.toString().includes("ZILENCE API ouvindo")) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
});

after(async () => {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exited = once(child, "exit");
    child.kill("SIGTERM");
    await exited;
  }
});

test("inicia com URI vazia e informa banco não configurado sem credenciais", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.deepEqual(body.database, {
    configured: false,
    connected: false,
    status: "not_configured",
  });
  assert.deepEqual(Object.keys(body).sort(), ["database", "service", "status", "timestamp"]);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-powered-by"), null);
  assert.ok(response.headers.get("x-content-type-options"));
});

test("permite apenas a origem configurada, sem wildcard", async () => {
  const origin = "https://zilence-team.lovable.app";
  const response = await fetch(`${baseUrl}/health`, { headers: { Origin: origin } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
});

test("nega origens não autorizadas", async () => {
  const response = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "https://unauthorized.example" },
  });
  assert.equal(response.status, 403);
  assert.equal(response.headers.get("access-control-allow-origin"), null);
  assert.equal((await response.json()).error.code, "ORIGIN_NOT_ALLOWED");
});

test("não cria endpoints de dados fictícios", async () => {
  const response = await fetch(`${baseUrl}/players`);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, "NOT_FOUND");
});
