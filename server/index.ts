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
// Public access is a floor. A named editor retains write access on a view link.
const role = `CASE WHEN owner_id=? THEN 'owner'
 WHEN public_access='editor' THEN 'editor'
 ELSE coalesce((SELECT permission FROM shares WHERE document_id=documents.id AND user_id=?),public_access) END`;
const access = "(" + role + ") != 'private'";
const path = "/documents";
api.get(path, async (c) => {
  const uid = c.get("user").id;
  return c.json(
    (
      await c.env.DB.prepare(
        "SELECT id,title,owner_id,updated_at,revision,public_access," +
          role +
          " AS role FROM documents WHERE " +
          access +
          " ORDER BY updated_at DESC,rowid DESC",
      )
        .bind(uid, uid, uid, uid)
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
  const uid = c.req.query("public") === "1" ? "" : c.get("user").id;
  const doc = await c.env.DB.prepare(
    "SELECT *, " + role + " AS role FROM documents WHERE id=? AND " + access,
  )
    .bind(uid, uid, c.req.param("id"), uid, uid)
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
  const uid = c.req.query("public") === "1" ? "" : c.get("user").id,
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
      "(" +
      role +
      ") IN ('owner','editor')" +
      " AND (? IS NULL OR owner_id=?) RETURNING revision,updated_at,title",
  )
    .bind(name, content, id, data.revision, uid, uid, name, uid)
    .first();
  if (result) return c.json(result);
  const row = await c.env.DB.prepare(
    "SELECT owner_id," +
      role +
      " AS role FROM documents WHERE id=? AND " +
      access,
  )
    .bind(uid, uid, id, uid, uid)
    .first();
  if (!row) fail("Document unavailable or access revoked.", 404);
  if (row.role === "viewer")
    fail("View only. Copy your changes before reloading.", 403);
  if (name && row.owner_id !== uid) fail("Only owners can rename.", 403);
  fail("Newer version saved. Copy your edits before reloading.", 409);
});
api.delete(path, async (c) => {
  const { documents } = await body(c.req.raw);
  if (
    !Array.isArray(documents) ||
    !documents.length ||
    documents.length > 500 ||
    documents.some(
      (d) =>
        !d || typeof d.id !== "string" || !Number.isSafeInteger(d.revision),
    ) ||
    new Set(documents.map((d) => d.id)).size !== documents.length
  )
    fail("Select 1–500 distinct documents.");
  // Materialize the complete authorized set before removing any rows.
  const result = await c.env.DB.prepare(
    `WITH eligible AS MATERIALIZED (
 SELECT d.id FROM documents d JOIN json_each(?) j
 ON d.id=json_extract(j.value,'$.id') AND d.revision=json_extract(j.value,'$.revision')
 WHERE d.owner_id=?)
 DELETE FROM documents WHERE (SELECT count(*) FROM eligible)=?
 AND id IN (SELECT id FROM eligible) RETURNING id`,
  )
    .bind(JSON.stringify(documents), c.get("user").id, documents.length)
    .all();
  if (!result.results.length)
    fail(
      "Nothing deleted. Only unchanged documents you own can be deleted. Refresh and try again.",
      409,
    );
  return c.body(null, 204);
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
api.get(shares, async (c) => {
  const id = c.req.param("id");
  const doc = await c.env.DB.prepare(
    "SELECT public_access FROM documents WHERE id=?",
  )
    .bind(id)
    .first();
  if (!doc) fail("Document unavailable.", 404);
  const grants = await c.env.DB.prepare(
    "SELECT user_id,permission FROM shares WHERE document_id=?",
  )
    .bind(id)
    .all();
  return c.json({ ...doc, grants: grants.results });
});
api.patch(shares, async (c) => {
  const { permission, userId } = await body(c.req.raw);
  const id = c.req.param("id");
  if (userId === undefined) {
    if (
      permission !== "private" &&
      permission !== "editor" &&
      permission !== "viewer"
    )
      fail("Choose a valid access level.");
    await c.env.DB.prepare(
      "UPDATE documents SET public_access=? WHERE id=? AND owner_id=?",
    )
      .bind(permission, id, c.get("user").id)
      .run();
  } else {
    if (
      typeof userId !== "string" ||
      (permission !== "editor" && permission !== "viewer")
    )
      fail("Choose a valid collaborator and role.");
    const res = await c.env.DB.prepare(
      "UPDATE shares SET permission=? WHERE document_id=? AND user_id=?",
    )
      .bind(permission, id, userId)
      .run();
    if (!res.meta.changes) fail("Refresh access and try again.", 404);
  }
  return c.body(null, 204);
});
api.post(shares, async (c) => {
  const { userId, permission = "editor" } = await body(c.req.raw);
  if (permission !== "editor" && permission !== "viewer")
    fail("Choose viewer or editor.");
  if (
    typeof userId !== "string" ||
    userId === c.get("user").id ||
    !(await c.env.DB.prepare("SELECT id FROM users WHERE id=?")
      .bind(userId)
      .first())
  )
    fail("Select another demo user.");
  const result = await c.env.DB.prepare(
    "INSERT OR IGNORE INTO shares(document_id,user_id,permission) VALUES(?,?,?)",
  )
    .bind(c.req.param("id"), userId, permission)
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
