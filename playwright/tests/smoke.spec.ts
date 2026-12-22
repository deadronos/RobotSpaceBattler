import { expect, test } from "@playwright/test";

const problems: string[] = [];

test.beforeEach(() => {
  problems.length = 0;
});

test.afterEach(async ({ page }, testInfo) => {
  if (problems.length > 0) {
    console.log(`problems seen on ${page.url()}:\n${problems.join("\n")}`);
  }
  await testInfo.attach("problems", {
    body: problems.join("\n"),
    contentType: "text/plain",
  });
});

test("v2 battle loads GLB models, renders HUD, and switches arenas cleanly", async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);

  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`[console] ${msg.text()}`);
  });
  page.on("pageerror", (err) => problems.push(`[pageerror] ${err.message}`));
  page.on("requestfailed", (req) =>
    problems.push(`[requestfailed] ${req.url()} ${req.failure()?.errorText}`),
  );
  page.on("response", (res) => {
    if (res.status() >= 400) {
      problems.push(`[http ${res.status()}] ${res.url()}`);
    }
  });

  await page.goto("./", { waitUntil: "load" });
  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible({ timeout: 20_000 });

  // Scoreboard & speed controls visible
  await expect(page.getByText(/CRIMSON/)).toBeVisible();
  await expect(page.getByText(/COBALT/)).toBeVisible();
  const speedGroup = page.getByRole("group", { name: "Simulation Speed" });
  await expect(speedGroup.getByRole("button", { name: "1×" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Switch arena to Slag Foundry
  const foundryBtn = page.getByRole("button", { name: "Slag Foundry" });
  await foundryBtn.click();
  await expect(foundryBtn).toHaveAttribute("aria-pressed", "true");

  const shot = await page.screenshot({
    path: testInfo.outputPath("smoke.png"),
  });
  await testInfo.attach("smoke", { body: shot, contentType: "image/png" });

  expect(problems).toEqual([]);
});
