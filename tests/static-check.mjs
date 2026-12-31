import { existsSync, readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { petSketch } from "../pet-art.js";

const root = process.cwd();
const failures = [];
const requiredFiles = [
    "friction_html.html",
    "frictionJS.js",
    "focus-progress.js",
    "fictioncss.css",
    "friction-logo.svg",
    "favicon.svg",
    "app-rules.html",
    "policies.html",
    "system-builder.html",
    "system-builder.css",
    "system-builder.js",
    "system-progress.js",
    "pet-art.js",
    "focus-mini.js",
    "focus-ui.css",
    "study-media.js",
    "vercel.json"
];
const htmlFiles = ["friction_html.html", "app-rules.html", "policies.html", "system-builder.html", "system-builder-testing.html"];

function check(condition, message) {
    if (!condition) failures.push(message);
}

for (const file of requiredFiles) {
    check(existsSync(resolve(root, file)), `Missing required file: ${file}`);
}

for (const file of htmlFiles) {
    const html = readFileSync(resolve(root, file), "utf8");
    const ids = [...html.matchAll(/\sid=["']([^"']+)["']/g)].map((match) => match[1]);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    check(duplicates.length === 0, `${file} has duplicate IDs: ${[...new Set(duplicates)].join(", ")}`);

    for (const match of html.matchAll(/\s(?:src|href)=["']([^"']+)["']/g)) {
        const rawTarget = match[1];
        if (/^(?:https?:|#|mailto:|tel:|data:)/.test(rawTarget)) continue;
        const target = rawTarget.split(/[?#]/)[0];
        if (!target || extname(target) === "") continue;
        check(existsSync(resolve(root, target)), `${file} links to missing local file: ${target}`);
    }
}

const mainHtml = readFileSync(resolve(root, "friction_html.html"), "utf8");
for (const button of ["tabSystemBuilder", "focusSystemBuilderBtn"]) {
    check(new RegExp(`<button[^>]*id="${button}"[^>]*>System Builder</button>`).test(mainHtml)
        && !new RegExp(`id="${button}"[^>]*disabled`).test(mainHtml), `${button} must open System Builder.`);
}
check(mainHtml.includes("Music category"), "YouTube validation guidance is missing.");

const policies = readFileSync(resolve(root, "policies.html"), "utf8");
check(policies.includes("video or playlist ID to its own endpoint"), "Policies must disclose the YouTube validation request.");
check(policies.includes("Spotify’s official player") && policies.includes("optional Google Form"), "Policies must cover provider and feedback handoffs.");
check(mainHtml.includes("https://docs.google.com/forms/d/e/1FAIpQLSf4PdK-JP6FYF6TwuzfrzJkB_G1odhQgsdREWBqOr_Fbipi5A/viewform"), "The feedback form link is missing.");

const petDrawings = new Set();
const petSelect = mainHtml.match(/<select id="petAppearanceSelect"[\s\S]*?<\/select>/)?.[0] ?? "";
const pets = [...petSelect.matchAll(/<option value="([^"]+)"/g)].map(([, pet]) => pet);
check(pets.length === 25 && new Set(pets).size === pets.length, "Pet Appearance should list 25 different buddies.");
for (const pet of pets) {
    for (const stage of ["baby", "teen", "adult", "evolved", "full"]) {
        const moods = ["evolved", "full"].includes(stage) ? ["steady"] : ["steady", "sad"];
        for (const mood of moods) {
            const drawing = petSketch(pet, stage, mood);
            check(drawing.startsWith("<svg") && !petDrawings.has(drawing), `Missing or duplicate pet drawing: ${pet}, ${stage}, ${mood}`);
            petDrawings.add(drawing);
        }
        if (moods.length === 1) {
            check(petSketch(pet, stage, "sad") === petSketch(pet, stage, "steady"),
                `${stage} ${pet} must have no stressed form.`);
        }
    }
}

const vercel = JSON.parse(readFileSync(resolve(root, "vercel.json"), "utf8"));
const headerRoute = vercel.routes?.find((route) => route.headers);
const headers = headerRoute?.headers || {};
check(headers["X-Content-Type-Options"] === "nosniff", "Vercel must set nosniff.");
check(headers["X-Frame-Options"] === "DENY", "Vercel must deny framing.");
check(headers["Referrer-Policy"] === "strict-origin-when-cross-origin", "Vercel must avoid sending page contents as cross-site referrers.");
check(headers["Content-Security-Policy"]?.includes("object-src 'none'"), "Vercel CSP must block objects.");
check(mainHtml.includes('data-panel="systems"') && mainHtml.includes('id="builderForm"'), "The System Builder form must live in the main tab panel.");
check(!vercel.routes?.some((route) => route.src?.includes("system-builder")), "Production must serve the legacy System Builder link from the filesystem.");
check(headers["Content-Security-Policy"]?.includes("frame-src https://open.spotify.com;"), "Spotify must be the only external frame provider.");
check(vercel.routes?.some((route) => route.src?.includes("access-control") && route.status === 404), "Legacy auth/config routes must stay blocked.");

if (failures.length) {
    console.error(`Static release checks failed (${failures.length}):`);
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
}

console.log(`Static release checks passed (${requiredFiles.length} required files, ${htmlFiles.length} HTML pages).`);
