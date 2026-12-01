import { expect, expireRegularTimer, keepReviewedSession, openFocus, openFresh, test } from "./helpers.mjs";

test("critical Focus path renders without overflow or browser errors", async ({ appPage }) => {
    const { page } = appPage;
    await openFresh(page);
    await expect(page.getByRole("button", { name: "System Builder", exact: true })).toBeEnabled();
    await openFocus(page);
    await expect(page.locator("#timerDisplay")).toHaveText("30:00");
    await expect(page.locator("#focusGeneratedCaption")).toBeVisible();
    await page.locator("#startBtn").click();
    await page.locator("#distractedBtn").click();
    await expect(page.locator("#focusDistractionCounter")).toHaveText("1 / 3");
    await expireRegularTimer(page);
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    await expect(page.locator("#sessionStatus")).toHaveText("Ready");

    await page.locator("#tabSystemBuilder").click();
    await expect(page.getByRole("button", { name: "Build a New System" })).toBeVisible();
    await expect(page.locator("#tabSystemBuilder")).toHaveAttribute("aria-pressed", "true");
    await page.locator("#tabFocus").click();
    await expect(page.locator("#panel-focus")).toBeVisible();

    const layout = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        body: document.body.scrollWidth,
        app: document.getElementById("appShell").scrollWidth
    }));
    expect(layout.body).toBeLessThanOrEqual(layout.viewport + 1);
    expect(layout.app).toBeLessThanOrEqual(layout.viewport + 1);
});
