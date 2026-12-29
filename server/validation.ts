import { HTTPException } from "hono/http-exception";
export function fail(
  message: string,
  status: 400 | 401 | 403 | 404 | 409 | 413 | 415 = 400,
): never {
  throw new HTTPException(status, { message });
}
export function title(value: unknown) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.trim().length > 120 ||
    value.includes("\0")
  )
    fail("Enter a title of 1–120 characters.");
  return value.trim();
}
export function serialize(input: unknown) {
  const blocks = ["paragraph", "heading", "bulletList", "orderedList"];
  function check(n: any, allowed: string[], depth = 0): boolean {
    if (
      depth > 24 ||
      !n ||
      !allowed.includes(n.type) ||
      Object.keys(n).some(
        (k) => !["type", "attrs", "marks", "content", "text"].includes(k),
      )
    )
      return false;
    const { type, attrs, content = [], marks = [] } = n;
    if (
      (n.content !== undefined && !Array.isArray(n.content)) ||
      !Array.isArray(content) ||
      !Array.isArray(marks) ||
      marks.length > 3 ||
      !marks.every(
        (m) =>
          m &&
          ["bold", "italic", "underline"].includes(m.type) &&
          Object.keys(m).length === 1,
      ) ||
      new Set(marks.map((m) => m.type)).size !== marks.length
    )
      return false;
    if (type === "heading") {
      if (![1, 2, 3].includes(attrs?.level) || Object.keys(attrs).length !== 1)
        return false;
    } else if (type === "orderedList" && attrs) {
      if (
        !Number.isSafeInteger(attrs.start) ||
        attrs.start < 1 ||
        attrs.type != null ||
        Object.keys(attrs).some((k) => !["start", "type"].includes(k))
      )
        return false;
    } else if (attrs != null) return false;
    if (type === "text")
      return typeof n.text === "string" && !!n.text && !content.length;
    if (n.text !== undefined) return false;
    if (type === "hardBreak") return !content.length;
    if (marks.length) return false;
    const line = type === "paragraph" || type === "heading";
    if (
      (!line && !content.length) ||
      (type === "listItem" && content[0]?.type !== "paragraph")
    )
      return false;
    return content.every((child) =>
      check(
        child,
        line
          ? ["text", "hardBreak"]
          : type.endsWith("List")
            ? ["listItem"]
            : blocks,
        depth + 1,
      ),
    );
  }
  if (!check(input, ["doc"])) fail("Unsupported document structure.");
  const json = JSON.stringify(input);
  if (new TextEncoder().encode(json).length > 1800000)
    fail("Document exceeds 1.8 MB including formatting.", 413);
  return json;
}
export async function importText(req: Request) {
  const name = new URL(req.url).searchParams.get("name") || "";
  if (!/\.txt$/i.test(name)) fail("Choose a .txt file.", 415);
  const data = await req.arrayBuffer();
  if (data.byteLength > 1048576) fail("Choose a file up to 1 MB.", 413);
  let text = "";
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(data);
  } catch {
    fail("Choose UTF-8 encoded text.");
  }
  if (!text.trim() || text.includes("\0")) fail("Choose a nonempty text file.");
  const lines = text.split(/\r\n?|\n/);
  if (lines.length > 20000) fail("Too many paragraphs. Maximum 20,000.", 413);
  return {
    name: title(name.slice(0, -4)),
    content: {
      type: "doc",
      content: lines.map((text) =>
        text
          ? { type: "paragraph", content: [{ type: "text", text }] }
          : { type: "paragraph" },
      ),
    },
  };
}
