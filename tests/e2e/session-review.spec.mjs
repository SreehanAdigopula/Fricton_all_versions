import { expect, expireRegularTimer, getState, keepReviewedSession, openFocus, openFresh, seedState, test } from "./helpers.mjs";

test("ending a regular session early rolls back progress before asking whether to save history", async ({ appPage: { page } }) => {
    await openFresh(page, {
        activeTab: "focus", successStreak: 2, totalCompletedSessions: 4,
        weeklyCompleted: 4, cleanSessionCount: 4, petLevel: 1
    });
    await page.locator("#tabFocus").click();
    const before = await getState(page);
    await page.locator("#startBtn").click();
    await page.locator("#completeBtn").click();
    const warning = page.getByRole("dialog", { name: "End this session early?" });
    await expect(warning.getByRole("button", { name: "Keep Session" })).toHaveCount(0);
    await expect(warning.getByRole("button", { name: "Continue Focusing" })).toBeFocused();
    await warning.getByRole("button", { name: "Continue Focusing" }).click();
    await expect(page.locator("#sessionStatus")).toHaveText("Running");

    for (let count = 0; count < 3; count += 1) await page.locator("#distractedBtn").click();
    await page.locator("#breakBtn").click();
    await page.locator("#tabSystemBuilder").click();
    const mini = page.getByRole("complementary", { name: "Floating focus session" });
    await expect(mini).toContainText("Paused");
    await mini.getByRole("button", { name: "Completed" }).click();
    await expect(page.getByRole("dialog", { name: "Add this to Previous Sessions?" })).toBeHidden();
    await warning.getByRole("button", { name: "End Without Progress" }).click();
    const historyChoice = page.getByRole("dialog", { name: "Add this to Previous Sessions?" });
    await expect(historyChoice.getByRole("button", { name: "Don’t Save" })).toBeFocused();
    await expect(mini).toBeHidden();
    expect((await getState(page)).sessionHistory).toEqual(before.sessionHistory);
    await historyChoice.getByRole("button", { name: "Don’t Save" }).click();
    const after = await getState(page);
    for (const key of [
        "sessionDuration", "totalDistractionCount", "totalBreakCount", "weeklyCompleted", "successStreak",
        "adaptiveProfile", "totalCompletedSessions", "cleanSessionCount", "petLevel", "sessionHistory"
    ]) expect(after[key], key).toEqual(before[key]);
    expect(after).toMatchObject({ sessionState: "idle", currentDistractionCount: 0, currentBreakCount: 0 });
    await expect(page.locator(".session-success")).toBeHidden();
    await page.locator("#tabFocus").click();
    await expect(page.locator("#timerDisplay")).toHaveText("30:00");

    await page.locator("#startBtn").click();
    await page.locator("#completeBtn").click();
    await warning.getByRole("button", { name: "End Without Progress" }).click();
    await historyChoice.getByRole("button", { name: "Add to Previous Sessions" }).click();
    await expect.poll(async () => (await getState(page)).sessionHistory).toEqual([
        { endedAt: expect.any(Number), result: "ended-early", type: "focus" }
    ]);
    expect(await getState(page)).toMatchObject({ totalCompletedSessions: 4, cleanSessionCount: 4, petLevel: 1 });
    await page.locator("#tabSessions").click();
    await page.reload();
    await page.locator("#sessionHistoryFilter").selectOption("ended-early");
    await expect(page.locator("#sessionHistoryList strong")).toHaveText("Ended early · Focus session");
    await page.locator("#tabFocus").click();

    await page.locator("#startBtn").click();
    await expireRegularTimer(page);
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    expect(await getState(page)).toMatchObject({ totalCompletedSessions: 5, cleanSessionCount: 5, petLevel: 2 });
});

