import { expect, getState, openFresh, test } from "./helpers.mjs";

for (const width of [320, 1440]) {
    test(`all six tools fit and can be dismissed at ${width}px`, async ({ appPage: { page } }) => {
        await page.setViewportSize({ width, height: 740 });
        await openFresh(page, { activeTab: "focus" });
        const entry = page.getByRole("button", { name: "I’m stuck" });
        const dialog = page.locator("#stuckDialog");

        await entry.click();
        for (const name of [/Start messy/, /Talk to yourself like a friend/, /Take ten quiet minutes/, /Try five minutes/, /Make an if–then plan/, /Clear one distraction/]) {
            await expect(dialog.getByRole("button", { name })).toBeVisible();
        }
        const bounds = await dialog.boundingBox();
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
        await page.keyboard.press("Space");
        await expect(page.locator("#sessionStatus")).toHaveText("Ready");

        await dialog.getByRole("button", { name: /Start messy/ }).click();
        await expect(dialog.locator("blockquote")).toHaveText("“I would rather do it horrible everyday than perfectly never”");
        await expect(dialog).toContainText("one rough opening sentence");
        await dialog.getByRole("button", { name: "All tools" }).click();
        await dialog.getByRole("button", { name: /Talk to yourself like a friend/ }).click();
        await expect(dialog.getByRole("listitem")).toHaveCount(3);
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(entry).toBeFocused();

        await page.getByRole("button", { name: "Start Session" }).click();
        await expect(entry).toBeHidden();
        await expect(page.locator("#sessionStatus")).toHaveText("Running");
    });
}

test("quiet countdown follows elapsed time and leaves Focus session data intact", async ({ appPage: { page }, context }) => {
    await openFresh(page, { activeTab: "focus" });
    await page.locator("#tabHome").click();
    await page.locator("#tabFocus").click();
    await page.clock.install();
    const originalState = await getState(page);
    const entry = page.getByRole("button", { name: "I’m stuck" });
    const quiet = page.getByRole("button", { name: /Take ten quiet minutes/ });
    const clock = page.getByRole("timer", { name: "Time left on the quiet timer" });

    await entry.click();
    await quiet.click();
    await expect(clock).toHaveText("10:00");
    await page.getByRole("button", { name: "End early" }).click();
    await expect(entry).toBeFocused();
    expect(await getState(page)).toEqual(originalState);

    await entry.click();
    await quiet.click();
    const otherTab = await context.newPage();
    await otherTab.bringToFront();
    await page.clock.fastForward(5 * 60_000);
    await page.bringToFront();
    await expect(clock).toHaveText("5:00");
    await page.clock.fastForward(5 * 60_000);
    await expect(page.locator("#stuckQuietStatus")).toContainText("Ten minutes are up");
    await page.getByRole("button", { name: "Back to Focus" }).click();
    await expect(page.locator("#sessionStatus")).toHaveText("Ready");
    expect(await getState(page)).toEqual({ ...originalState, startTool: "quiet" });
    await otherTab.close();
});

test("friend notes are optional and persist until cleared or local data is reset", async ({ appPage: { page } }) => {
    await page.setViewportSize({ width: 320, height: 580 });
    await openFresh(page, { activeTab: "focus" });
    const note = page.getByRole("textbox", { name: "Your notes (optional)" });
    const openNote = async () => {
        await page.getByRole("button", { name: "I’m stuck" }).click();
        await page.getByRole("button", { name: /Talk to yourself like a friend/ }).click();
    };
    await openNote();
    await expect(page.getByText("Write here or use a piece of paper.")).toBeVisible();
    await note.fill("First, open the reading.\nTry one paragraph.");
    await page.keyboard.press("Escape");
    await openNote();
    await expect(note).toHaveValue("First, open the reading.\nTry one paragraph.");
    await page.reload({ waitUntil: "domcontentloaded" });
    await openNote();
    await expect(note).toHaveValue("First, open the reading.\nTry one paragraph.");
    await page.getByRole("button", { name: "Clear note" }).click();
    await expect(note).toHaveValue("");
    await expect(page.locator("#stuckFriendStatus")).toHaveText("Note cleared from this browser.");
    await note.fill("Clear this through the app reset.");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.locator("#signOutBtn").click();
    const reset = page.getByRole("dialog", { name: "Delete all local Friction data?" });
    await reset.getByRole("textbox").fill("CLEAR");
    await reset.getByRole("button", { name: "Delete Local Data" }).click();
    await expect(reset).toBeHidden();
    await page.getByRole("button", { name: "Focus", exact: true }).click();
    await openNote();
    await expect(note).toHaveValue("");
});

test("friend notes remain available in the tab when note storage is blocked", async ({ appPage: { page } }) => {
    await page.addInitScript(() => {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function(key, value) {
            if (key === "friction-friend-note") throw new Error("Note storage is blocked");
            return setItem.call(this, key, value);
        };
    });
    await openFresh(page, { activeTab: "focus" });
    const openNote = async () => {
        await page.getByRole("button", { name: "I’m stuck" }).click();
        await page.getByRole("button", { name: /Talk to yourself like a friend/ }).click();
    };
    const note = page.getByRole("textbox", { name: "Your notes (optional)" });
    await openNote();
    await note.fill("Try one sentence.");
    await expect(page.locator("#stuckFriendStatus")).toContainText("Your note stays in this tab");
    await page.keyboard.press("Escape");
    await openNote();
    await expect(note).toHaveValue("Try one sentence.");
});

test("five-minute work timer, if–then plan, and distraction exercise return to idle Focus", async ({ appPage: { page }, context }) => {
    await openFresh(page, { activeTab: "focus" });
    await page.locator("#tabHome").click();
    await page.locator("#tabFocus").click();
    await page.clock.install();
    const originalState = await getState(page);
    const entry = page.getByRole("button", { name: "I’m stuck" });
    const pickFive = async () => {
        await entry.click();
        await page.getByRole("button", { name: /Try five minutes/ }).click();
        await page.getByRole("button", { name: "Start five minutes" }).click();
    };
    await pickFive();
    const clock = page.getByRole("timer", { name: "Time left on the work timer" });
    await expect(clock).toHaveText("5:00");
    await page.getByRole("button", { name: "End early" }).click();
    await pickFive();
    const otherTab = await context.newPage();
    await otherTab.bringToFront();
    await page.clock.fastForward(5 * 60_000);
    await page.bringToFront();
    await expect(page.getByText(/Five minutes are up/)).toBeVisible();
    await page.getByRole("button", { name: "Back to Focus" }).click();

    await entry.click();
    await page.getByRole("button", { name: /Make an if–then plan/ }).click();
    await page.getByRole("textbox", { name: "If…" }).fill("I reach for my phone");
    await page.getByRole("textbox", { name: "Then I’ll…" }).fill("write one line first.");
    await page.getByRole("button", { name: "Make my plan" }).click();
    await expect(page.locator("#stuckPlanResult")).toHaveText("If I reach for my phone, then I’ll write one line first.");
    await page.getByRole("button", { name: "All tools" }).click();
    await page.getByRole("button", { name: /Clear one distraction/ }).click();
    const done = page.getByRole("button", { name: "Done, back to Focus" });
    await done.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("radio", { name: "Close unrelated tabs" }).check();
    await done.click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.locator("#sessionStatus")).toHaveText("Ready");
    expect(await getState(page)).toEqual({ ...originalState, startTool: "distraction" });
    await otherTab.close();
});
