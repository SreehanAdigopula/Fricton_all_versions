import assert from "node:assert/strict";
import test from "node:test";
import { validateYoutubePlaylist, validateYoutubeVideo, GET } from "../api/validate-playlist.js";

const playlistId = "PLgH-cvndxsGIVrze52EHYH5hxojRm45e1";
const musicId = "J7p4bzqLvCw";
const otherId = "nE_XAauwu1I";

function fakeGoogle({ privacy = "public", itemCount = 2, ids = [musicId, otherId], categories = ["10", "10"], missing = [], embeddable = true } = {}) {
    const calls = [];
    const fetchImpl = async (url) => {
        const resource = url.pathname.split("/").at(-1);
        calls.push(resource);
        let items;
        if (resource === "playlists") {
            items = [{ status: { privacyStatus: privacy }, contentDetails: { itemCount } }];
        } else if (resource === "playlistItems") {
            items = ids.map((id) => ({ contentDetails: { videoId: id } }));
        } else if (resource === "videos") {
            items = ids.filter((id) => !missing.includes(id)).map((id, index) => ({
                id,
                status: { embeddable, privacyStatus: "public" },
                snippet: { categoryId: categories[index] }
            }));
        }
        return { ok: true, json: async () => ({ items }) };
    };
    return { fetchImpl, calls };
}

test("checks every public music item in a playlist, including externally playable videos", async () => {
    const google = fakeGoogle({ embeddable: false });
    const result = await validateYoutubePlaylist(playlistId, { apiKey: "fictional-test-key", fetchImpl: google.fetchImpl });
    assert.deepEqual(result.videoIds, [musicId, otherId]);
    assert.deepEqual(google.calls, ["playlists", "playlistItems", "videos"]);
});

test("rejects malformed, private, empty, oversized, and nonmusic playlists", async () => {
    await assert.rejects(validateYoutubePlaylist("https://www.youtube.com/watch?v=abc", { apiKey: "test" }), { code: "invalid_id" });
    for (const [setup, code] of [
        [{ privacy: "private" }, "not_public"],
        [{ itemCount: 0 }, "empty"],
        [{ itemCount: 101 }, "too_large"],
        [{ categories: ["10", "20"] }, "not_music"],
        [{ missing: [otherId] }, "unavailable"],
        [{ ids: [musicId] }, "incomplete"]
    ]) {
        await assert.rejects(validateYoutubePlaylist(playlistId, { apiKey: "test", fetchImpl: fakeGoogle(setup).fetchImpl }), { code });
    }
});

test("checks later playlist pages so nonmusic items cannot hide after item 50", async () => {
    let itemPages = 0;
    const fetchImpl = async (url) => {
        const resource = url.pathname.split("/").at(-1);
        let result;
        if (resource === "playlists") {
            result = { items: [{ status: { privacyStatus: "public" }, contentDetails: { itemCount: 51 } }] };
        } else if (resource === "playlistItems") {
            itemPages += 1;
            result = url.searchParams.has("pageToken")
                ? { items: [{ contentDetails: { videoId: otherId } }] }
                : { items: Array.from({ length: 50 }, () => ({ contentDetails: { videoId: musicId } })), nextPageToken: "next" };
        } else {
            result = { items: [
                { id: musicId, status: { embeddable: true, privacyStatus: "public" }, snippet: { categoryId: "10" } },
                { id: otherId, status: { embeddable: true, privacyStatus: "public" }, snippet: { categoryId: "20" } }
            ] };
        }
        return { ok: true, json: async () => result };
    };
    await assert.rejects(validateYoutubePlaylist(playlistId, { apiKey: "test", fetchImpl }), { code: "not_music" });
    assert.equal(itemPages, 2);
});

test("fails closed when the server key or Google response is unavailable", async () => {
    await assert.rejects(validateYoutubePlaylist(playlistId, { apiKey: "" }), { code: "not_configured" });
    const response = await GET(new Request("https://example.test/api/validate-playlist?id=bad"));
    assert.equal(response.status, 400);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal((await response.json()).code, "invalid_id");
    await assert.rejects(validateYoutubePlaylist(playlistId, {
        apiKey: "test",
        fetchImpl: async () => ({ ok: false })
    }), { code: "provider_unavailable" });
});


test("checks a single public Music video", async () => {
    const options = (overrides) => ({ apiKey: "test", fetchImpl: fakeGoogle(overrides).fetchImpl });
    assert.deepEqual(await validateYoutubeVideo(musicId, options({ embeddable: false })), { ok: true, videoId: musicId });
    await assert.rejects(validateYoutubeVideo(musicId, options({ categories: ["20", "10"] })), { code: "not_music" });
    await assert.rejects(validateYoutubeVideo(musicId, options({ missing: [musicId] })), { code: "unavailable" });
    await assert.rejects(validateYoutubeVideo("bad", options()), { code: "invalid_id" });
    await assert.rejects(validateYoutubeVideo(musicId, { apiKey: "" }), { code: "not_configured" });
    const response = await GET(new Request("https://example.test/api/validate-playlist?type=other&id=bad"));
    assert.equal((await response.json()).code, "invalid_type");
});
