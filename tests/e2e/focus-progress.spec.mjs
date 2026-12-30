import { readFile } from "node:fs/promises";
import { expect, getState, keepReviewedSession, mockExternalServices, openFresh, test } from "./helpers.mjs";

const startTime = new Date(2027, 1, 1, 10);

test("suggested tools, pinned advice, session wrap-up and recap connect to a To-Do", async ({ appPage: { page } }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.setFixedTime(startTime);
    await openFresh(page, { activeTab: "focus", taskParking: ["Review chapter 4"] });
    await page.getByRole("button", { name: "I’m stuck" }).click();
    await page.getByRole("button", { name: "Help me pick a tool" }).click();
    await expect(page.getByRole("button", { name: "Open Take ten quiet minutes" })).toBeVisible();
    await page.locator("#stuckObstacle").selectOption("plan");
    await page.getByRole("button", { name: "Open Make an if–then plan" }).click();
    await page.getByRole("textbox", { name: "If…" }).fill("I get stuck on a page");
    await page.getByRole("textbox", { name: "Then I’ll…" }).fill("read one paragraph aloud");
    await page.getByRole("button", { name: "Make my plan" }).click();
    await page.getByRole("button", { name: "Pin a line in Focus" }).click();
    await page.getByRole("button", { name: "Pin beside the timer" }).click();
    await expect(page.locator("#focusAdvice")).toContainText("read one paragraph aloud");

    const sections = page.locator("#parkingSection");
    const tasks = page.locator("#parkingLotList");
    await sections.selectOption("tasks");
    await tasks.getByRole("button", { name: "Start Focus" }).click();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#focusAdvice")).toContainText("read one paragraph aloud");
    await sections.selectOption("thoughts");
    for (const thought of ["Return the book", "Ask about the diagrams", "Ignore this idea"]) {
        await page.locator("#parkingLotInput").fill(thought);
        await page.locator("#parkThoughtBtn").click();
        await expect(tasks).toContainText(thought);
    }
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    await expect(page.locator("#streakCount")).toHaveText("1 day");
    await expect(page.locator("#focusAdvice")).toBeHidden();
    await page.getByRole("button", { name: "Review parked thoughts and next step" }).click();
    await page.getByLabel("Where will you pick up next time?").fill("Read the second paragraph on page 42.");
    await page.getByRole("button", { name: "Save restart bookmark" }).click();
    await expect(page.locator("#focusBookmarkFeedback")).toHaveText("Restart bookmark saved.");
    const review = page.locator("#focusThoughtReviewList li");
    await review.filter({ hasText: "Return the book" }).getByRole("button", { name: "Make To-Do" }).click();
    await review.filter({ hasText: "Ask about the diagrams" }).getByRole("button", { name: "Keep for later" }).click();
    await review.filter({ hasText: "Ignore this idea" }).getByRole("button", { name: "Dismiss" }).click();
    await expect(page.locator("#focusThoughtFeedback")).toHaveText("Thought dismissed.");
    await page.getByRole("dialog", { name: "After Focus" }).getByRole("button", { name: "Done", exact: true }).click();
    await expect(tasks).toContainText("Ask about the diagrams");
    await expect(tasks).not.toContainText("Ignore this idea");
    await sections.selectOption("tasks");
    await expect(tasks).toContainText("Return the book");
    const reading = tasks.locator("li").filter({ hasText: "Review chapter 4" });
    await expect(reading).toContainText("Read the second paragraph on page 42.");
    await reading.getByRole("button", { name: "Undo" }).click();
    await reading.getByRole("button", { name: "Start Focus" }).click();
    await expect(page.locator("#focusBookmark")).toContainText("Read the second paragraph on page 42.");
    await page.locator("#tabHome").click();
    await page.getByText("Weekly study recap", { exact: true }).click();
    await expect(page.locator("#studyRecapContent")).toContainText("Make an if–then plan · 1/1 completed");
    await expect(page.locator("#studyRecapContent")).toContainText("Morning · 1/1 completed");
});

