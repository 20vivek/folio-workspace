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
  for (const path of ["migrations/0001.sql", "seed.sql", "seed.sql"])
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
