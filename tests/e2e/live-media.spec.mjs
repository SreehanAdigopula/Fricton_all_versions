import { expect, test } from "@playwright/test";

test.use({ video: "off" });

test.beforeEach(async ({ page }) => {
    // The first-visit tour covers the page, so mark it seen.
    await page.addInitScript(() => localStorage.setItem("friction-guide-seen", "seen"));
});

test("live Spotify Nature Sounds playlist can start preview playback", async ({ page }) => {
    await page.goto("/friction_html.html", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Focus", exact: true }).click();
    await page.locator("#customMediaInput").fill("https://open.spotify.com/playlist/37i9dQZF1DX4PP3DA4J0N8");
    await page.locator("#saveCustomLinkBtn").click();
    const frame = page.locator("#focusMediaFrame");
    await expect(frame).toBeVisible();
    await expect(frame).toHaveAttribute("src", /open\.spotify\.com\/embed\/playlist/);
    const player = page.frameLocator("#focusMediaFrame");
    await expect(player.getByText("Nature Sounds", { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    await player.getByRole("button", { name: "Play", exact: true }).first().click();
    await expect(player.getByRole("button", { name: "Pause", exact: true }).first()).toBeVisible();
    await expect(page.locator("#openSpotifyPlaylistBtn")).toBeVisible();
});

test("live YouTube validation reaches the configured provider", async ({ request }) => {
    const result = await request.get("/api/validate-playlist?type=video&id=J7p4bzqLvCw");
    const body = await result.json();
    test.skip(body.code === "not_configured", "Preview has no YouTube Data API key.");
    expect(result.ok(), body.message).toBe(true);
    expect(body.videoId).toBe("J7p4bzqLvCw");
});

test("the BBC Earth nature playlist opens on YouTube", async ({ page }) => {
    await page.goto("/friction_html.html", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Focus", exact: true }).click();
    await page.getByText("More nature on YouTube", { exact: true }).click();
    const [popup] = await Promise.all([
        page.waitForEvent("popup"),
        page.getByRole("link", { name: "Animal ASMR playlist · BBC Earth" }).click()
    ]);
    await expect(popup).toHaveURL(/youtube\.com\/watch\?v=bawm_Ok8P-o&list=PL50KW6aT4UgwEUsUtzUgBMfUbsPUxmi4t/);
    await expect(popup).toHaveTitle(/Animal ASMR.*YouTube/i, { timeout: 15_000 });
    await popup.close();
});
