import { expect, expireRegularTimer, keepReviewedSession, getState, openFocus, openFresh, test } from "./helpers.mjs";

test("floating controls follow the same session through scrolling and app tabs", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    await page.locator("#startBtn").click();
    const mini = page.getByRole("complementary", { name: "Floating focus session" });
    await page.locator("#timerDisplay").scrollIntoViewIfNeeded();
    await expect(mini).toBeHidden();
    await page.locator(".site-footer").scrollIntoViewIfNeeded();
    await expect(mini).toBeVisible();

    const grip = mini.getByRole("button", { name: /move floating timer/i });
    const from = await grip.boundingBox();
    const bounds = await mini.boundingBox();
    await page.mouse.move(from.x + 10, from.y + 10);
    await page.mouse.down();
    await page.mouse.move(from.x - 65, from.y + 90, { steps: 4 });
    await page.mouse.up();
    expect((await mini.boundingBox()).x).toBeLessThan(bounds.x - 50);
    await grip.focus();
    const position = (await mini.boundingBox()).y;
    await grip.press("ArrowDown");
    expect((await mini.boundingBox()).y).toBeGreaterThan(position);

    await mini.getByRole("button", { name: "Distracted" }).click();
    await expect(mini).toContainText("Distractions 1/3");
    await page.locator("#tabSystemBuilder").click();
    await expect(page).toHaveURL(/#systems$/);
    await expect(mini).toContainText("Running");
    await expect(mini).toContainText("Distractions 1/3");
    await mini.getByRole("button", { name: "Break" }).click();
    await expect(mini).toContainText("Paused");
    await expect(mini).toContainText("Breaks 1/3");
    const pausedTime = await mini.locator("[data-time]").textContent();
    await mini.getByRole("button", { name: "Open Focus" }).click();
    await expect(page.locator("#timerDisplay")).toHaveText(pausedTime);
    await expect(mini).toBeHidden();
    await page.locator("#tabPet").click();
    await expect(mini).toBeVisible();
    await mini.getByRole("button", { name: "Resume" }).click();
    await expect(mini).toContainText("Running");
    await expireRegularTimer(page);
    await mini.getByRole("button", { name: "Completed" }).click();
    await keepReviewedSession(page);
    await expect(mini).toBeHidden();
    expect(await getState(page)).toMatchObject({ sessionState: "idle", weeklyCompleted: 1, weeklyBreakTotal: 1, weeklyDistractionTotal: 1 });
});

test("floating result survives expiration and cannot be overwritten by Home", async ({ appPage: { page } }) => {
    await openFresh(page, { activeTab: "home", sessionState: "running", timerEndsAt: Date.now() - 3000 });
    const mini = page.getByRole("complementary", { name: "Floating focus session" });
    await expect(mini).toContainText("Awaiting Result");
    await expect(mini.locator("[data-time]")).toHaveText("0:00");
    await expect(page.locator(".session-success")).toBeHidden();
    await page.locator("#heroStartBtn").click();
    await expect(page.locator("#startBtn")).toBeDisabled();
    await page.locator(".site-footer").scrollIntoViewIfNeeded();
    await mini.getByRole("button", { name: "Failed" }).click();
    await keepReviewedSession(page);
    await expect(mini).toBeHidden();
    expect(await getState(page)).toMatchObject({ sessionState: "idle", totalFailedSessions: 1 });
});

test("floating session updates across tabs and stays cleared after reset", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    await page.locator("#startBtn").click();
    const companion = await page.context().newPage();
    await companion.goto("/system-builder.html#systems");
    const mini = companion.getByRole("complementary", { name: "Floating focus session" });
    await mini.getByRole("button", { name: "Break" }).click();
    await expect(page.locator("#sessionStatus")).toHaveText("Paused");
    await page.locator("#tabSettings").click();
    await page.locator("#signOutBtn").click();
    await page.locator("#resetDataInput").fill("CLEAR");
    await page.locator("#confirmResetDataBtn").click();
    await expect(mini).toBeHidden();
    expect(await getState(companion)).toBeNull();
    await companion.close();
});
