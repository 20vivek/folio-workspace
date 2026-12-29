import { test, expect } from "@playwright/test";
test("author, format, import and collaborate across screens", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 5000 });
  const shot = (name: string) =>
    process.env.CAPTURE
      ? page.screenshot({ path: "screenshots/" + name + ".png" })
      : Promise.resolve();
  const body = page.locator(".tiptap");
  const title = page.getByLabel("Document title");
  const back = () => click("Back to documents");
  const saved = () => expect(page.getByText(/^Saved ·/)).toBeVisible();
  const switchTo = async (name: string) => {
    await page
      .getByRole("button", { name: /Demo account/i })
      .first()
      .click();
    await page.getByRole("dialog").getByText(name).click();
    await expect(page.locator("aside .account")).toContainText(name);
  };
  const size = async (width: number) => {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  };
  await page.goto("/");
  await click("New document");
  await title.fill("Coastal research plan");
  await body.click();
  const key = (key: string) => page.keyboard.press(key);
  const type = (text: string) => page.keyboard.type(text);
  for (const [i, line] of [
    "Coastal research plan",
    "Fieldwork objectives",
    "Survey locations",
  ].entries()) {
    await page.getByLabel("Text style").selectOption(String(i + 1));
    await type(line);
    await key("Enter");
  }
  for (const [mark, word] of [
    ["Bold", "North beach"],
    ["Italic", "tidal pools"],
    ["Underline", "8 am"],
  ]) {
    await click(mark);
    await type(word);
    await click(mark);
    await type("  ");
  }
  await key("Enter");
  for (const [list, a, b] of [
    ["Bulleted list", "Map the shoreline", "Collect water samples"],
    ["Numbered list", "Review the field notes", "Share findings with the team"],
  ]) {
    await click(list);
    await type(a);
    await key("Enter");
    await type(b);
    await key("Enter");
    await key("Enter");
  }
  await click("Save");
  await saved();
  const url = page.url();
  await page.reload();
  await saved();
  for (const tag of ["h1", "h2", "h3", "strong", "em", "u", "ul", "ol"])
    await expect(body.locator(tag).first()).toBeVisible();
  await shot("editor");
  await click("Share");
  await click("Share with Sam Taylor");
  await expect(page.getByLabel("Revoke Sam Taylor")).toBeVisible();
  await shot("sharing");
  await key("Escape");
  await back();
  await click("Import");
  const file = page.locator("[type=file]");
  await file.setInputFiles({
    name: "bad.md",
    mimeType: "text/plain",
    buffer: Buffer.from("bad"),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  await file.setInputFiles("examples/sample-document.txt");
  await expect(body).toContainText("boardwalk");
  await shot("import");
  await back();
  await click("Rename sample-document");
  await page.getByLabel("New title").fill("Field notes from the coast");
  await click("Rename");
  await expect(page.locator(".filename")).toHaveCount(2);
  await expect(page.locator("dialog")).toHaveCount(0);
  await shot("dashboard");
  await size(768);
  await shot("tablet");
  await size(390);
  await shot("mobile");
  await page.locator(".filename").getByText("Coastal research plan").click();
  await saved();
  await size(320);
  await shot("phone-editor");
  await back();
  await size(1366);
  await switchTo("Sam Taylor");
  await click("Shared with me");
  await expect(page.locator(".filename")).toHaveCount(1);
  await shot("recipient");
  await page.locator(".filename").getByText("Coastal research plan").click();
  await expect(title).toHaveAttribute("readonly", "");
  await body.click();
  await key("Control+End");
  await type("Reviewed by Sam");
  await saved();
  await back();
  await switchTo("Jordan Lee");
  await page.goto(url);
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("unavailable");
  await click("Reload workspace");
  await switchTo("Alex Morgan");
  await page.locator(".filename").getByText("Coastal research plan").click();
  await expect(body).toContainText("Reviewed by Sam");
  await click("Share");
  await click("Revoke Sam Taylor");
  await expect(page.getByLabel("Share with Sam Taylor")).toBeVisible();
  await key("Escape");
  await back();
  await switchTo("Sam Taylor");
  await expect(page.getByText("Your first document starts here")).toBeVisible();
  expect(errors).toEqual([]);
});
test("phone saves, recovers from network failure and preserves conflicts", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "New document" }).click();
  const body = page.locator(".tiptap");
  await body.fill("A local draft");
  await page.route("**/api/documents/*", (route) => route.abort(), {
    times: 1,
  });
  await page.getByLabel("Save", { exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Unable to save");
  await expect(body).toHaveText("A local draft");
  await expect(page.getByText("Retry", { exact: true })).toBeVisible();
  await page.getByLabel("Retry save", { exact: true }).click();
  await expect(page.getByText(/^Saved ·/)).toBeVisible();
  const second = await context.newPage();
  await second.goto(page.url());
  await expect(second.locator(".tiptap")).toHaveText("A local draft");
  await second.locator(".tiptap").click();
  await second.keyboard.press("ControlOrMeta+a");
  await second.keyboard.type("A newer version");
  await expect(second.locator(".tiptap")).toHaveText("A newer version");
  await expect(second.getByText(/^Saved ·/)).toBeVisible();
  await body.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Unmerged changes");
  await expect(page.getByRole("alert")).toContainText("Newer version saved");
  await expect(body).toHaveText("Unmerged changes");
  await second.reload();
  await expect(second.locator(".tiptap")).toHaveText("A newer version");
});
test("keyboard dialog return and touch navigation", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  try {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Import", exact: true });
    await expect(trigger).toBeEnabled();
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await page.getByRole("button", { name: /AM · Demo accounts/ }).tap();
    await expect(page.getByRole("button", { pressed: true })).toContainText(
      "Alex Morgan",
    );
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Navigation" }).tap();
    await page.getByRole("button", { name: "My documents" }).tap();
    await expect(
      page.getByRole("heading", { name: "My documents" }),
    ).toBeVisible();
  } finally {
    await page.close();
  }
});
