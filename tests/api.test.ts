import { it, expect, beforeEach } from "vitest";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { readFileSync } from "node:fs";
import api from "../server";
let db: DatabaseSync, id: string;
const rich = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Hello", marks: [{ type: "bold" }] }],
    },
  ],
};
function request(user = "alex", method = "GET", suffix = "", body?: unknown) {
  return api.request(
    "/api/documents" + suffix,
    {
      method,
      headers: { "X-Demo-User": user },
      body: typeof body === "string" ? body : JSON.stringify(body),
    },
    {
      DB: {
        prepare(sql: string) {
          const statement = db.prepare(sql);
          return {
            bind(...args: SQLInputValue[]) {
              return {
                first: () => statement.get(...args),
                all: () => ({ results: statement.all(...args) }),
                run: () => ({ meta: statement.run(...args) }),
              };
            },
          };
        },
      } as unknown as D1Database,
    },
  );
}
beforeEach(async () => {
  db = new DatabaseSync(":memory:");
  for (const path of [
    "migrations/0001.sql",
    "migrations/0002.sql",
    "seed.sql",
    "seed.sql",
  ])
    db.exec(readFileSync(path, "utf8"));
  id =
    "/" + ((await (await request("alex", "POST")).json()) as { id: string }).id;
  return () => db.close();
});
const grant = () => request("alex", "POST", id + "/shares", { userId: "sam" });
it("resolves seeded identities and isolates documents", async () => {
  for (const [who, status] of [
    ["alex", 200],
    ["sam", 404],
    ["unknown", 401],
    ["", 401],
  ] as const)
    expect((await request(who, "GET", id)).status).toBe(status);
  expect(await (await request("jordan")).json()).toEqual([]);
});
it("grants, lists and revokes access including pending writes", async () => {
  expect((await grant()).status).toBe(201);
  expect((await grant()).status).toBe(409);
  expect(await (await request("sam")).json()).toHaveLength(1);
  expect(
    (await request("sam", "PATCH", id, { revision: 1, content: rich })).status,
  ).toBe(200);
  expect((await request("alex", "DELETE", id + "/shares/sam")).status).toBe(
    204,
  );
  expect(
    (await request("sam", "PATCH", id, { revision: 2, content: rich })).status,
  ).toBe(404);
  expect((await request("sam", "GET", id)).status).toBe(404);
});
it("reserves permissions and titles for owners", async () => {
  await grant();
  for (const method of ["GET", "POST", "DELETE"])
    expect(
      (
        await request(
          "sam",
          method,
          id + "/shares" + (method === "DELETE" ? "/sam" : ""),
          method === "POST" ? { userId: "jordan" } : undefined,
        )
      ).status,
    ).toBe(403);
  expect(
    (await request("sam", "PATCH", id, { title: "x", revision: 1 })).status,
  ).toBe(403);
  for (const userId of ["alex", "missing"])
    expect(
      (await request("alex", "POST", id + "/shares", { userId })).status,
    ).toBe(400);
});
it("persists marks and rejects stale revisions", async () => {
  const save = () =>
    request("alex", "PATCH", id, {
      title: " Notes ",
      revision: 1,
      content: rich,
    });
  expect((await save()).status).toBe(200);
  expect((await save()).status).toBe(409);
  expect(await (await request("alex", "GET", id)).json()).toMatchObject({
    content: rich,
    title: "Notes",
    revision: 2,
  });
});
it("rejects empty titles, ownership changes and unsafe structure", async () => {
  for (const data of [
    { title: " " },
    { title: "a".repeat(121) },
    { owner_id: "sam" },
    { content: { type: "doc", content: [{ type: "script" }] } },
  ])
    expect(
      (await request("alex", "PATCH", id, { revision: 1, ...data })).status,
    ).toBe(400);
});
it("limits plain text imports", async () => {
  for (const [name, text, status] of [
    ["x.md", "hello", 415],
    ["x.txt", " ", 400],
    ["x.txt", "a".repeat(1048577), 413],
    ["notes.txt", "<b>hi</b>", 201],
  ] as const)
    expect(
      (await request("alex", "POST", "/import?name=" + name, text)).status,
    ).toBe(status);
});
it("enforces public and individual access levels, including downgrades", async () => {
  const access = (permission: string, user = "alex") =>
    request(user, "PATCH", id + "/shares", { permission });
  const save = (revision: number, user = "sam", suffix = "") =>
    request(user, "PATCH", id + suffix, { revision, content: rich });
  expect(
    (
      await request("alex", "POST", id + "/shares", {
        userId: "sam",
        permission: "viewer",
      })
    ).status,
  ).toBe(201);
  expect((await request("sam", "GET", id)).status).toBe(200);
  expect((await save(1)).status).toBe(403);
  expect((await access("editor", "sam")).status).toBe(403);
  expect((await access("invalid")).status).toBe(400);
  expect((await access("viewer")).status).toBe(204);
  expect((await request("jordan", "GET", id)).status).toBe(200);
  expect((await save(1, "alex", "?public=1")).status).toBe(403);
  expect((await access("editor")).status).toBe(204);
  expect((await save(1, "jordan")).status).toBe(200);
  await access("private");
  expect((await save(2, "jordan")).status).toBe(404);
  expect((await request("alex", "GET", id + "?public=1")).status).toBe(404);
  await request("alex", "PATCH", id + "/shares", {
    permission: "editor",
    userId: "sam",
  });
  expect((await save(2)).status).toBe(200);
});
it("checks every revision and owner before deleting and cascades shares", async () => {
  await grant();
  const first = { id: id.slice(1), revision: 1 };
  const second = {
    id: ((await (await request("alex", "POST")).json()) as { id: string }).id,
    revision: 1,
  };
  const remove = (documents: unknown[], user = "alex") =>
    request(user, "DELETE", "", { documents });
  expect((await remove([first], "sam")).status).toBe(409);
  expect((await remove([first, first])).status).toBe(400);
  expect((await remove([first, { ...second, revision: 3 }])).status).toBe(409);
  expect(await (await request()).json()).toHaveLength(2);
  expect((await remove([first, second])).status).toBe(204);
  expect(await (await request()).json()).toHaveLength(0);
  expect(db.prepare("SELECT * FROM shares").all()).toHaveLength(0);
});
it("migrates existing documents and editor grants without broadening access", () => {
  const original = new DatabaseSync(":memory:");
  try {
    for (const file of ["migrations/0001.sql", "seed.sql"])
      original.exec(readFileSync(file, "utf8"));
    original.exec(
      "INSERT INTO documents(id,owner_id,title,content) VALUES('demo','alex','Before','{}'); INSERT INTO shares(document_id,user_id) VALUES('demo','sam')",
    );
    original.exec(readFileSync("migrations/0002.sql", "utf8"));
    expect(
      original
        .prepare(
          "SELECT d.title,d.public_access,s.permission,s.user_id FROM documents d JOIN shares s ON d.id=s.document_id",
        )
        .all(),
    ).toEqual([
      {
        title: "Before",
        public_access: "private",
        permission: "editor",
        user_id: "sam",
      },
    ]);
    expect(original.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  } finally {
    original.close();
  }
});