test("return prompt and flame reflect missed calendar days and persist dismissal", async ({ appPage: { page } }) => {
    await page.clock.setFixedTime(startTime);
    const day = Date.UTC(2027, 1, 1) / 86_400_000;
    await openFresh(page, {
        activeTab: "home", lastFocusAt: new Date(2027, 0, 29, 10).getTime(), taskParking: ["Read one page"],
        dailyStreak: { lastDay: day - 3, checkedThrough: day - 3, count: 6, freezes: 2, credit: 6, frozen: false }
    });
    await expect(page.locator("#homeReturn")).toBeVisible();
    await expect(page.locator("#dailyStreak")).toHaveAttribute("data-flame", "frozen");
    await expect(page.locator("#streakDetail")).toContainText("0 freezes");
    await page.locator("#homeReturnFive").click();
    await expect(page.getByRole("button", { name: "Start five minutes" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator("#dismissReturn").click();
    await expect(page.locator("#focusReturn")).toBeHidden();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#focusReturn")).toBeHidden();
    await page.clock.setFixedTime(new Date(2027, 1, 2, 10));
    await expect(page.locator("#dailyStreak")).toHaveAttribute("data-flame", "out");
    await expect(page.locator("#streakCount")).toHaveText("0 days");
});

test("two browsers open the same scheduled start and late arrivals see remaining time", async ({ appPage: { page }, browser }) => {
    await page.clock.setFixedTime(startTime);
    await openFresh(page, { activeTab: "focus" });
    await page.getByRole("button", { name: "Work alongside a friend" }).click();
    await page.locator("#togetherStart").fill("2027-02-01T10:02");
    await page.locator("#togetherMinutes").fill("25");
    await page.locator("#togetherTask").fill("Read chapter 4");
    await page.getByRole("button", { name: "Make shared start link" }).click();
    const link = await page.locator("#togetherLink").inputValue();
    await page.getByRole("link", { name: "Open this countdown" }).click();
    await expect(page.locator("#togetherClock")).toHaveText("2:00");
    const guest = await browser.newPage();
    try {
        await mockExternalServices(guest);
        await guest.clock.setFixedTime(startTime);
        await guest.goto(link, { waitUntil: "domcontentloaded" });
        await expect(guest.locator("#togetherClock")).toHaveText("2:00");
        await expect(guest.locator("#togetherDetails")).toContainText("Read chapter 4");
        await guest.clock.setFixedTime(new Date(2027, 1, 1, 10, 7));
        await expect(guest.locator("#togetherClock")).toHaveText("20:00");
        await guest.getByRole("button", { name: "Start my session" }).click();
        await expect(guest.locator("#togetherPersonal")).toContainText("20:00");
        const sharedDialog = guest.locator("#togetherDialog");
        await sharedDialog.getByRole("button", { name: "Distracted" }).click();
        await expect(guest.locator("#togetherPersonal")).toContainText("1 distraction");
        await sharedDialog.getByRole("button", { name: "Break", exact: true }).click();
        await expect(guest.locator("#togetherPersonal")).toContainText("Paused");
        await sharedDialog.getByRole("button", { name: "Resume" }).click();
        await sharedDialog.getByRole("button", { name: "Completed" }).click();
        await expect(guest.getByRole("dialog", { name: "End this session early?" })).toBeVisible();
        await guest.getByRole("button", { name: "Continue Focusing" }).click();
        await guest.clock.setFixedTime(new Date(2027, 1, 1, 10, 28));
        await expect(guest.locator("#togetherStatus")).toHaveText("This shared countdown has ended.");
        await expect(page.locator("#togetherClock")).toHaveText("2:00");
        await sharedDialog.getByRole("button", { name: "Close", exact: true }).click();
        await expect(guest.locator("#completeBtn")).toBeEnabled();
        await guest.locator("#completeBtn").click();
        await keepReviewedSession(guest);
        await expect.poll(async () => (await getState(guest))?.sessionHistory[0]).toMatchObject({ minutes: 25, result: "completed", breaks: 1, distractions: 1 });
    } finally {
        await guest.close();
    }
});

test("backup previews without writes and replaces another browser's data on confirmation", async ({ appPage: { page }, browser }) => {
    test.setTimeout(60_000);
    const id = "legacy-0";
    await openFresh(page, { activeTab: "settings", taskParking: ["Restore this task"], settings: { theme: "forest" } });
    await page.evaluate(taskId => {
        localStorage.setItem("friction-friend-note", "A note from the original browser");
        localStorage.setItem("friction-system-builder-v1", JSON.stringify({ systems: [{ id: "100", name: "Reading system", sourceTaskId: taskId, weeklyActions: ["Read one page"] }] }));
    }, id);
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download backup" }).click();
    const file = await (await download).path();
    const payload = { name: "backup.json", mimeType: "application/json", buffer: await readFile(file) };
    const destination = await browser.newPage();
    try {
        await mockExternalServices(destination);
        await openFresh(destination, { activeTab: "settings", todoTasks: [{ id, text: "Existing task", done: false }] });
        const input = destination.locator("#importFriction");
        const chooser = destination.waitForEvent("filechooser");
        await destination.getByRole("button", { name: "Choose backup file" }).click();
        await (await chooser).setFiles({ ...payload, buffer: Buffer.from("{ broken") });
        await expect(destination.locator("#backupFeedback")).toContainText("not a valid");
        await input.setInputFiles(payload);
        const dialog = destination.getByRole("dialog", { name: "Replace and restore?" });
        await expect(dialog).toContainText("1 To-Do task, 1 system");
        expect((await getState(destination)).todoTasks.map(task => task.text)).toEqual(["Existing task"]);
        await dialog.getByRole("button", { name: "Cancel" }).click();
        await input.setInputFiles(payload);
        await destination.evaluate(() => {
            const original = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
                if (key === "friction-v1-state" && JSON.parse(value).restoredAt) {
                    Storage.prototype.setItem = original;
                    throw new DOMException("Simulated full browser storage", "QuotaExceededError");
                }
                original.call(this, key, value);
            };
        });
        await dialog.getByRole("button", { name: "Replace and restore" }).click();
        await expect(dialog.getByRole("status")).toContainText("Your previous data was kept");
        expect((await getState(destination)).todoTasks.map(task => task.text)).toEqual(["Existing task"]);
        expect(await destination.evaluate(() => ["friction-friend-note", "friction-system-builder-v1"].map(key => localStorage.getItem(key)))).toEqual([null, null]);
        await dialog.getByRole("button", { name: "Replace and restore" }).click();
        await expect(destination.locator("#panel-home")).toBeVisible();
        await expect.poll(async () => (await getState(destination))?.todoTasks.map(task => task.text)).toEqual(["Restore this task"]);
        const restored = await destination.evaluate(() => ({
            note: localStorage.getItem("friction-friend-note"),
            systems: JSON.parse(localStorage.getItem("friction-system-builder-v1")).systems
        }));
        expect(restored.note).toBe("A note from the original browser");
        expect(restored.systems[0]).toMatchObject({ name: "Reading system", sourceTaskId: id });
        expect(await getState(destination)).toMatchObject({ sessionState: "idle", settings: { theme: "forest" } });
    } finally {
        await destination.close();
    }
});