test("review supports cancel, delete, and keep, with deleted activity excluded", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    const before = await getState(page);
    await page.locator("#startBtn").click();
    for (let i = 0; i < 3; i++) await page.locator("#distractedBtn").click();
    await page.locator("#breakBtn").click();
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#failBtn").click();
    const review = page.getByRole("dialog", { name: "Review this session" });
    await expect(review).toContainText("3 distractions · 1 break");
    await review.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator("#sessionStatus")).toHaveText("Paused");
    await page.locator("#failBtn").click();
    await review.getByRole("button", { name: "Delete Session" }).click();
    await expect(page.locator("#sessionStatus")).toHaveText("Ready");
    const deleted = await getState(page);
    expect(deleted).toMatchObject({
        totalDistractionCount: before.totalDistractionCount, totalBreakCount: before.totalBreakCount,
        petStressDistractions: before.petStressDistractions, sessionDuration: before.sessionDuration,
        adaptiveProfile: before.adaptiveProfile, cleanSessionCount: 0, weeklyCompleted: 0
    });
    expect(deleted.sessionHistory).toEqual([{ endedAt: expect.any(Number), result: "deleted", type: "focus" }]);

    for (const selector of ["#failBtn", "#completeBtn"]) {
        await page.locator("#startBtn").click();
        if (selector === "#completeBtn") await expireRegularTimer(page);
        await page.locator(selector).click();
        await keepReviewedSession(page);
    }

    await page.locator("#tabSessions").click();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#sessionHistoryList strong")).toHaveText(["Completed · Focus session", "Failed · Focus session", "Deleted · Focus session"]);
    await page.locator("#sessionHistoryFilter").selectOption("deleted");
    await expect(page.locator("#sessionHistoryList strong")).toHaveText(["Deleted · Focus session"]);
    await expect(page.locator("#sessionHistoryList")).not.toContainText("distractions");
});

test("tasks and named sections persist independently of legacy parked thoughts", async ({ appPage: { page } }) => {
    await openFresh(page, { activeTab: "focus", parkingLot: ["Legacy thought"] });
    const sections = page.locator("#parkingSection");
    const list = page.locator("#parkingLotList");
    await expect(list).toContainText("Legacy thought");
    await sections.selectOption("tasks");
    await page.locator("#parkingLotInput").fill("Read two chapters");
    await page.locator("#parkThoughtBtn").click();
    await page.getByRole("button", { name: "Keep as To-Do" }).click();
    await list.getByRole("button", { name: "Done" }).click();
    await expect(list.getByRole("button", { name: "Undo" })).toHaveAttribute("aria-pressed", "true");

    const add = page.getByRole("button", { name: "Add parking section" });
    await expect(add).toHaveCSS("text-decoration-line", "none");
    await add.click();
    await page.getByRole("textbox", { name: "New section name" }).fill("Later reading");
    await page.getByRole("button", { name: "Add Section", exact: true }).click();
    await page.locator("#parkingLotInput").fill("Look up chapter notes");
    await page.locator("#parkThoughtBtn").click();
    await page.reload({ waitUntil: "domcontentloaded" });
    await sections.selectOption({ label: "Later reading" });
    await expect(list).toContainText("Look up chapter notes");
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Delete Section" }).click();
    await expect(sections.locator("option")).toHaveCount(2);
    await expect(list).toContainText("Legacy thought");
    await sections.selectOption("tasks");
    await expect(list.getByRole("button", { name: "Undo" })).toBeVisible();
});

