const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID = /^[A-Za-z0-9_-]{1,90}$/;

export function curatedYouTubePlayback(source) {
    const playlist = "PL50KW6aT4UgwEUsUtzUgBMfUbsPUxmi4t";
    if (source?.provider === "youtube" && source.type === "playlist" && source.id === playlist) {
        return `https://www.youtube.com/watch?v=bawm_Ok8P-o&list=${playlist}`;
    }
    return "";
}

export function parseStudyLink(value) {
    if (typeof value !== "string" || value.length > 500) return null;
    let url;
    try { url = new URL(value.trim()); } catch { return null; }
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;

    if (url.hostname === "open.spotify.com") {
        const match = url.pathname.match(/^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?playlist\/([A-Za-z0-9]{22})\/?$/i);
        if (!match) return null;
        const id = match[1];
        return { provider: "spotify", type: "playlist", id, url: `https://open.spotify.com/playlist/${id}` };
    }

    const host = url.hostname.replace(/^www\./, "");
    if (!["youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"].includes(host)) return null;
    const music = host === "music.youtube.com";
    const base = music ? "https://music.youtube.com" : "https://www.youtube.com";
    const list = url.searchParams.get("list") || "";
    if (list.startsWith("RD")) return null;
    const playlistPage = host !== "youtu.be" && /^\/playlist\/?$/.test(url.pathname);
    const watchPage = host === "youtu.be"
        ? /^\/[A-Za-z0-9_-]{11}\/?$/.test(url.pathname) : /^\/watch\/?$/.test(url.pathname);
    if ((playlistPage || watchPage) && PLAYLIST_ID.test(list)) {
        return { provider: "youtube", type: "playlist", id: list, music, url: `${base}/playlist?list=${list}` };
    }
    const id = host === "youtu.be"
        ? url.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1]
        : /^\/watch\/?$/.test(url.pathname) ? url.searchParams.get("v") : null;
    return VIDEO_ID.test(id || "") ? { provider: "youtube", type: "video", id, music, url: `${base}/watch?v=${id}` } : null;
}
