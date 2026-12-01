const PLAYLIST_ID = /^[A-Za-z0-9_-]{12,90}$/;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const MAX_ITEMS = 100;

class PlaylistError extends Error {
    constructor(status, code, message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

async function youtubeList(resource, params, apiKey, fetchImpl) {
    const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
    url.searchParams.set("key", apiKey);
    let response;
    try {
        response = await fetchImpl(url, { signal: AbortSignal.timeout(8000) });
    } catch {
        throw new PlaylistError(502, "provider_unavailable", "YouTube could not be checked right now. Try again later.");
    }
    if (!response.ok) {
        throw new PlaylistError(502, "provider_unavailable", "YouTube could not be checked right now. Try again later.");
    }
    try {
        return await response.json();
    } catch {
        throw new PlaylistError(502, "provider_unavailable", "YouTube returned an unreadable response. Try again later.");
    }
}

function requireYouTubeKey(apiKey) {
    if (!apiKey) throw new PlaylistError(503, "not_configured", "YouTube checking is not configured yet. Try again later.");
}

function requirePublicMusic(video) {
    if (!video || video.status?.privacyStatus !== "public" || video.status?.uploadStatus && video.status.uploadStatus !== "processed") {
        throw new PlaylistError(422, "unavailable", "The source contains a video that is missing, private, or unavailable.");
    }
    if (video.snippet?.categoryId !== "10") {
        throw new PlaylistError(422, "not_music", "YouTube does not label every video in this source as Music.");
    }
}

export async function validateYoutubeVideo(videoId, { apiKey = process.env.YOUTUBE_API_KEY, fetchImpl = fetch } = {}) {
    if (typeof videoId !== "string" || !VIDEO_ID.test(videoId)) {
        throw new PlaylistError(400, "invalid_id", "Paste a valid YouTube video URL.");
    }
    requireYouTubeKey(apiKey);
    const result = await youtubeList("videos", { part: "snippet,status", id: videoId }, apiKey, fetchImpl);
    requirePublicMusic(result.items?.find(video => video.id === videoId));
    return { ok: true, videoId };
}

export async function validateYoutubePlaylist(playlistId, { apiKey = process.env.YOUTUBE_API_KEY, fetchImpl = fetch } = {}) {
    if (typeof playlistId !== "string" || !PLAYLIST_ID.test(playlistId) || playlistId.startsWith("RD")) {
        throw new PlaylistError(400, "invalid_id", "Paste a YouTube playlist page URL, not a video or auto-mix.");
    }
    requireYouTubeKey(apiKey);

    const details = await youtubeList("playlists", { part: "status,contentDetails", id: playlistId }, apiKey, fetchImpl);
    const playlist = details.items?.[0];
    if (!playlist || playlist.status?.privacyStatus !== "public") {
        throw new PlaylistError(404, "not_public", "YouTube could not find a public playlist at that link. Open the playlist on YouTube and copy its public Share link.");
    }
    const itemCount = playlist.contentDetails?.itemCount;
    if (!Number.isInteger(itemCount) || itemCount < 1) {
        throw new PlaylistError(422, "empty", "That playlist has no videos to check.");
    }
    if (itemCount > MAX_ITEMS) {
        throw new PlaylistError(422, "too_large", "Use a playlist with 100 items or fewer.");
    }

    const orderedIds = [];
    let nextPageToken = "";
    for (let pageIndex = 0; pageIndex < Math.ceil(MAX_ITEMS / 50); pageIndex++) {
        const page = await youtubeList("playlistItems", {
            part: "contentDetails",
            playlistId,
            maxResults: 50,
            ...(nextPageToken ? { pageToken: nextPageToken } : {})
        }, apiKey, fetchImpl);
        for (const item of page.items || []) {
            orderedIds.push(item.contentDetails?.videoId || "");
        }
        if (orderedIds.length > MAX_ITEMS) {
            throw new PlaylistError(422, "too_large", "Use a playlist with 100 items or fewer.");
        }
        nextPageToken = page.nextPageToken || "";
        if (!nextPageToken) break;
    }
    if (nextPageToken || orderedIds.length !== itemCount) {
        throw new PlaylistError(422, "incomplete", "YouTube did not return every playlist item. Try again later.");
    }

    if (orderedIds.length === 0) {
        throw new PlaylistError(422, "empty", "That playlist has no videos to check.");
    }
    const uniqueIds = [...new Set(orderedIds.filter((id) => VIDEO_ID.test(id)))];
    const videos = new Map();
    for (let offset = 0; offset < uniqueIds.length; offset += 50) {
        const batch = await youtubeList("videos", {
            part: "snippet,status",
            id: uniqueIds.slice(offset, offset + 50).join(",")
        }, apiKey, fetchImpl);
        for (const video of batch.items || []) videos.set(video.id, video);
    }

    for (const id of orderedIds) {
        requirePublicMusic(videos.get(id));
    }
    return { ok: true, playlistId, videoIds: orderedIds };
}

export async function GET(request) {
    const params = new URL(request.url).searchParams;
    const id = params.get("id");
    try {
        const type = params.get("type") ?? "playlist";
        if (type !== "playlist" && type !== "video") throw new PlaylistError(400, "invalid_type", "Choose a YouTube video or playlist.");
        const result = type === "video" ? await validateYoutubeVideo(id) : await validateYoutubePlaylist(id);
        return Response.json(result, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        if (!(error instanceof PlaylistError)) console.error("Playlist validation failed", error);
        const status = error instanceof PlaylistError ? error.status : 502;
        const code = error instanceof PlaylistError ? error.code : "provider_unavailable";
        const message = error instanceof PlaylistError ? error.message : "YouTube could not be checked right now. Try again later.";
        return Response.json({ ok: false, code, message }, { status, headers: { "Cache-Control": "no-store" } });
    }
}
