import { expect, test } from "@playwright/test";

test("starts the guided sneeze journey", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "What happens inside a single sneeze?" })).toBeVisible();
  await page.getByRole("button", { name: "Begin the 72-second journey" }).click();
  await expect(page.getByRole("heading", { name: "The nose detects an intruder." })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Sneeze sequence" })).toBeVisible();
});

test("opens an exact deterministic deep-linked scene", async ({ page }) => {
  await page.goto("/?stage=compression&focus=airway&layers=surface,larynx,ocular,pressure");
  await expect(page.getByRole("heading", { name: "The glottis seals; pressure climbs." })).toBeVisible();
  await expect(page.locator(".scene-canvas")).toHaveAttribute("data-camera-focus", "airway");
  await expect(page.getByRole("button", { name: "Larynx NIH" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Lungs + trachea NIH" })).toHaveAttribute("aria-pressed", "false");
});

test("keeps the evidence drawer keyboard dismissible", async ({ page }) => {
  await page.goto("/?stage=release");
  await page.getByRole("button", { name: "Sources", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "What we know—and what we don’t." })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "What we know—and what we don’t." })).toBeHidden();
});
