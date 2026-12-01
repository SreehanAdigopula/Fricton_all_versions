import { expect, expireRegularTimer, keepReviewedSession, mockExternalServices, openFocus, test } from "./helpers.mjs";

test("builds, checks in, edits and starts a mode action in Focus", async ({ appPage: { page } }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "System Builder", exact: true }).click();
    await expect(page).toHaveURL(/#systems$/);
    await page.getByRole("button", { name: "Build Your First System" }).click();

    const continueButton = page.getByRole("button", { name: "Continue", exact: true });
    const field = (name) => page.locator(`#builderForm [name=${name}]`);
    await continueButton.click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(field("name")).toBeFocused();
    await field("name").fill("SAT Math");
    await field("goal").fill("Improve my math score");
    await field("targetOutcome").fill("780 Math");
    await continueButton.click();
    await field("weeklyHours").fill("41");
    await continueButton.click();
    await expect(page.getByRole("heading", { name: "Design for reality" })).toBeVisible();
    await expect(field("weeklyHours")).toBeFocused();
    await field("weeklyHours").fill("4");
    await continueButton.click();

    const longAction = "Write one line explaining each mistake after every practice question. ".repeat(3).trim();
    await field("milestones").fill("Review algebra\nImprove speed");
    await field("weeklyActions").fill(`Solve a practice set\n${longAction}`);
    await field("nextStep").fill("Open the question bank");
    await continueButton.click();
    await field("fullAction").fill("Complete one module");
    await field("reducedAction").fill("Solve ten questions");
    await field("survivalAction").fill("Solve one question");
    await continueButton.click();
    await continueButton.click();
    await expect(page.getByRole("heading", { name: "Check the complete system" })).toBeVisible();
    await page.getByRole("button", { name: "Activate My System" }).click();

    const continueSystem = page.getByRole("button", { name: "Continue System" });
    const mode = page.getByLabel("Mode used");
    await continueSystem.click();
    await page.getByRole("button", { name: "Low", exact: true }).click();
    await expect(mode).toHaveValue("Reduced");
    await page.getByRole("checkbox", { name: longAction }).check();
    await page.getByRole("button", { name: "Advance Milestone" }).click();
    await expect(page.getByText("Improve speed", { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(mode).toHaveValue("Reduced");
    await page.getByLabel("Next action").fill("Review the flagged questions");
    await page.getByRole("button", { name: "Save Check-In" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Check-in saved." })).toBeVisible();

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText("1 of 2 actions completed")).toBeVisible();
    await expect(page.getByText("Review the flagged questions", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Review System" }).click();
    await expect(page.getByText("1 fallback sessions prevented a complete skip.")).toBeVisible();
    await page.getByRole("button", { name: "Back to systems" }).click();

    await page.getByRole("button", { name: "Edit System" }).click();
    await expect(field("name")).toHaveValue("SAT Math");
    await field("name").fill("SAT Math Practice");
    for (let step = 0; step < 5; step++) await continueButton.click();
    await page.getByRole("button", { name: "Save Changes" }).click();
    await expect(page.getByRole("heading", { name: "SAT Math Practice" })).toBeVisible();
    await continueSystem.click();
    await expect(page.getByRole("checkbox", { name: longAction })).toBeChecked();
    await page.getByLabel("Did you complete it?").selectOption("no");
    await page.getByLabel("Main friction").selectOption("The task feels too large");
    await page.getByRole("button", { name: "Save Check-In" }).click();
    await expect(mode).toHaveValue("Survival");
    await page.getByLabel("Focus session action").selectOption("mode");
    await page.getByRole("button", { name: "Start System Focus Session" }).click();
    await expect(page.locator("#panel-focus")).toBeVisible();
    await expect(page.locator("#focusSystemAction")).toHaveText("SAT Math Practice · Solve one question");
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    await expect(page.locator(".session-success")).toContainText("1 of 2 actions done");
});

test("opens System Builder from the Focus workspace on a narrow screen", async ({ appPage: { page } }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await openFocus(page);
    await page.locator("#focusSystemBuilderBtn").click();
    await page.getByRole("button", { name: "Build a New System" }).click();
    await expect(page.getByRole("heading", { name: "Define the goal" })).toBeVisible();
    await page.getByLabel(/System name/).fill("Practice sketching");
    await page.getByLabel(/What do you want to accomplish/).fill("Sketch every week");
    await page.getByLabel(/Target outcome/).fill("Finish a sketchbook");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Design for reality" })).toBeVisible();
});

test("system session outcomes keep their type and only completed core work gets credit", async ({ appPage: { page } }) => {
    await page.goto("/friction_html.html#systems");
    const systemKey = "friction-system-builder-v1";
    await page.evaluate(key => localStorage.setItem(key, JSON.stringify({
        systems: [{ id: "1", name: "Read Two Chapters", status: "in-progress", weeklyActions: ["Read chapter one", "Read chapter two"] }]
    })), systemKey);
    await page.reload();
    const systemButton = page.getByRole("button", { name: "Start System Focus Session" });
    const openSystem = async () => {
        await page.goto("/friction_html.html#systems", { waitUntil: "domcontentloaded" });
        await page.getByRole("button", { name: "Continue System" }).click();
    };
    const startSystem = async () => {
        await openSystem();
        await systemButton.click();
        await expect(page.locator("#sessionStatus")).toHaveText("Running");
    };

    await startSystem();
    await openSystem();
    await expect(page.getByLabel("Floating focus session").locator(".focus-mini-context"))
        .toHaveText("Read Two Chapters · Read chapter one");
    await systemButton.click();
    await expect(page.getByText("Finish or delete the current Focus session before starting a system session.")).toBeVisible();
    await page.goto("/friction_html.html#focus-session");
    await page.locator("#completeBtn").click();
    await page.getByRole("button", { name: "Delete Session" }).click();
    await expect(page.locator("#sessionStatus")).toHaveText("Ready");
    await expect(page.locator(".session-success")).toBeHidden();

    await startSystem();
    await page.locator("#failBtn").click();
    await keepReviewedSession(page);
    await expect(page.locator(".session-success")).toBeHidden();
    await openSystem();
    await expect(page.getByRole("checkbox", { name: "Read chapter one" })).not.toBeChecked();
    await page.getByLabel("Focus session action").selectOption({ label: "Read chapter two" });
    await systemButton.click();
    await expect(page.locator("#focusSystemAction")).toHaveText("Read Two Chapters · Read chapter two");
    await page.locator("#tabSessions").click();
    const mini = page.getByLabel("Floating focus session");
    await mini.getByRole("button", { name: "Completed" }).click();
    await keepReviewedSession(page);
    await expect(page.locator("#sessionHistoryList li").first()).toContainText("Core action completed");
    await expect(page.locator(".session-success")).toContainText("1 of 2 actions done");

    await page.locator("#tabFocus").click();
    await page.locator("#startBtn").click();
    await expect(page.locator("#focusSessionType")).toHaveText("Focus session");
    await expect(page.locator("#focusSystemAction")).toBeHidden();
    await expireRegularTimer(page);
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    await expect(page.locator(".session-success")).toContainText("Nice work, session completed!");
    await page.locator("#tabSessions").click();
    await expect(page.locator(".session-success")).toBeHidden();
    await page.locator("#sessionTypeFilter").selectOption("system");
    const entries = page.locator("#sessionHistoryList li");
    await expect(entries.locator("strong")).toHaveText([
        "Completed · System session", "Failed · System session", "Deleted · System session"
    ]);
    await expect(entries.last()).not.toContainText(/Read|distractions/);
    await expect(entries.first()).toContainText("Core action completed");
    await page.locator("#sessionTypeFilter").selectOption("focus");
    await expect(entries.locator("strong")).toHaveText(["Completed · Focus session"]);
    await openSystem();
    await expect(page.getByRole("checkbox", { name: "Read chapter one" })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Read chapter two" })).toBeChecked();
});

test("uses a two-chapter reading plan from setup through the Focus timer and review", async ({ appPage: { page } }) => {
    test.setTimeout(60_000);
    await page.goto("/friction_html.html#systems");
    const button = (name) => page.getByRole("button", { name, exact: true });
    const field = (name) => page.locator(`#builderForm [name=${name}]`);
    const fill = async (fields) => {
        for (const [name, value] of Object.entries(fields)) await field(name).fill(value);
    };
    const next = () => button("Continue").click();
    const autocorrect = page.getByRole("checkbox", { name: "Autocorrect" });
    await button("Build a New System").click();
    await autocorrect.uncheck();
    await field("name").fill("Read teh book");
    await field("name").blur();
    await expect(field("name")).toHaveValue("Read teh book");
    await autocorrect.check();
    await expect(field("name")).toHaveValue("Read the book");
    await button("Close").click();
    await expect(page.getByText("No active systems yet.")).toBeVisible();
    await button("Build a New System").click();
    await fill({ name: "Read Two Chapters", goal: "Read the next two chapters", why: "Build a reading habit", startingPoint: "Current bookmark", targetOutcome: "Finish two chapters", targetDate: "2030-11-29", measure: "One takeaway per chapter" });
    await field("category").selectOption("Personal routine");
    await field("deadlineType").selectOption("fixed");
    await next();
    await fill({ weeklyHours: "1", busyReality: "Keep Saturday free", resources: "Book and notebook", gaps: "A quiet half-hour" });
    await field("energyTime").selectOption("Evening");
    const phoneObstacle = page.getByRole("checkbox", { name: "My phone distracts me" });
    await phoneObstacle.check();
    await button("Back").click();
    await expect(field("targetDate")).toHaveValue("2030-11-29");
    await next();
    await expect(phoneObstacle).toBeChecked();
    await next();
    await fill({ milestones: "Finish chapter one\nFinish chapter two", weeklyActions: "Read chapter one\nRead chapter two", nextStep: "Open the book" });
    await next();
    await fill({ fullAction: "Read one chapter for up to 30 minutes", reducedAction: "Read for 10 minutes", survivalAction: "Read one page", days: "Friday and Sunday", trigger: "After dinner", place: "a quiet chair", preparation: "Set out the book" });
    await next();
    await fill({ environmentRules: "Put the phone away", backupPlans: "If tired, read for 10 minutes.", restartProtocol: "Start again from the bookmark." });
    await field("reviewDay").selectOption("Friday");
    await next();
    await expect(page.getByText(/2 focused sessions.*30 minutes each.*Friday and Sunday after dinner/)).toContainText("Review and adjust on Friday");
    await button("Activate My System").click();
    await button("Edit System").click();
    await next();
    await phoneObstacle.uncheck();
    for (let step = 1; step < 5; step++) await next();
    await button("Save Changes").click();
    await expect(page.getByRole("status").filter({ hasText: "System changes saved." })).toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    await button("Edit System").click();
    await next();
    await expect(phoneObstacle).not.toBeChecked();
    await button("Close").click();

    await button("Continue System").click();
    await expect(page.getByText("Start after dinner at a quiet chair.")).toBeVisible();
    await page.getByText("Backup and restart plan", { exact: true }).click();
    await expect(page.getByText("Start again from the bookmark.", { exact: true }).filter({ visible: true })).toBeVisible();
    const preparation = page.getByRole("checkbox", { name: "Put the phone away" });
    const chapterOne = page.getByRole("checkbox", { name: "Read chapter one" });
    await preparation.check();
    await chapterOne.check();
    await chapterOne.uncheck();
    await chapterOne.check();
    await page.getByLabel("Next action").fill("Open chapter two");
    await button("Advance Milestone").click();
    await expect(page.locator("[data-current-milestone]")).toHaveText("Finish chapter two");
    await expect(preparation).toBeChecked();
    await expect(page.getByLabel("Next action")).toHaveValue("Open chapter two");
    await button("Advance Milestone").click();
    await expect(page.getByRole("status").filter({ visible: true })).toContainText("No next milestone yet");
    for (const [name, action] of [["Low", "Read for 10 minutes"], ["Barely any", "Read one page"], ["Normal", "Read one chapter for up to 30 minutes"]]) {
        await button(name).click();
        await expect(page.locator("#todayAction")).toHaveText(action);
    }
    await expect(page.getByLabel("Focus session action").locator("option:checked")).toHaveText("Read chapter two");
    await button("Start System Focus Session").click();
    await expect(page.locator("#focusSystemAction")).toHaveText("Read Two Chapters · Read chapter two");
    await expect(page.locator("#focusSessionType")).toHaveText("System session");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#focusSystemAction")).toHaveText("Read Two Chapters · Read chapter two");
    await expect(page.locator("#sessionStatus")).toHaveText("Running");
    await button("Break").click();
    await expect(page.locator("#sessionStatus")).toHaveText("Paused");
    await button("Resume").click();
    await button("Completed").click();
    await keepReviewedSession(page);
    await expect(page.locator("#sessionStatus")).toHaveText("Ready");

    const popup = page.locator(".session-success");
    await expect(popup).toContainText("System completed!");
    await expect(popup).toContainText("2 of 2 actions done");
    await popup.getByRole("link", { name: "Review System" }).click();
    await expect(page.locator("#reviewSystemView .system-status")).toHaveText("Completed");
    await expect(page.getByText("Read chapter one · Done")).toBeVisible();
    await expect(page.getByText("Read chapter two · Done")).toBeVisible();
    await button("Back to systems").click();
    await expect(page.getByText("2 of 2 actions completed")).toBeVisible();

    page.once("dialog", (dialog) => dialog.dismiss());
    await button("Delete System").click();
    await expect(page.getByRole("heading", { name: "Read Two Chapters" })).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    await button("Delete System").click();
    await expect(page.getByRole("status").filter({ hasText: "System deleted." })).toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText("No active systems yet.")).toBeVisible();
});

test("old companion links open System Builder and explain denied browser storage", async ({ appPage: { page } }) => {
    await page.addInitScript(() => {
        Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Blocked", "SecurityError"); } });
    });
    await page.goto("/system-builder.html#motivation");
    await expect(page).toHaveURL(/friction_html\.html#systems$/);
    await expect(page.locator("#storageNotice")).toBeVisible();
    await page.getByRole("button", { name: "Build a New System" }).click();
    await expect(page.locator("#builderForm")).toBeVisible();
});

test("System History filters outcomes, preserves check-ins, and reopens saved systems", async ({ appPage: { page } }) => {
    await page.goto("/friction_html.html#systems");
    await page.evaluate(() => localStorage.setItem("friction-system-builder-v1", JSON.stringify({
        systems: [{
            id: "1", name: "Read Two Chapters", goal: "Read both chapters", weeklyActions: ["Open the book"],
            completedActions: ["Open the book"], logs: [{ completed: true, mode: "Full", nextAction: "Read chapter two", at: Date.now() }]
        }, { id: "2", name: "Try a new sketch style" }, { id: "3", name: "Practice piano" }]
    })));
    await page.reload({ waitUntil: "domcontentloaded" });
    const filter = page.getByLabel("Show systems");
    const card = name => page.locator(".system-card").filter({ has: page.getByRole("heading", { name, exact: true }) });
    await filter.selectOption("in-progress");
    await expect(page.locator(".system-card")).toHaveCount(2);
    await filter.selectOption("completed");
    await card("Read Two Chapters").getByRole("button", { name: "Review System" }).click();
    await expect(page.locator("#reviewSystemView .system-status")).toHaveText("Completed");
    await expect(page.getByText("1 completed from 1 check-ins.")).toBeVisible();
    await page.getByRole("button", { name: "Back to systems" }).click();
    await filter.selectOption("in-progress");
    await expect(page.locator(".system-card")).toHaveCount(2);
    await card("Try a new sketch style").getByRole("button", { name: "Review System" }).click();
    await page.getByRole("button", { name: "Mark Failed" }).click();
    await expect(page.locator("#reviewSystemView .system-status")).toHaveText("Failed");
    await page.getByRole("button", { name: "Back to systems" }).click();

    await page.reload({ waitUntil: "domcontentloaded" });
    await filter.selectOption("completed");
    await expect(page.locator(".system-card")).toHaveCount(1);
    await expect(card("Read Two Chapters").getByRole("button", { name: "Continue System" })).toHaveCount(0);
    await filter.selectOption("failed");
    await expect(card("Try a new sketch style")).toBeVisible();
    await filter.selectOption("completed");
    await card("Read Two Chapters").getByRole("button", { name: "Review System" }).click();
    await page.getByRole("button", { name: "Reopen System" }).click();
    await expect(page.getByLabel("Action to reopen")).toBeFocused();
    await page.getByLabel("Action to reopen").selectOption("Open the book");
    await page.getByRole("button", { name: "Confirm Reopen" }).click();
    await expect(page.locator("#reviewSystemView .system-status")).toHaveText("In progress");
    await page.getByText("Status history", { exact: true }).click();
    await expect(page.locator(".system-history li")).toHaveCount(3);
    await expect(page.locator(".system-history li").nth(1)).toContainText("Completed");
    await page.getByRole("button", { name: /Return to Today/ }).click();
    await expect(page.getByRole("checkbox", { name: "Open the book" })).not.toBeChecked();
    await page.getByRole("checkbox", { name: "Open the book" }).click();
    await expect(page.locator("#reviewSystemView .system-status")).toHaveText("Completed");
});

test("open System Builder tabs retain both checklist changes", async ({ appPage: { page } }) => {
    await page.goto("/friction_html.html#systems");
    await page.evaluate(() => localStorage.setItem("friction-system-builder-v1", JSON.stringify({
        systems: [{ id: "1", name: "Shared plan", weeklyActions: ["First action", "Second action"] }]
    })));
    await page.reload({ waitUntil: "domcontentloaded" });
    const other = await page.context().newPage();
    await mockExternalServices(other);
    await other.goto("/friction_html.html#systems");
    for (const tab of [page, other]) await tab.getByRole("button", { name: "Continue System" }).click();

    await Promise.all([
        page.getByRole("checkbox", { name: "First action" }).click(),
        other.getByRole("checkbox", { name: "Second action" }).click()
    ]);
    for (const tab of [page, other]) {
        await expect(tab.locator("#systemsDashboard:visible .system-status, #reviewSystemView:visible .system-status"))
            .toHaveText("Completed");
        const review = tab.locator("#reviewSystemView");
        if (await review.isVisible()) await review.getByRole("button", { name: "Back to systems" }).click();
        await expect(tab.getByText("2 of 2 actions completed")).toBeVisible();
        await expect(tab.locator(".system-card .system-status")).toHaveText("Completed");
    }
    await other.close();
});

test("two kept chapters finish the plan once and celebrate only in the winning tab", async ({ appPage: { page } }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/friction_html.html#systems");
    const source = { id: "41", name: "Read Two Chapters", weeklyActions: ["Read chapter one", "Read chapter two"] };
    await page.evaluate(system => localStorage.setItem("friction-system-builder-v1", JSON.stringify({ systems: [system] })), source);
    await page.reload();
    const startFromBuilder = async () => {
        await page.goto("/friction_html.html#systems");
        await page.getByRole("button", { name: "Continue System" }).click();
        await page.getByRole("button", { name: "Start System Focus Session" }).click();
        await expect(page.locator("#sessionStatus")).toHaveText("Running");
    };
    await startFromBuilder();
    const popup = page.locator(".session-success");
    await page.locator("#completeBtn").click();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(popup).toBeHidden();
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    await expect(popup).toContainText("1 of 2 actions done");
    await expect(page.locator(".session-success-announcement")).toContainText("Nice work");
    const dismiss = popup.getByRole("button", { name: "Dismiss" });
    await expect(dismiss).not.toBeFocused();
    const box = await popup.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    await dismiss.focus();
    await page.keyboard.press("Enter");
    await expect(popup).toBeHidden();

    await startFromBuilder();
    await expect(page.locator("#focusSystemAction")).toContainText("Read chapter two");
    const other = await page.context().newPage();
    await mockExternalServices(other);
    await other.goto("/friction_html.html#focus-session");
    for (const tab of [page, other]) await tab.locator("#completeBtn").click();
    await Promise.all([page, other].map(tab => tab.getByRole("button", { name: "Keep Session" }).click()));
    for (const tab of [page, other]) await expect(tab.locator("#sessionStatus")).toHaveText("Ready");
    const visible = await Promise.all([page, other].map(tab => tab.locator(".session-success").isVisible()));
    expect(visible.filter(Boolean)).toHaveLength(1);
    const winner = visible[0] ? page : other;
    await expect(winner.locator(".session-success")).toContainText("System completed!");
    await winner.locator(".session-success").getByRole("link", { name: "Review System" }).click();
    await expect(winner).toHaveURL(/#review-41$/);
    await expect(winner.locator("#reviewSystemView .system-status")).toHaveText("Completed");
    await winner.getByText("Status history", { exact: true }).click();
    await expect(winner.locator(".system-history li").filter({ hasText: /^Completed/ })).toHaveCount(1);
    await winner.reload();
    await expect(winner.locator("#reviewSystemView .system-status")).toHaveText("Completed");
    await expect(winner.locator(".session-success")).toBeHidden();
    await winner.getByRole("button", { name: "Back to systems" }).click();
    await winner.getByLabel("Show systems").selectOption("completed");
    await expect(winner.getByText("2 of 2 actions completed")).toBeVisible();

    await winner.goto("/friction_html.html#focus-session");
    await winner.locator("#tabSessions").click();
    await winner.locator("#sessionTypeFilter").selectOption("system");
    const rows = winner.locator("#sessionHistoryList li");
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText("Core action completed · System completed");
    await expect(rows.last()).toContainText("Read chapter one");
    await other.close();
});

for (const failedWrite of ["checklist", "receipt"]) {
    test(`a failed ${failedWrite} write recovers the last action once without a second popup`, async ({ appPage: { page } }) => {
        await page.goto("/friction_html.html#systems");
        await page.evaluate(() => localStorage.setItem("friction-system-builder-v1", JSON.stringify({
            systems: [{ id: "51", name: "Read one chapter", weeklyActions: ["Read chapter one"] }]
        })));
        await page.reload();
        await page.getByRole("button", { name: "Continue System" }).click();
        await page.getByRole("button", { name: "Start System Focus Session" }).click();
        await expect(page.locator("#sessionStatus")).toHaveText("Running");
        await page.goto("/friction_html.html#systems");
        await page.evaluate(failure => {
            const write = Storage.prototype.setItem;
            Storage.prototype.setItem = function (key, data) {
                const shouldFail = failure === "checklist"
                    ? key === "friction-system-builder-v1" && data.includes("creditReceipts")
                    : key === "friction-v1-state" && data.includes('"systemCredit":"credited"');
                if (shouldFail) throw new DOMException("Test write failed", "QuotaExceededError");
                return write.call(this, key, data);
            };
        }, failedWrite);
        await page.getByRole("complementary", { name: "Floating focus session" }).getByRole("button", { name: "Completed" }).click();
        await keepReviewedSession(page);
        await expect(page.locator(".session-success")).toContainText(failedWrite === "checklist" ? "Checklist update pending" : "System completed!");
        if (failedWrite === "receipt") {
            await page.locator(".session-success").getByRole("link", { name: "Review System" }).click();
            await expect(page.locator("#reviewSystemView .system-status")).toHaveText("Completed");
        }
        await page.goto("/friction_html.html#focus-session");
        await page.reload();
        await expect(page.locator(".session-success")).toBeHidden();
        await page.locator("#tabSessions").click();
        await expect(page.locator("#sessionHistoryList li")).toHaveCount(1);
        await expect(page.locator("#sessionHistoryList")).toContainText("Core action completed · System completed");
        await page.goto("/friction_html.html#review-51");
        await expect(page.locator("#reviewSystemView .system-status")).toHaveText("Completed");
        await page.getByText("Status history", { exact: true }).click();
        await expect(page.locator(".system-history li").filter({ hasText: /^Completed/ })).toHaveCount(1);
    });
}

test("removing the last open core action finishes the edited plan while empty plans can be finished manually", async ({ appPage: { page } }) => {
    test.setTimeout(60_000);
    await page.goto("/friction_html.html#systems");
    await page.evaluate(() => localStorage.setItem("friction-system-builder-v1", JSON.stringify({
        systems: [
            { id: "61", name: "Reading revision", goal: "Read two chapters", targetOutcome: "Summarize the chapters",
                weeklyActions: ["Read chapter one", "Read chapter two"], completedActions: ["Read chapter one"],
                nextStep: "Open the book", fullAction: "Read a chapter", reducedAction: "Read a page", survivalAction: "Open the book",
                weeklyHours: "1", milestones: ["Finish reading"] },
            { id: "62", name: "Open-ended plan" },
            { id: "63", name: "Failed plan", weeklyActions: ["Done action"], completedActions: ["Done action"],
                statusHistory: [{ status: "failed", at: Date.now() }] }
        ]
    })));
    await page.reload();
    const card = name => page.locator(".system-card").filter({ has: page.getByRole("heading", { name, exact: true }) });
    await card("Reading revision").getByRole("button", { name: "Edit System" }).click();
    const next = page.getByRole("button", { name: "Continue", exact: true });
    for (let step = 0; step < 2; step++) await next.click();
    await page.locator('#builderForm [name="weeklyActions"]').fill("Read chapter one");
    for (let step = 0; step < 3; step++) await next.click();
    await page.getByRole("button", { name: "Save Changes" }).click();
    await expect(card("Reading revision").locator(".system-status")).toHaveText("Completed");
    await expect(card("Failed plan").locator(".system-status")).toHaveText("Failed");
    await expect(card("Open-ended plan").locator(".system-status")).toHaveText("In progress");
    await card("Open-ended plan").getByRole("button", { name: "Review System" }).click();
    await page.getByRole("button", { name: "Mark Completed" }).click();
    await expect(page.locator("#reviewSystemView .system-status")).toHaveText("Completed");
    await page.getByRole("button", { name: "Reopen System" }).click();
    await expect(page.locator("#reviewSystemView .system-status")).toHaveText("In progress");
    await expect(page.getByLabel("Action to reopen")).toHaveCount(0);
});

for (const planChange of ["closed and reopened", "renamed action", "deleted"]) {
    test(`a ${planChange} plan rejects outdated Focus credit and preserves the kept session`, async ({ appPage: { page } }) => {
        await page.goto("/friction_html.html#systems");
        await page.evaluate(() => localStorage.setItem("friction-system-builder-v1", JSON.stringify({
            systems: [{ id: "71", name: "Reading plan", fullAction: "Read chapter one",
                weeklyActions: ["Read chapter one"], statusHistory: [{ status: "in-progress", at: 1 }] }]
        })));
        await page.reload();
        await page.getByRole("button", { name: "Continue System" }).click();
        await page.getByLabel("Focus session action").selectOption("mode");
        await page.getByRole("button", { name: "Start System Focus Session" }).click();
        await expect(page.locator("#sessionStatus")).toHaveText("Running");
        await page.evaluate(change => {
            const key = "friction-system-builder-v1";
            const store = JSON.parse(localStorage.getItem(key));
            const system = store.systems[0];
            if (change === "closed and reopened") system.statusHistory.unshift({ status: "in-progress", at: 3 }, { status: "completed", at: 2 });
            if (change === "renamed action") system.weeklyActions = ["Read the introduction"];
            if (change === "deleted") store.systems = [];
            localStorage.setItem(key, JSON.stringify(store));
        }, planChange);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        await expect(page.locator(".session-success")).toContainText("Checklist credit unavailable");
        await page.locator("#tabSessions").click();
        await expect(page.locator("#sessionHistoryList li")).toHaveCount(1);
        await expect(page.locator("#sessionHistoryList")).toContainText("Core action no longer available");
        const checked = await page.evaluate(() => JSON.parse(localStorage.getItem("friction-system-builder-v1")).systems[0]?.completedActions ?? []);
        expect(checked).toEqual([]);
    });
}
