import { expect, getState, openFocus, openFresh, test } from "./helpers.mjs";

const spotify = "https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO";
const youtube = "https://www.youtube.com/playlist?list=PLgH-cvndxsGIVrze52EHYH5hxojRm45e1";
const video = "https://music.youtube.com/watch?v=J7p4bzqLvCw";

async function saveLink(page, url) {
    await page.locator("#customMediaInput").fill(url);
    await page.locator("#saveCustomLinkBtn").click();
}

test("all twelve built-in presets play locally, switch, pause, and support a silent volume", async ({ appPage: { page } }) => {
    await openFresh(page, { focusEnvironment: { selected: "nature", selectedTrackId: "nature-99" } });
    await openFocus(page);
    await expect(page.locator("#currentTrackLabel")).toHaveText("River");
    for (const [collection, expected] of [["nature", 7], ["noise", 3], ["handpan", 2]]) {
        const select = page.locator(`#${collection}TrackList`);
        const tracks = await select.locator("option").evaluateAll(options => options.map(option => ({ value: option.value, label: option.label })));
        expect(tracks).toHaveLength(expected);
        for (const { value, label } of tracks) {
            await select.selectOption(value);
            await expect(page.locator("#currentTrackLabel")).toHaveText(label);
            await expect(page.locator("#focusMediaFrame")).toHaveAttribute("src", "about:blank");
            await page.locator("#environmentPlayBtn").click();
            await expect(page.locator("#focusGeneratedCaption")).toHaveText("Playing in this tab");
        }
    }
    await page.locator("#environmentVolume").focus();
    await page.keyboard.press("Home");
    expect((await getState(page)).focusEnvironment.volume).toBe(0);
    await page.locator("#showMediaBtn").click();
    await page.locator("#environmentPauseBtn").click();
    await expect(page.locator("#focusGeneratedCaption")).toHaveText("Use Play to start.");
    await page.reload();
    await expect(page.locator("#currentTrackLabel")).toHaveText("Handpan Echo");
});

test("Spotify replaces local audio, restores after a break, and can be removed", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    await page.locator("#startBtn").click();
    await page.locator("#environmentPlayBtn").click();
    await saveLink(page, `${spotify}?si=tracking`);
    const frame = page.locator("#focusMediaFrame");
    await expect(frame).toHaveAttribute("src", /open\.spotify\.com\/embed\/playlist/);
    await expect(frame).not.toHaveAttribute("sandbox", /.+/);
    await expect(page.locator("#environmentPlayBtn")).toBeDisabled();
    expect((await getState(page)).focusEnvironment.customLink).toBe(spotify);
    expect((await getState(page)).focusEnvironment.isPlaying).toBe(false);
    await page.locator("#breakBtn").click();
    await expect(frame).toHaveAttribute("src", "about:blank");
    await page.locator("#breakBtn").click();
    await expect(frame).toHaveAttribute("src", /open\.spotify\.com\/embed\/playlist/);
    await page.reload();
    await expect(frame).toBeVisible();
    await page.locator("#removeCustomLinkBtn").click();
    await expect(page.locator("#focusGeneratedCaption")).toBeVisible();
    await expect(page.locator("#sessionStatus")).toHaveText("Running");
});

test("checked YouTube music links open externally and are rechecked on each open", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    await page.locator("#startBtn").click();
    await page.context().route("https://music.youtube.com/watch?*", route => route.fulfill({ body: "YouTube Music test page" }));
    await saveLink(page, youtube);
    await expect(page.locator("#customMediaFeedback")).toHaveAttribute("data-tone", "success");
    await saveLink(page, video);
    await expect(page.locator("#savedCustomLink")).toHaveText(video);
    await expect(page.locator("#focusMediaFrame")).toHaveAttribute("src", "about:blank");
    await page.reload();
    const check = page.waitForRequest(url => url.url().includes("/api/validate-playlist?") && url.url().includes("type=video"));
    const popupPromise = page.waitForEvent("popup");
    await page.locator("#openYoutubePlaylistBtn").click();
    const popup = await popupPromise;
    await check;
    await popup.waitForURL(video);
    await popup.close();
    await expect(page.locator("#sessionStatus")).toHaveText("Running");
});

test("a failed YouTube check keeps the prior source and never opens unchecked media", async ({ appPage: { page } }) => {
    await openFresh(page, { focusEnvironment: { selected: "custom", customLink: youtube } });
    await openFocus(page);
    await page.route("**/api/validate-playlist?*", route => route.fulfill({
        status: 503, json: { ok: false, message: "YouTube could not be checked right now." }
    }));
    await saveLink(page, video);
    await expect(page.locator("#customMediaFeedback")).toContainText("could not be checked");
    await expect(page.locator("#savedCustomLink")).toHaveText(youtube);
    const popupPromise = page.waitForEvent("popup");
    await page.locator("#openYoutubePlaylistBtn").click();
    const popup = await popupPromise;
    await expect.poll(() => popup.isClosed()).toBe(true);
    await expect(page.locator("#focusMediaFrame")).toHaveAttribute("src", "about:blank");
    expect((await getState(page)).focusEnvironment.customLink).toBe(youtube);
});

