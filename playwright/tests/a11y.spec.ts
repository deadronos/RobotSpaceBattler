import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target.join(" ")),
    }));
}

test("the live v2 battle has no serious or critical axe violations", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("./");
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 20_000 });

  expect(await seriousViolations(page)).toEqual([]);
});

test("the stats dialog and palette toggle are keyboard-operable and axe-clean", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("./");
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 20_000 });

  const paletteBtn = page.getByRole("button", { name: "Palette" });
  await paletteBtn.click();
  await expect(paletteBtn).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/AMBER/)).toBeVisible();

  const statsBtn = page.getByRole("button", { name: "Stats" });
  await statsBtn.click();
  const dialog = page.getByRole("dialog", { name: "COMBAT TELEMETRY" });
  await expect(dialog).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
