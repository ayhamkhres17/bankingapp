import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createServer as vite } from "vite";

test("parallel 401s share one refresh; business errors are never retried", async t => {
  let renewed = false, refreshes = 0, transfers = 0;
  const server = createServer((req, res) => {
    if (req.headers["x-novabank"] !== "1") return res.writeHead(403).end();
    if (req.url === "/api/auth/refresh") {
      refreshes++;
      renewed = true;
      return res.writeHead(204).end();
    }
    if (req.url === "/api/transfers") {
      transfers++;
      return res.writeHead(401).end();
    }
    if (renewed) return res.writeHead(200).end("ok");
    res.writeHead(401, { "Content-Type": "application/json" }).end('{"code":"ACCESS_REQUIRED"}');
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  process.env.VITE_API_URL = "http://127.0.0.1:" + server.address().port;
  const dev = await vite({ configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true } });
  t.after(() => dev.close());
  const { default: api } = await dev.ssrLoadModule("/src/api/api.ts");
  const responses = await Promise.all([api.get("/api/users/me"), api.get("/api/transactions")]);
  assert.ok(responses.every(r => r.data === "ok" && r.config.withCredentials));
  await assert.rejects(api.post("/api/transfers", {}));
  assert.equal(transfers, 1);
  assert.equal(refreshes, 1);
});