test("footer links to rules, policies, and the public feedback form on mobile", async ({ appPage }) => {
    const { page } = appPage;
    await page.setViewportSize({ width: 390, height: 844 });
    await openFresh(page);
    const footer = page.locator(".site-footer");
    await expect(footer).toContainText("Need the ground rules or help?");
    await expect(footer.getByRole("link", { name: "App Rules" })).toHaveAttribute("href", "app-rules.html");
    await expect(footer.getByRole("link", { name: "Privacy & Terms", exact: true })).toHaveAttribute("href", "policies.html");
    const feedback = footer.getByRole("link", { name: "Questions & feedback form" });
    await expect(feedback).toHaveAttribute("href", "https://docs.google.com/forms/d/e/1FAIpQLSf4PdK-JP6FYF6TwuzfrzJkB_G1odhQgsdREWBqOr_Fbipi5A/viewform");
    await expect(feedback).toHaveAttribute("rel", "noopener noreferrer");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.setViewportSize({ width: 320, height: 720 });
    await footer.getByRole("link", { name: "App Rules" }).click();
    await expect(page.getByRole("heading", { name: "App Rules" })).toBeVisible();
    await expect(page.getByText(/keeping a completed session shows a dismissible message/i)).toBeVisible();
    await expect(page.getByText("Download backup first", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("navigation", { name: "Rules and policy links" }).getByRole("link", { name: "Privacy & Terms", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Privacy & Terms", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Prototype Terms of Use" })).toBeVisible();
    await expect(page.getByText(/each person’s timer, distractions, breaks, and results are tracked separately/i)).toBeVisible();
    await expect(page.getByText(/Friction can show a generic time-up alert on your device/i)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("original YouTube picks are attributed links and leave the Focus timer running", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    await page.locator("#startBtn").click();
    await page.locator("#environmentPlayBtn").click();
    await expect(page.locator("#focusGeneratedCaption")).toHaveText("Playing in this tab");
    await page.getByText("YouTube picks · open on YouTube", { exact: true }).click();
    const picks = page.locator(".youtube-picks").filter({ hasText: "YouTube picks · open on YouTube" });
    await expect(picks).toContainText("original YouTube uploaders");
    const links = picks.getByRole("link");
    await expect(links).toHaveCount(12);
    const sources = await links.evaluateAll(items => items.map(link => ({
        url: link.href, target: link.target, rel: link.rel
    })));
    expect(new Set(sources.map(({ url }) => url)).size).toBe(12);
    expect(sources.every(({ url, target, rel }) => /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(url)
        && target === "_blank" && rel.includes("noopener"))).toBe(true);
    await page.context().route("https://www.youtube.com/watch?*", route => route.fulfill({ body: "Original YouTube upload" }));
    const [popup] = await Promise.all([
        page.waitForEvent("popup"),
        links.getByText("Rain River Waterfall", { exact: true }).click()
    ]);
    await popup.waitForURL("https://www.youtube.com/watch?v=nE_XAauwu1I");
    await popup.close();
    await expect(page.locator("#sessionStatus")).toHaveText("Running");
    await expect(page.locator("#focusGeneratedCaption")).toHaveText("Use Play to start.");
    await expect(page.locator("#focusMediaFrame")).toHaveAttribute("src", "about:blank");
});

test("the curated BBC Earth playlist can be saved and played with no API key", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    const playlist = "PL50KW6aT4UgwEUsUtzUgBMfUbsPUxmi4t";
    const playUrl = `https://www.youtube.com/watch?v=bawm_Ok8P-o&list=${playlist}`;
    await page.context().route(playUrl, route => route.fulfill({ body: "Curated BBC Earth playlist" }));
    await saveLink(page, `https://www.youtube.com/playlist?list=${playlist}`);
    await expect(page.locator("#customMediaFeedback")).toHaveText("Curated playlist saved. Use Play on YouTube to listen.");
    const [popup] = await Promise.all([
        page.waitForEvent("popup"),
        page.locator("#openYoutubePlaylistBtn").click()
    ]);
    await expect(popup).toHaveURL(playUrl);
    await popup.close();
});

test("resetting local data cancels a pending media save from another tab", async ({ appPage: { page } }) => {
    await openFresh(page);
    await openFocus(page);
    let finishCheck;
    const pendingCheck = new Promise(resolve => { finishCheck = resolve; });
    await page.route("**/api/validate-playlist?*", async route => {
        await pendingCheck;
        await route.fulfill({ json: { ok: true, videoId: "J7p4bzqLvCw" } });
    });
    await saveLink(page, video);
    const form = page.locator("#customMediaInput");
    await expect(page.locator("#saveCustomLinkBtn")).toBeDisabled();

    const other = await page.context().newPage();
    await other.goto("/friction_html.html", { waitUntil: "domcontentloaded" });
    await other.locator("#tabSettings").click();
    await other.locator("#signOutBtn").click();
    await other.locator("#resetDataInput").fill("CLEAR");
    await other.locator("#confirmResetDataBtn").click();
    try {
        await expect(form).toHaveValue("");
        await expect(page.locator("#saveCustomLinkBtn")).toBeEnabled();
    } finally {
        finishCheck();
    }
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect(await getState(page)).toBeNull();
    await expect(page.locator("#savedCustomLink")).toHaveText("No custom link saved yet.");
    await other.close();
});