test("main navigation retains its individual sketch buttons and opens System Builder directly", async ({ appPage: { page } }) => {
    await openFresh(page);
    const tabs = page.getByRole("navigation", { name: "Primary" });
    await expect(tabs.getByRole("button")).toHaveCount(6);
    const previous = tabs.getByRole("button", { name: "Previous Sessions" });
    await expect(previous).toHaveCSS("border-top-width", "3px");
    await previous.click();
    await expect(previous).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#panel-sessions")).toBeVisible();
    await page.evaluate(() => { window.sectionSwitchProbe = "stayed on the main page"; });
    await tabs.getByRole("button", { name: "System Builder" }).click();
    await expect(tabs.getByRole("button", { name: "System Builder" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#panel-systems")).toBeVisible();
    await expect(page.locator("#panel-sessions")).toBeHidden();
    expect(await page.evaluate(() => window.sectionSwitchProbe)).toBe("stayed on the main page");
    await expect(page.getByRole("button", { name: "Build a New System" })).toBeVisible();
    await page.getByRole("button", { name: "Build a New System" }).click();
    await page.getByLabel(/System name/).fill("Draft a study plan");
    await tabs.getByRole("button", { name: "Pet", exact: true }).click();
    await tabs.getByRole("button", { name: "System Builder" }).click();
    await expect(page.getByLabel(/System name/)).toHaveValue("Draft a study plan");
    await expect(page.getByRole("button", { name: "Read Aloud" })).toHaveCount(0);
});

test("kept clean days unlock advanced stages and species changes preserve progress", async ({ appPage: { page } }) => {
    const dates = Array.from({ length: 9 }, (_, i) => `2020-01-0${i + 1}`);
    await openFresh(page, { activeTab: "focus", petLevel: 3, cleanSessionCount: 9, cleanSessionDays: dates.slice(0, 4) });
    await page.locator("#startBtn").click();
    await expireRegularTimer(page);
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    expect((await getState(page)).petLevel).toBe(4);

    await page.locator("#tabSettings").click();
    await page.locator("#petAppearanceSelect").selectOption("cat");
    await page.locator("#tabPet").click();
    await expect(page.locator("#petLevelDisplay")).toHaveText("Cat Evolved Level 4");
    await expect(page.locator("#petGrowthMeter0")).toHaveAttribute("value", "10");
    await expect(page.locator("#petGrowthMeter0")).toHaveAttribute("max", "20");
    await expect(page.locator("#petGrowthMeter1")).toHaveAttribute("value", "5");
    const progressed = await getState(page);
    await openFresh(page, { ...progressed, activeTab: "focus", cleanSessionCount: 19, cleanSessionDays: dates });
    await page.locator("#startBtn").click();
    await expireRegularTimer(page);
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    await page.locator("#tabPet").click();
    await expect(page.locator("#petLevelDisplay")).toHaveText("Cat Full Potential Level 5");
    await expect(page.locator("#petGrowthTitle")).toHaveText("Milestone Reached");
    await expect(page.locator("#petHistoryBtn")).toHaveCSS("border-top-width", "3px");
    await page.locator("#petHistoryBtn").click();
    await expect(page.locator("#historyTitle")).toBeFocused();
});

test("kept failures move through every pet rung and stop at stressed Baby", async ({ appPage: { page } }) => {
    test.setTimeout(80_000);
    await openFresh(page, {
        activeTab: "focus", petLevel: 5, petStressed: false, petStressFailures: 3,
        cleanSessionCount: 20, cleanSessionDays: Array.from({ length: 10 }, (_, i) => `2020-01-${String(i + 1).padStart(2, "0")}`)
    });
    await page.locator("#tabPet").click();
    await expect(page.locator(".stress-form-card")).toHaveCount(0);
    await expect(page.locator("#petPenaltyNote")).toContainText("drops to Level 4");
    await page.locator("#tabFocus").click();

    await page.locator("#startBtn").click();
    await page.locator("#failBtn").click();
    await page.getByRole("button", { name: "Delete Session" }).click();
    await expect.poll(async () => (await getState(page)).sessionState).toBe("idle");
    expect(await getState(page)).toMatchObject({ petLevel: 5, petStressed: false, petStressFailures: 3 });

    for (const [level, stressed] of [[4, false], [3, false], [3, true], [2, false], [2, true], [1, false], [1, true], [1, true]]) {
        const prior = await getState(page);
        await seedState(page, { ...prior, petStressFailures: 3 });
        await page.locator("#startBtn").click();
        await page.locator("#failBtn").click();
        await keepReviewedSession(page);
        expect(await getState(page)).toMatchObject({ petLevel: level, petStressed: stressed, petStressFailures: 0, cleanSessionCount: 0 });
    }
    await page.locator("#tabPet").click();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#petLevelDisplay")).toHaveText("Stressed Dragon Baby Level 1");
    const beforeReset = await getState(page);
    expect(beforeReset.petGrowthCheckpoint).toMatchObject({ level: 5, cleanCount: 20 });
    await page.locator("#tabHome").click();
    await page.locator("#resetWeekBtn").click();
    await page.locator("#resetWeekInput").fill("RESET");
    await page.locator("#confirmResetWeekBtn").click();
    expect(await getState(page)).toMatchObject({
        petLevel: 5, petStressed: false, cleanSessionCount: 20, cleanSessionDays: beforeReset.petGrowthCheckpoint.cleanDays,
        sessionHistory: beforeReset.sessionHistory, totalFailedSessions: beforeReset.totalFailedSessions
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#homePetSummary")).toContainText("Full Potential");
});
