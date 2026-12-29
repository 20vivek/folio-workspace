import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const state = mkdtempSync(join(tmpdir(), "folio-"));
const db = " --local --persist-to " + state;
export default defineConfig({
  testMatch: "**/*.spec.ts",
  timeout: 70000,
  expect: { timeout: 5000 },
  use: {
    channel: "chrome",
    baseURL: "http://127.0.0.1:8791",
    viewport: { width: 1366, height: 864 },
  },
  webServer: {
    command:
      "npm run build && npm run db:migrate -- --persist-to " +
      state +
      " && npm run db:seed -- --persist-to " +
      state +
      " && wrangler dev" +
      db +
      " --port 8791",
    url: "http://127.0.0.1:8791/api/health",
  },
});
