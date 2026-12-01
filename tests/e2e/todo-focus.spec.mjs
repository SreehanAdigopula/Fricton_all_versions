import { expect, getState, keepReviewedSession, mockExternalServices, openFresh, test } from "./helpers.mjs";

const builderKey = "friction-system-builder-v1";

function todos(page) {
    return page.locator("#parkingSection").selectOption("tasks");
}

async function addTask(page, text) {
    await page.locator("#parkingLotInput").fill(text);
    await page.locator("#parkThoughtBtn").click();
}

test("a To-Do session uses the same timer and completes its task only when a success is kept", async ({ appPage: { page } }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await openFresh(page, { activeTab: "focus", taskParking: ["Read two chapters"], completedParkingTasks: [] });
    await todos(page);
    const task = page.locator("#parkingLotList li").filter({ hasText: "Read two chapters" });
    const start = task.getByRole("button", { name: "Start Focus" });
    await start.click();
    await expect(page.locator("#focusSessionType")).toHaveText("To-Do session");
    await expect(page.locator("#focusSystemAction")).toHaveText("Read two chapters");
    await expect(start).toBeDisabled();
    await page.locator("#failBtn").click();
    await keepReviewedSession(page);
    await expect(task.getByRole("button", { name: "Done", exact: true })).toBeVisible();

    await start.click();
    await page.locator("#completeBtn").click();
    await page.getByRole("button", { name: "Delete Session" }).click();
    await expect(task.getByRole("button", { name: "Done", exact: true })).toBeVisible();

    await start.click();
    await expect(page.locator("#focusSessionType")).toHaveText("To-Do session");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#focusSessionType")).toHaveText("To-Do session");
    await page.locator("#tabSessions").click();
    const mini = page.getByRole("complementary", { name: "Floating focus session" });
    await expect(mini).toContainText("Read two chapters");
    await mini.getByRole("button", { name: "Completed" }).click();
    await keepReviewedSession(page);
    await expect(page.locator(".session-success")).toContainText("Read two chapters · Task marked done");
    await page.locator("#sessionTypeFilter").selectOption("todo");
    const rows = page.locator("#sessionHistoryList li");
    await expect(rows.locator("strong")).toHaveText(["Completed · To-Do session", "Deleted · To-Do session", "Failed · To-Do session"]);
    await expect(rows.nth(1)).not.toContainText("Read two chapters");
    await page.locator("#tabFocus").click();
    await todos(page);
    await expect(task.getByRole("button", { name: "Undo" })).toBeVisible();
});

test("an old task session never checks off a replacement with the same wording", async ({ appPage: { page } }) => {
    await openFresh(page, { activeTab: "focus", settings: { askSystemForTasks: false }, taskParking: ["Read chapter one"] });
    await todos(page);
    const list = page.locator("#parkingLotList");
    await list.getByRole("button", { name: "Start Focus" }).click();
    const other = await page.context().newPage();
    await mockExternalServices(other);
    await other.goto("/friction_html.html#focus-session");
    await todos(other);
    await other.locator("#parkingLotList").getByRole("button", { name: "Dismiss" }).click();
    await addTask(other, "Read chapter one");
    await expect(other.locator("#parkingLotList")).toContainText("Read chapter one");
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    await expect(page.locator(".session-success")).toContainText("Task no longer available");
    await expect(other.locator("#parkingLotList").getByRole("button", { name: "Done", exact: true })).toBeVisible();
    await other.close();
});

test("the opt-in prompt opens a draft and finishing an activated system checks off its source task", async ({ appPage: { page } }) => {
    test.setTimeout(60_000);
    await openFresh(page, { activeTab: "focus" });
    await todos(page);
    const prompt = page.getByRole("dialog", { name: "Build a system for this task?" });
    await addTask(page, "Read an essay");
    await expect(prompt).toContainText("Read an essay");
    await prompt.getByRole("button", { name: "Keep as To-Do" }).click();
    expect(await page.evaluate(key => localStorage.getItem(key), builderKey)).toBeNull();

    await page.locator("#tabSettings").click();
    const toggle = page.locator("#askSystemForTasks");
    await toggle.uncheck();
    await page.reload();
    await expect(toggle).not.toBeChecked();
    await page.locator("#tabFocus").click();
    await todos(page);
    await addTask(page, "Review a quiz");
    await expect(page.locator("#parkingLotList")).toContainText("Review a quiz");
    await expect(prompt).toBeHidden();
    await page.locator("#parkingLotList li").filter({ hasText: "Review a quiz" })
        .getByRole("button", { name: "Build a System" }).click();
    await expect(page.locator('#builderForm [name="name"]')).toHaveValue("Review a quiz");
    await page.getByRole("button", { name: "Close" }).click();
    expect(await page.evaluate(key => localStorage.getItem(key), builderKey)).toBeNull();
    await page.goto("/friction_html.html#focus-session");
    await page.locator("#tabSettings").click();
    await toggle.check();
    await page.locator("#tabFocus").click();
    await todos(page);

    await addTask(page, "Read two chapters");
    await prompt.getByRole("button", { name: "Yes, Build a System" }).click();
    await expect(page).toHaveURL(/friction_html\.html#task-/);
    const field = name => page.locator(`#builderForm [name="${name}"]`);
    await expect(field("name")).toHaveValue("Read two chapters");
    await expect(field("goal")).toHaveValue("Read two chapters");
    expect(await page.evaluate(key => localStorage.getItem(key), builderKey)).toBeNull();
    const next = page.getByRole("button", { name: "Continue", exact: true });
    for (let step = 0; step < 3; step++) await next.click();
    await expect(field("weeklyActions")).toHaveValue("Read two chapters");
    await field("fullAction").fill("Read both chapters");
    await field("reducedAction").fill("Read one page");
    await field("survivalAction").fill("Open the book");
    await next.click();
    await next.click();
    await page.getByRole("button", { name: "Activate My System" }).click();
    await page.getByRole("button", { name: "Continue System" }).click();
    await page.getByRole("button", { name: "Start System Focus Session" }).click();
    await page.locator("#completeBtn").click();
    await keepReviewedSession(page);
    await expect(page.locator(".session-success")).toContainText("System completed!");
    await todos(page);
    const linked = page.locator("#parkingLotList li").filter({ hasText: "Read two chapters" });
    await expect(linked.getByRole("button", { name: "Undo" })).toBeVisible();
    await linked.getByRole("button", { name: "Undo" }).click();
    await expect(linked.getByRole("button", { name: "Done", exact: true })).toBeVisible();
    await page.reload();
    await todos(page);
    await expect(linked.getByRole("button", { name: "Done", exact: true })).toBeVisible();
    await linked.getByRole("button", { name: "Review System" }).click();
    await expect(page.locator("#reviewSystemView .system-status")).toHaveText("Completed");
    const plans = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).systems, builderKey);
    expect(plans).toHaveLength(1);
    expect((await getState(page)).todoTasks).toHaveLength(3);
    await page.getByRole("button", { name: "Reopen System" }).click();
    await page.getByLabel("Action to reopen").selectOption("Read two chapters");
    await page.getByRole("button", { name: "Confirm Reopen" }).click();
    await page.getByRole("button", { name: /Return to Today/ }).click();
    await page.getByRole("checkbox", { name: "Read two chapters" }).click();
    await expect(page.locator("#reviewSystemView .system-status")).toHaveText("Completed");
    await page.goto("/friction_html.html#focus-session");
    await todos(page);
    await expect(linked.getByRole("button", { name: "Undo" })).toBeVisible();
});
