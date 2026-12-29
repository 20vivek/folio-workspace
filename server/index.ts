import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import { fail, importText, serialize, title } from "./validation";
type User = { id: string; name: string; email: string };
const api = new Hono<{
  Bindings: { DB: D1Database };
  Variables: { user: User };
}>().basePath("/api");
api.onError((e, c) =>
  e instanceof HTTPException
    ? c.json({ error: e.message }, e.status)
    : c.json({ error: "Service unavailable. Please retry." }, 500),
);
api.notFound((c) => c.json({ error: "Not found" }, 404));
api.get("/health", async (c) => {
  await c.env.DB.prepare("SELECT 1").first();
  return c.json({ ok: true });
});
api.get("/users", async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT id,name,email FROM users ORDER BY created_at,rowid",
      ).all()
    ).results,
  ),
);
api.use(
  "*",
  bodyLimit({
    maxSize: 1900000,
    onError: (c) => c.json({ error: "Request too large." }, 413),
  }),
);
api.use("*", async (c, next) => {
  const user = await c.env.DB.prepare(
    "SELECT id,name,email FROM users WHERE id=?",
  )
    .bind(c.req.header("X-Demo-User") || "")
    .first<User>();
  if (!user) fail("Select a demo account.", 401);
  c.set("user", user);
  c.header("Cache-Control", "no-store");
  await next();
});
api.get("/me", (c) => c.json(c.get("user")));
const access =
  "(owner_id=? OR EXISTS(SELECT 1 FROM shares WHERE document_id=documents.id AND user_id=?))";
const path = "/documents";
api.get(path, async (c) => {
  const uid = c.get("user").id;
  return c.json(
    (
      await c.env.DB.prepare(
        "SELECT id,title,owner_id,updated_at,revision FROM documents WHERE " +
          access +
          " ORDER BY updated_at DESC,rowid DESC",
      )
        .bind(uid, uid)
        .all()
    ).results,
  );
});
api.post("/documents/:action?", async (c) => {
  const action = c.req.param("action");
  if (action && action !== "import") fail("Not found", 404);
  const { name, content } = action
    ? await importText(c.req.raw)
    : {
        name: "Untitled document",
        content: { type: "doc", content: [{ type: "paragraph" }] },
      };
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    "INSERT INTO documents(id,owner_id,title,content) VALUES(?,?,?,?)",
  )
    .bind(id, c.get("user").id, name, serialize(content))
    .run();
  return c.json({ id }, 201);
});
const item = "/documents/:id";
api.get(item, async (c) => {
  const uid = c.get("user").id;
  const doc = await c.env.DB.prepare(
    "SELECT * FROM documents WHERE id=? AND " + access,
  )
    .bind(c.req.param("id"), uid, uid)
    .first<{ content: string }>();
  if (!doc) fail("Document unavailable or access revoked.", 404);
  return c.json({ ...doc, content: JSON.parse(doc.content) });
});
async function body(req: Request) {
  const value = await req.json().catch(() => null);
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail("Expected a JSON object.");
  return value as Record<string, unknown>;
}
api.patch(item, async (c) => {
  const uid = c.get("user").id,
    id = c.req.param("id"),
    data = await body(c.req.raw);
  if (
    !Number.isSafeInteger(data.revision) ||
    !("title" in data || "content" in data) ||
    Object.keys(data).some((k) => !["title", "content", "revision"].includes(k))
  )
    fail("Supply revision and title or content.");
  const name = "title" in data ? title(data.title) : null;
  const content = "content" in data ? serialize(data.content) : null;
  // Check permissions and revision in the same write, including after revocation.
  const result = await c.env.DB.prepare(
    "UPDATE documents SET title=coalesce(?,title),content=coalesce(?,content),revision=revision+1,updated_at=strftime('%Y-%m-%d %H:%M:%f','now') WHERE id=? AND revision=? AND " +
      access +
      " AND (? IS NULL OR owner_id=?) RETURNING revision,updated_at,title",
  )
    .bind(name, content, id, data.revision, uid, uid, name, uid)
    .first();
  if (result) return c.json(result);
  const row = await c.env.DB.prepare(
    "SELECT owner_id FROM documents WHERE id=? AND " + access,
  )
    .bind(id, uid, uid)
    .first();
  if (!row) fail("Document unavailable or access revoked.", 404);
  if (name && row.owner_id !== uid) fail("Only owners can rename.", 403);
  fail("Newer version saved. Copy your edits before reloading.", 409);
});
const shares = "/documents/:id/shares";
api.use("/documents/:id/shares/*", async (c, next) => {
  if (
    !(await c.env.DB.prepare(
      "SELECT 1 FROM documents WHERE id=? AND owner_id=?",
    )
      .bind(c.req.param("id"), c.get("user").id)
      .first())
  )
    fail("Only owners manage access.", 403);
  await next();
});
api.get(shares, async (c) =>
  c.json(
    (
      await c.env.DB.prepare("SELECT user_id FROM shares WHERE document_id=?")
        .bind(c.req.param("id"))
        .all()
    ).results.map((r) => r.user_id),
  ),
);
api.post(shares, async (c) => {
  const { userId } = await body(c.req.raw);
  if (
    typeof userId !== "string" ||
    userId === c.get("user").id ||
    !(await c.env.DB.prepare("SELECT id FROM users WHERE id=?")
      .bind(userId)
      .first())
  )
    fail("Select another demo user.");
  const result = await c.env.DB.prepare(
    "INSERT OR IGNORE INTO shares(document_id,user_id) VALUES(?,?)",
  )
    .bind(c.req.param("id"), userId)
    .run();
  if (!result.meta.changes) fail("Already shared.", 409);
  return c.json({ userId }, 201);
});
api.delete("/documents/:id/shares/:recipient", async (c) => {
  await c.env.DB.prepare("DELETE FROM shares WHERE document_id=? AND user_id=?")
    .bind(c.req.param("id"), c.req.param("recipient"))
    .run();
  return c.body(null, 204);
});
export default api;
