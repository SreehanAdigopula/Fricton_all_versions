import { expect, mockExternalServices, test } from "./helpers.mjs";

test("opening Friction as a file offers a working local preview link", async ({ page }) => {
    await mockExternalServices(page);
    await page.goto(new URL("../../friction_html.html", import.meta.url).href);
    await expect(page.getByRole("heading", { name: "Open Friction" })).toBeVisible();
    await page.getByRole("link", { name: "Open local preview" }).click();
    await expect(page.getByRole("heading", { name: "Friction", exact: true })).toBeVisible();
    await expect(page.locator("#appStartup")).toBeHidden();
    await page.getByRole("button", { name: "Focus", exact: true }).click();
    await expect(page.getByRole("button", { name: "Start Session" })).toBeEnabled();
});

test("the first visit starts a tour that highlights real controls and can be replayed", async ({ page }) => {
    await mockExternalServices(page, { skipGuide: false });
    await page.setViewportSize({ width: 320, height: 650 });
    await page.goto("/friction_html.html", { waitUntil: "domcontentloaded" });
    const tour = page.locator("#guideDialog");
    await expect(tour).toBeVisible();
    await expect(tour).toContainText("1 of 7");
    const next = tour.getByRole("button", { name: "Next", exact: true });
    await next.click();
    await expect(page.locator("#panel-focus")).toBeVisible();
    await expect(tour).toContainText("Start a focus session");
    const spotlight = await page.locator("#guideSpotlight").boundingBox();
    const timer = await page.locator("#timerDisplay").boundingBox();
    expect(spotlight.y).toBeLessThanOrEqual(timer.y);
    expect(spotlight.y + spotlight.height).toBeGreaterThanOrEqual(timer.y + timer.height);
    await tour.getByRole("button", { name: "Back", exact: true }).click();
    await expect(page.locator("#panel-home")).toBeVisible();
    for (let step = 0; step < 6; step += 1) await next.click();
    await expect(tour.getByRole("link", { name: "App Rules" })).toHaveAttribute("href", "app-rules.html");
    await tour.getByRole("button", { name: "Finish tour" }).click();
    await expect(page.locator("#panel-home")).toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(tour).toBeHidden();
    await page.getByRole("button", { name: "Open Friction tutorial" }).click();
    await expect(tour).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tour).toBeHidden();
});

test("a returning browser gets a dismissible arrow without an automatic tour", async ({ page }) => {
    await mockExternalServices(page, { skipGuide: false });
    await page.addInitScript(() => {
        if (!localStorage.getItem("friction-v1-state")) localStorage.setItem("friction-v1-state", JSON.stringify({ activeTab: "focus" }));
    });
    await page.goto("/friction_html.html", { waitUntil: "domcontentloaded" });
    const hint = page.getByRole("button", { name: /Click this arrow to dismiss/ });
    await expect(hint).toBeVisible();
    await expect(page.locator("#guideDialog")).toBeHidden();
    await hint.click();
    await expect(hint).toBeHidden();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(hint).toBeHidden();
    await expect(page.getByRole("button", { name: "Open Friction tutorial" })).toBeVisible();
});
