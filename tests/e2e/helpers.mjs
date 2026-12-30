import { expect, test as base } from "@playwright/test";

export const STORAGE_KEY = "friction-v1-state";

export const test = base.extend({
    appPage: async ({ page }, use, testInfo) => {
        const errors = [];
        const consoleMessages = [];
        const failedRequests = [];
        page.on("pageerror", (error) => {
            errors.push(`pageerror: ${error.message}`);
            consoleMessages.push(`pageerror: ${error.message}`);
        });
        page.on("console", (message) => {
            consoleMessages.push(`${message.type()}: ${message.text()}`);
            const handledMediaError = message.location().url.includes("/api/validate-playlist?")
                && /^Failed to load resource: the server responded with a status of (4|5)\d\d\b/.test(message.text());
            if (message.type() === "error" && !handledMediaError) errors.push(`console: ${message.text()}`);
        });
        page.on("requestfailed", (request) => {
            failedRequests.push(`${request.method()} ${request.url()} - ${request.failure()?.errorText || "unknown"}`);
        });
        await mockExternalServices(page);
        await use({ page, errors, consoleMessages, failedRequests });
        await testInfo.attach("browser-diagnostics.json", {
            body: JSON.stringify({ consoleMessages, failedRequests }, null, 2),
            contentType: "application/json"
        });
        expect(errors, "Unexpected browser errors").toEqual([]);
    }
});

export { expect };

export async function mockExternalServices(page, { skipGuide = true } = {}) {
    if (skipGuide) await page.addInitScript(() => {
        try { localStorage.setItem("friction-guide-seen", "seen"); } catch { /* Storage tests may deny this. */ }
    });
    await page.route("**/api/validate-playlist?*", async (route) => {
        const { searchParams } = new URL(route.request().url());
        const id = searchParams.get("id");
        const type = searchParams.get("type");
        const verified = type === "video" ? id === "J7p4bzqLvCw" : id === "PLgH-cvndxsGIVrze52EHYH5hxojRm45e1";
        await route.fulfill({
            status: verified ? 200 : 422,
            json: verified
                ? (type === "video" ? { ok: true, videoId: id } : { ok: true, playlistId: id, videoIds: ["J7p4bzqLvCw"] })
                : { ok: false, code: "not_music", message: "YouTube does not label every video in this source as Music." }
        });
    });
    await page.route("https://worldtimeapi.org/**", async (route) => {
        await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ unixtime: 1_788_966_000 })
        });
    });
    await page.route(/https:\/\/(?:www\.)?youtube\.com\/embed\/.*/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: "<!doctype html><title>Mock YouTube Player</title><button aria-label='Play video'>Play video</button>"
        });
    });
    await page.route(/https:\/\/open\.spotify\.com\/embed\/.*/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: "<!doctype html><title>Mock Spotify Player</title><button aria-label='Play'>Play</button>"
        });
    });
}

export async function openFresh(page, seed = null, path = "/friction_html.html") {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await page.evaluate(({ key, value }) => {
        localStorage.removeItem(key);
        if (value) localStorage.setItem(key, JSON.stringify(value));
    }, { key: STORAGE_KEY, value: seed });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#appShell")).toBeVisible();
}

export async function getState(page) {
    return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
}

export async function openFocus(page) {
    await page.getByRole("button", { name: "Focus", exact: true }).click();
    await expect(page.locator("#panel-focus")).toBeVisible();
}

export async function seedState(page, seed) {
    await page.evaluate(({ key, value }) => {
        localStorage.setItem(key, JSON.stringify(value));
    }, { key: STORAGE_KEY, value: seed });
    await page.reload({ waitUntil: "domcontentloaded" });
}

export async function keepReviewedSession(page) {
    await page.getByRole("button", { name: "Keep Session" }).click();
    await expect.poll(async () => (await getState(page))?.sessionState).toBe("idle");
}

export async function expireRegularTimer(page) {
    if ((await getState(page))?.sessionState === "paused") {
        await page.locator("#breakBtn").click();
    }
    await expect.poll(async () => (await getState(page))?.sessionState).toBe("running");
    const { timerEndsAt } = await getState(page);
    await page.clock.setFixedTime(new Date(timerEndsAt + 1000));
    await expect.poll(async () => (await getState(page))?.sessionState).toBe("awaiting-result");
}
