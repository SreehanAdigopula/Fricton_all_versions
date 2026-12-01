import { expect, expireRegularTimer, getState, mockExternalServices, openFocus, openFresh, test } from "./helpers.mjs";

test.use({ video: "off" });

const video = "https://music.youtube.com/watch?v=J7p4bzqLvCw";
const spotify = "https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO";

async function holdYouTubeCheck(page) {
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route("**/api/validate-playlist?*", async route => {
        await gate;
        await route.fulfill({ json: { ok: true, videoId: "J7p4bzqLvCw" } });
    });
    await page.locator("#customMediaInput").fill(video);
    await page.locator("#saveCustomLinkBtn").click();
    await expect(page.locator("#customMediaFeedback")).toContainText("Checking the Music category");
    return release;
}

test("a delayed YouTube check does not replace a newer built-in track choice", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    const release = await holdYouTubeCheck(page);
    const response = page.waitForResponse("**/api/validate-playlist?*");
    try {
        await page.locator("#natureTrackList").selectOption("nature-3");
        await expect(page.locator("#currentTrackLabel")).toHaveText("Ocean");
    } finally {
        release();
    }
    await (await response).finished();
    await expect(page.locator("#saveCustomLinkBtn")).toBeEnabled();
    await expect(page.locator("#currentTrackLabel")).toHaveText("Ocean");
    expect((await getState(page)).focusEnvironment.customLink).toBe("");
});

test("an edited link can replace a pending check and survives unrelated navigation", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    const release = await holdYouTubeCheck(page);
    const response = page.waitForResponse("**/api/validate-playlist?*");
    const input = page.locator("#customMediaInput");
    try {
        await input.fill(spotify);
        await page.locator("#tabPet").click();
        await openFocus(page);
        await expect(input).toHaveValue(spotify);
        await expect(page.locator("#saveCustomLinkBtn")).toBeEnabled();
        await page.locator("#saveCustomLinkBtn").click();
        await expect(page.locator("#customMediaFeedback")).toContainText("Spotify playlist saved");
    } finally {
        release();
    }
    await (await response).finished();
    await expect(page.locator("#savedCustomLink")).toHaveText(spotify);
    expect((await getState(page)).focusEnvironment.customLink).toBe(spotify);
});

test("simultaneous reviews commit just one session and ignore the stale result", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    await page.locator("#startBtn").click();
    await expireRegularTimer(page);
    const second = await page.context().newPage();
    await mockExternalServices(second);
    await second.goto("/friction_html.html", { waitUntil: "domcontentloaded" });
    await expect(second.locator("#sessionStatus")).toHaveText("Awaiting Result");
    await page.locator("#completeBtn").click();
    await second.locator("#failBtn").click();

    await Promise.all([page, second].map(tab => tab.getByRole("button", { name: "Keep Session" }).click()));
    for (const tab of [page, second]) await expect(tab.locator("#sessionStatus")).toHaveText("Ready");
    const state = await getState(page);
    expect(state.sessionHistory).toHaveLength(1);
    expect(state.totalCompletedSessions + state.totalFailedSessions).toBe(1);
    await second.close();
});

test("a second tab cannot silently change the visible action sent to Focus", async ({ appPage: { page } }) => {
    await page.goto("/system-builder.html", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => localStorage.setItem("friction-system-builder-v1", JSON.stringify({
        systems: [{ id: "1", name: "Reading plan", fullAction: "Read two chapters", reducedAction: "Read one section",
            survivalAction: "Read one page" }]
    })));
    await page.reload({ waitUntil: "domcontentloaded" });
    const second = await page.context().newPage();
    await mockExternalServices(second);
    await second.goto("/system-builder.html", { waitUntil: "domcontentloaded" });
    for (const tab of [page, second]) await tab.getByRole("button", { name: "Continue System" }).click();
    await expect(second.locator("#todayAction")).toHaveText("Read two chapters");
    await page.getByRole("button", { name: "Low", exact: true }).click();
    await expect(page.locator("#todayAction")).toHaveText("Read one section");
    const start = second.getByRole("button", { name: "Start System Focus Session" });
    await start.click();
    await expect(second.locator("#todayAction")).toHaveText("Read one section");
    await expect(second.getByText("This system changed. Choose an available action and try again.")).toBeVisible();
    await start.click();
    await expect(second.locator("#focusSystemAction")).toHaveText("Reading plan · Read one section");
    await second.close();
});

test("a break and resume in System Builder restores audio in the original Focus tab", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    await page.locator("#startBtn").click();
    await page.locator("#environmentPlayBtn").click();
    const caption = page.locator("#focusGeneratedCaption");
    await expect(caption).toHaveText("Playing in this tab");
    const second = await page.context().newPage();
    await mockExternalServices(second);
    await second.goto("/system-builder.html", { waitUntil: "domcontentloaded" });
    const mini = second.getByRole("complementary", { name: "Floating focus session" });
    await mini.getByRole("button", { name: "Break" }).click();
    await expect(page.locator("#sessionStatus")).toHaveText("Paused");
    await expect(caption).toHaveText("Use Play to start.");
    await mini.getByRole("button", { name: "Resume" }).click();
    await expect(page.locator("#sessionStatus")).toHaveText("Running");
    await expect(caption).toHaveText("Playing in this tab");
    await second.close();
});

test("Space on the System Builder page does not start a hidden Focus session", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    await page.locator("#tabSystemBuilder").click();
    await expect(page.getByRole("button", { name: "Build a New System" })).toBeVisible();
    await page.keyboard.press("Space");
    const mini = page.getByRole("complementary", { name: "Floating focus session" });
    await expect(mini).toBeHidden();
    expect((await getState(page)).sessionState).toBe("idle");
});

test("pasting a long reference into Parking Lot keeps a narrow window usable", async ({ appPage: { page } }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await openFresh(page);
    await openFocus(page);
    const reference = "https://example.com/" + "longreference".repeat(10);
    await page.locator("#parkingLotInput").fill(reference);
    await page.locator("#parkThoughtBtn").click();
    await expect(page.locator("#parkingLotList")).toContainText(reference);
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    expect(fits).toBe(true);
});
