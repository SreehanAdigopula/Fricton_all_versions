import { petArtwork, petStage, PET_EVOLUTION_GOALS, PET_STRESS_DISTRACTIONS, PET_STRESS_FAILURES } from "./pet-art.js?v=pet-lineup";
import { curatedYouTubePlayback, parseStudyLink } from "./study-media.js";
import { createFocusMini } from "./focus-mini.js";
import { TOOL_LABELS, localDay, validDay, readDailyStreak, streakForToday, completeStreakDay, studyRecap, readSharedStart, replaceBackupRecords } from "./focus-progress.js";
import {
    APP_KEY as STORAGE_KEY, SYSTEM_KEY as SYSTEM_BUILDER_STORAGE_KEY, applyFinishedTodoSystems,
    finishSystemIfReady, getSystemChecklist, getSystemStatus, isCreditId, isTodoId, readCreditReceipts,
    readSystemStatusHistory, readTodoTasks, sanitizeSystemStore
} from "./system-progress.js";

const FRIEND_NOTE_KEY = "friction-friend-note";
const GUIDE_KEY = "friction-guide-seen";

const CONFIG = {
    defaultSessionMinutes: 30,
    minimumSessionMinutes: 10,
    distractionLimit: 3,
    breakLimit: 3,
    failStreakPenaltyThreshold: 2,
    cleanStreakRewardThreshold: 3,
    cleanStreakRewardMinutes: 5,
    cleanStreakRewardSessions: 2,
    adaptiveStepMinutes: 5,
    adaptiveMaxMinutes: 50,
    adaptiveRecentEventLimit: 12,
    petRewardSessionStep: 5,
    petRewardMaxAverageDistractions: 1,
    petSadDistractionThreshold: PET_STRESS_DISTRACTIONS,
    petSadFailureThreshold: PET_STRESS_FAILURES,
    environmentOptions: ["nature", "noise", "handpan", "custom"],
    builtInEnvironmentTracks: {
        nature: [
            { id: "nature-1", label: "River", generator: "river" },
            { id: "nature-2", label: "Forest", generator: "forest" },
            { id: "nature-3", label: "Ocean", generator: "ocean" },
            { id: "nature-4", label: "Waterfall", generator: "waterfall" },
            { id: "nature-5", label: "Forest Rain", generator: "forest-rain" },
            { id: "nature-6", label: "Mountain Wind", generator: "mountain-wind" },
            { id: "nature-7", label: "Dawn Birdsong", generator: "birdsong" }
        ],
        noise: [
            { id: "noise-1", label: "Fan Noise", generator: "fan-noise" },
            { id: "noise-2", label: "Brown Noise", generator: "brown-noise" },
            { id: "noise-3", label: "Rain Noise", generator: "rain-noise" }
        ],
        handpan: [
            { id: "handpan-1", label: "Handpan Dawn", generator: "handpan-dawn" },
            { id: "handpan-2", label: "Handpan Echo", generator: "handpan-echo" }
        ]
    },
    petAppearances: {
        dragon: { emoji: "Dragon", summary: "A fiery mythical study guardian." },
        dog: { emoji: "Dog", summary: "Loyal and steady during long work blocks." },
        cat: { emoji: "Cat", summary: "Calm, curious, and perfectly unimpressed by distractions." },
        chicken: { emoji: "Chicken", summary: "Chaotic, brave, and surprisingly motivating." },
        phoenix: { emoji: "Phoenix", summary: "Built for resets, recovery, and comeback sessions." },
        owl: { emoji: "Owl", summary: "Sharp-eyed and best at late-night focus." },
        fox: { emoji: "Fox", summary: "Quick, clever, and hard to distract for long." },
        wolf: { emoji: "Wolf", summary: "Disciplined, alert, and great at streaks." },
        bunny: { emoji: "Bunny", summary: "Soft energy with surprisingly strong consistency." },
        turtle: { emoji: "Turtle", summary: "Slow, steady, and made for deep work." },
        griffin: { emoji: "Griffin", summary: "Keeps watch while you work through a challenge." },
        panda: { emoji: "Panda", summary: "Takes work one bite at a time." },
        capybara: { emoji: "Capybara", summary: "A calm companion for a busy day." },
        axolotl: { emoji: "Axolotl", summary: "A curious study buddy with feathery gills." },
        penguin: { emoji: "Penguin", summary: "Waddles through one focus block at a time." },
        groot: { emoji: "Groot", summary: "A twig-sized buddy with room to grow." },
        flower: { emoji: "Marigold", summary: "A little potted flower that blooms as you work." },
        loki: {
            emoji: "Loki",
            summary: "From tiny trickster to the keeper of timelines.",
            stageTitles: {
                baby: "Baby Loki",
                teen: "Evil Loki",
                adult: "Good Loki (TVA)",
                evolved: "Time-Slip Master Loki",
                full: "God of Stories Loki"
            }
        },
        lizard: { emoji: "Lizard", summary: "A quick little gecko that likes a warm desk." },
        mouse: { emoji: "Mouse", summary: "Makes big tasks feel like small bites." },
        octopus: { emoji: "Octopus", summary: "Keeps all eight arms busy while you focus." },
        grogu: {
            emoji: "Baby Yoda",
            summary: "A tiny Force-sensitive focus buddy.",
            stageTitles: {
                baby: "Baby Yoda",
                teen: "Curious Grogu",
                adult: "Padawan Grogu",
                evolved: "Force-Sensitive Grogu",
                full: "Full Potential Grogu"
            }
        },
        horse: { emoji: "Horsy", summary: "Finds a steady rhythm for longer work blocks." },
        shark: { emoji: "Sharky", summary: "Keeps swimming through one task at a time." },
        trex: { emoji: "T. Rex", summary: "Makes big tasks feel small." }
    }
};

const defaultState = {
    activeTab: "home",
    settings: {
        theme: "classic",
        paperTint: "#fdfbf7",
        backgroundShape: "doodles",
        motionBackground: false,
        soundMode: "off",
        showHints: true,
        askSystemForTasks: true,
        petAppearance: "dragon"
    },
    focusEnvironment: {
        selected: "nature",
        selectedTrackId: "nature-1",
        isPlaying: false,
        volume: 55,
        customLink: "",
        customMediaType: "playlist"
    },
    parkingLot: [],
    parkingSections: [],
    parkingRefs: [],
    todoTasks: [],
    sessionHistory: [],
    sessionBaseline: null,
    sessionOpenedAt: null,
    sessionShared: null,
    startTool: null,
    startHour: null,
    focusAdvice: "",
    restartBookmarks: [],
    dailyStreak: null,
    lastFocusAt: null,
    dismissedReturnAt: null,
    restoredAt: null,
    cleanSessionCount: 0,
    cleanSessionDays: [],
    systemTask: "",
    sessionSystem: null,
    sessionTodo: null,
    sessionDuration: CONFIG.defaultSessionMinutes,
    failStreak: 0,
    successStreak: 0,
    currentDistractionCount: 0,
    currentBreakCount: 0,
    weeklyCompleted: 0,
    weeklyDistractionTotal: 0,
    weeklyBreakTotal: 0,
    weeklySessionCount: 0,
    totalCompletedSessions: 0,
    totalFailedSessions: 0,
    totalDistractionCount: 0,
    totalBreakCount: 0,
    petStressed: false,
    petGrowthCheckpoint: null,
    petGrowthCredit: 0,
    petStressDistractions: 0,
    petStressFailures: 0,
    adaptiveProfile: {
        recentEvents: [],
        recommendedMinutes: CONFIG.defaultSessionMinutes,
        focusStyle: "Learning Mode",
        lastReason: "Friction is waiting for a few sessions before it adapts.",
        lastTip: "Finish a few sessions so Friction can learn your rhythm."
    },
    petLevel: 1,
    nextPetRewardThreshold: CONFIG.petRewardSessionStep,
    cleanStreakBonusSessionsLeft: 0,
    cleanStreakBonusMinutes: 0,
    resumeEnvironmentAfterBreak: false,
    timeLeft: CONFIG.defaultSessionMinutes * 60,
    sessionState: "idle",
    timerStartedAt: null,
    timerEndsAt: null
};

const sessionBaselineFields = [
    "sessionDuration", "successStreak", "totalDistractionCount", "totalBreakCount"
];

const elements = {
    appTabs: Array.from(document.querySelectorAll("[data-tab]")),
    appPanels: Array.from(document.querySelectorAll("[data-panel]")),
    heroStartBtn: document.getElementById("heroStartBtn"),
    heroPetBtn: document.getElementById("heroPetBtn"),
    homeFocusBtn: document.getElementById("homeFocusBtn"),
    focusHomeBtn: document.getElementById("focusHomeBtn"),
    startBtn: document.getElementById("startBtn"),
    stuckBtn: document.getElementById("stuckBtn"),
    stuckDialog: document.getElementById("stuckDialog"),
    clearSystemTaskBtn: document.getElementById("clearSystemTaskBtn"),
    focusSystemAction: document.getElementById("focusSystemAction"),
    focusSessionType: document.getElementById("focusSessionType"),
    resetWeekBtn: document.getElementById("resetWeekBtn"),
    resetWeekDialog: document.getElementById("resetWeekDialog"),
    resetWeekForm: document.getElementById("resetWeekForm"),
    resetWeekInput: document.getElementById("resetWeekInput"),
    cancelResetWeekBtn: document.getElementById("cancelResetWeekBtn"),
    confirmResetWeekBtn: document.getElementById("confirmResetWeekBtn"),
    completeBtn: document.getElementById("completeBtn"),
    distractedBtn: document.getElementById("distractedBtn"),
    breakBtn: document.getElementById("breakBtn"),
    failBtn: document.getElementById("failBtn"),
    focusSystemBuilderBtn: document.getElementById("focusSystemBuilderBtn"),
    sessionControls: document.getElementById("sessionControls"),
    parkingLotInput: document.getElementById("parkingLotInput"),
    parkThoughtBtn: document.getElementById("parkThoughtBtn"),
    clearParkingLotBtn: document.getElementById("clearParkingLotBtn"),
    parkingLotList: document.getElementById("parkingLotList"),
    sessionInfo: document.getElementById("sessionInfo"),
    sessionStatus: document.getElementById("sessionStatus"),
    timerDisplay: document.getElementById("timerDisplay"),
    timerNote: document.getElementById("timerNote"),
    weeklyHeadline: document.getElementById("weeklyHeadline"),
    weeklyCompleted: document.getElementById("weeklyCompleted"),
    weeklyDistractions: document.getElementById("weeklyDistractions"),
    breakInfo: document.getElementById("breakInfo"),
    distractionInfo: document.getElementById("distractionInfo"),
    focusDistractionCounter: document.getElementById("focusDistractionCounter"),
    focusBreakCounter: document.getElementById("focusBreakCounter"),
    output: document.getElementById("output"),
    storageToast: document.getElementById("storageToast"),
    activeEnvironmentLabel: document.getElementById("activeEnvironmentLabel"),
    currentTrackLabel: document.getElementById("currentTrackLabel"),
    natureTrackList: document.getElementById("natureTrackList"),
    noiseTrackList: document.getElementById("noiseTrackList"),
    handpanTrackList: document.getElementById("handpanTrackList"),
    focusMediaStage: document.getElementById("focusMediaStage"),
    focusMediaFrame: document.getElementById("focusMediaFrame"),
    focusGeneratedCaption: document.getElementById("focusGeneratedCaption"),
    focusMediaTitle: document.getElementById("focusMediaTitle"),
    focusMediaCaption: document.getElementById("focusMediaCaption"),
    focusMediaType: document.getElementById("focusMediaType"),
    openYoutubePlaylistBtn: document.getElementById("openYoutubePlaylistBtn"),
    openSpotifyPlaylistBtn: document.getElementById("openSpotifyPlaylistBtn"),
    environmentPlayBtn: document.getElementById("environmentPlayBtn"),
    environmentPauseBtn: document.getElementById("environmentPauseBtn"),
    environmentVolume: document.getElementById("environmentVolume"),
    environmentVolumeValue: document.getElementById("environmentVolumeValue"),
    showMediaBtn: document.getElementById("showMediaBtn"),
    customMediaInput: document.getElementById("customMediaInput"),
    saveCustomLinkBtn: document.getElementById("saveCustomLinkBtn"),
    openCustomLinkBtn: document.getElementById("openCustomLinkBtn"),
    removeCustomLinkBtn: document.getElementById("removeCustomLinkBtn"),
    savedCustomLink: document.getElementById("savedCustomLink"),
    customMediaTypeLabel: document.getElementById("customMediaTypeLabel"),
    customMediaFeedback: document.getElementById("customMediaFeedback"),
    petAvatar: document.getElementById("petAvatar"),
    petInfo: document.getElementById("petInfo"),
    petLevelDisplay: document.getElementById("petLevelDisplay"),
    petPortrait: document.querySelector(".pet-portrait"),
    petSketch: document.createElement("div"),
    petGoal: document.getElementById("petGoal"),
    petSummary: document.getElementById("petSummary"),
    welcomeMessage: document.getElementById("welcomeMessage"),
    petLevels: document.getElementById("petLevels"),
    heroPurpose: document.getElementById("heroPurpose"),
    homeEnvironmentSummary: document.getElementById("homeEnvironmentSummary"),
    homeEnvironmentDetail: document.getElementById("homeEnvironmentDetail"),
    homePetSummary: document.getElementById("homePetSummary"),
    homePetDetail: document.getElementById("homePetDetail"),
    homeMomentumSummary: document.getElementById("homeMomentumSummary"),
    homeMomentumDetail: document.getElementById("homeMomentumDetail"),
    adaptiveHomeSummary: document.getElementById("adaptiveHomeSummary"),
    adaptiveHomeDetail: document.getElementById("adaptiveHomeDetail"),
    adaptiveFocusSummary: document.getElementById("adaptiveFocusSummary"),
    adaptiveFocusTip: document.getElementById("adaptiveFocusTip"),
    themeSelect: document.getElementById("themeSelect"),
    paperTintInput: document.getElementById("paperTintInput"),
    paperTintValue: document.getElementById("paperTintValue"),
    shapeSelect: document.getElementById("shapeSelect"),
    motionBackgroundToggle: document.getElementById("motionBackgroundToggle"),
    soundModeSelect: document.getElementById("soundModeSelect"),
    hintsToggle: document.getElementById("hintsToggle"),
    petAppearanceSelect: document.getElementById("petAppearanceSelect"),
    sketchFlowCanvas: document.getElementById("sketchFlowCanvas"),
    resetDataDialog: document.getElementById("resetDataDialog"),
    resetDataInput: document.getElementById("resetDataInput"),
    cancelResetDataBtn: document.getElementById("cancelResetDataBtn"),
    confirmResetDataBtn: document.getElementById("confirmResetDataBtn"),
    appShell: document.getElementById("appShell"),
    signOutBtn: document.getElementById("signOutBtn"),
    authUserLabel: document.getElementById("authUserLabel"),
    syncStatusLabel: document.getElementById("syncStatusLabel"),
    currentDateTime: document.getElementById("currentDateTime")
};

let canUseStorage = detectStorageAvailability();
let state = loadState();
let timer = null;
let audioContext = null;
let activeSoundNodes = [];
let environmentSoundNodes = [];
let lastFocusEmbedUrl = "";
let mediaSaveRequestId = 0;
let mediaInputEdited = false;
let resumeLocalAudioAfterBreak = false;
let activeGeneratedTrackId = "";
let sketchFlowContext = null;
let sketchFlowFrame = null;
let sketchFlowLastFrameAt = 0;
let sketchFlowPixelRatio = 1;
let sketchFlowWidth = 0;
let sketchFlowHeight = 0;
let dotFieldDots = [];
let dotFieldMouse = { x: -9999, y: -9999, prevX: -9999, prevY: -9999, speed: 0 };
let dotFieldEngagement = 0;
let dotFieldPalette = {
    dotStart: "rgba(45, 93, 161, 0.24)",
    dotEnd: "rgba(45, 93, 161, 0.08)",
    glowStart: "rgba(45, 93, 161, 0.12)",
    glowEnd: "rgba(45, 93, 161, 0)"
};
let serverTimeOffsetMs = 0;
let clockTimer = null;

const isFocusPage = Boolean(elements.appShell);
let quietBreakActive = false;
let focusFollowup;
let renderedFocusDay;
const review = document.createElement("dialog");
review.className = "session-review";
review.setAttribute("aria-labelledby", "sessionReviewTitle");
review.innerHTML = `
    <form method="dialog">
        <h2 id="sessionReviewTitle">Review this session</h2>
        <p data-review-summary></p>
        <p data-review-effect></p>
        <p data-review-delete>Deleting excludes the session from progress. Previous Sessions keeps its date and session type.</p>
        <div class="session-review-actions">
            <button value="keep" autofocus>Keep Session</button>
            <button value="delete">Delete Session</button>
            <button value="end-early" hidden disabled>End Without Progress</button>
            <button value="save-early" hidden disabled>Add to Previous Sessions</button>
            <button value="cancel">Cancel</button>
        </div>
    </form>`;
document.body.append(review);
const todoPrompt = document.createElement("dialog");
todoPrompt.className = "session-review";
todoPrompt.setAttribute("aria-labelledby", "todoPromptTitle");
todoPrompt.innerHTML = `<form method="dialog">
    <h2 id="todoPromptTitle">Build a system for this task?</h2>
    <p data-todo-prompt-text></p>
    <p>System Builder opens a draft. Activate it when you’re ready, then complete the plan to mark this to-do done.</p>
    <div class="session-review-actions">
        <button value="build">Yes, Build a System</button>
        <button value="skip" autofocus>Keep as To-Do</button>
    </div>
</form>`;
document.body.append(todoPrompt);
let promptedTodoId;
todoPrompt.addEventListener("close", () => {
    if (todoPrompt.returnValue === "build" && promptedTodoId) openTodoSystem(promptedTodoId);
    promptedTodoId = null;
});
const completionPopup = document.createElement("aside");
completionPopup.className = "session-success";
completionPopup.hidden = true;
completionPopup.innerHTML = `
    <strong data-success-title></strong>
    <p data-success-detail></p>
    <div class="session-success-actions">
        <a data-success-review hidden>Review System</a>
        <button type="button" data-success-followup hidden>After Focus</button>
        <button type="button" data-success-dismiss>Dismiss</button>
    </div>`;
const completionAnnouncement = document.createElement("div");
completionAnnouncement.className = "session-success-announcement";
completionAnnouncement.setAttribute("aria-live", "polite");
completionAnnouncement.setAttribute("aria-atomic", "true");
document.body.append(completionPopup, completionAnnouncement);
completionPopup.querySelector("[data-success-dismiss]").addEventListener("click", dismissCompletion);
completionPopup.querySelector("[data-success-followup]").addEventListener("click", openFocusFollowup);
window.addEventListener("pagehide", dismissCompletion);
window.addEventListener("hashchange", dismissCompletion);
let reviewSession;
let selectedParkingSection = "thoughts";
review.addEventListener("close", resolveReviewedSession);
const miniFocus = createFocusMini({
    timer: elements.timerDisplay,
    openFocus: () => {
        if (!isFocusPage) {
            window.location.assign("friction_html.html#focus-session");
            return;
        }
        setActiveTab("focus");
        elements.startBtn.closest(".timer-board").scrollIntoView({ block: "center" });
        elements.timerDisplay.focus({ preventScroll: true });
    },
    actions: { complete: () => reviewOutcome("completed"), distract: markDistracted, break: takeBreak, fail: () => reviewOutcome("failed") }
});

window.addEventListener("storage", event => {
    if (event.storageArea === window.localStorage && (event.key === STORAGE_KEY || event.key === null)) {
        if (event.newValue) {
            const { restoredAt } = loadState();
            if (restoredAt && restoredAt !== state.restoredAt) {
                location.reload();
                return;
            }
        }
        if (event.newValue === null) {
            focusFollowup = null;
            dismissCompletion();
            if (reviewSession?.endedEarlyAt) review.close("cancel");
        }
        refreshSharedSession({ cleared: event.newValue === null });
    }
    if (event.key === SYSTEM_BUILDER_STORAGE_KEY && isFocusPage && selectedParkingSection === "tasks") renderParkingLot();
});
window.addEventListener("pageshow", event => {
    if (event.persisted) {
        refreshSharedSession();
        retrySystemCredit();
    }
});

if (isFocusPage) {
    if (location.hash === "#focus-session" || location.hash.startsWith("#together?")) state.activeTab = "focus";
    else if (isSystemsHash(location.hash)) state.activeTab = "systems";
    initializeApp();
    if (location.hash === "#focus-session") elements.timerDisplay.scrollIntoView({ block: "center" });
    window.addEventListener("hashchange", () => {
        if (isSystemsHash(location.hash)) setActiveTab("systems");
        else if (location.hash === "#focus-session") openFocusSession();
        else if (location.hash.startsWith("#together?")) {
            setActiveTab("focus");
            openSharedStart();
        }
    });
} else {
    resumeRunningSessionIfNeeded();
    render();
}
retrySystemCredit();
if (canUseStorage) withSessionLock(() => saveFinishedTodoSystems(readBuilderSystems()));

function retrySystemCredit() {
    if (!state.sessionHistory.some(entry => entry.systemCredit === "pending")) return;
    withSessionLock(() => {
        if (!canUseStorage) return;
        state.sessionHistory = loadState().sessionHistory;
        syncSystemSessionCredit();
    });
}

function refreshSharedSession({ cleared = false } = {}) {
    if (!canUseStorage) return;
    const previous = state;
    state = loadState();
    if (isFocusPage) {
        if (cleared) {
            cancelPendingMediaSave();
            mediaInputEdited = false;
            elements.customMediaInput.value = "";
            setCustomMediaFeedback("");
        }
        state.activeTab = previous.activeTab;
        const sameSource = !cleared
            && previous.focusEnvironment.selected === state.focusEnvironment.selected
            && previous.focusEnvironment.selectedTrackId === state.focusEnvironment.selectedTrackId;
        const sameSession = previous.sessionOpenedAt === state.sessionOpenedAt;
        if (!sameSource || !sameSession) {
            resumeLocalAudioAfterBreak = false;
        } else if (previous.sessionState === "running" && state.sessionState === "paused") {
            resumeLocalAudioAfterBreak = previous.focusEnvironment.isPlaying;
        }
        const resumedHere = previous.sessionState === "paused" && state.sessionState === "running"
            && resumeLocalAudioAfterBreak;
        state.focusEnvironment.isPlaying = sameSource && state.sessionState !== "paused"
            && (previous.focusEnvironment.isPlaying || resumedHere);
        if (state.sessionState !== "paused") resumeLocalAudioAfterBreak = false;
        syncFocusEnvironment();
    }
    stopTimer();
    resumeRunningSessionIfNeeded();
    render();
}

async function initializeApp() {
    initializeSketchBackground();
    bindEvents();
    bindFocusFollowup();
    bindTogether();
    bindBackup();
    document.getElementById("studyRecap").addEventListener("toggle", event => {
        if (event.target.open) renderStudyRecap();
    });
    elements.petSketch.className = "pet-sketch";
    elements.petPortrait.prepend(elements.petSketch);
    if (!canUseStorage) {
        showStorageWarning();
    }
    resumeRunningSessionIfNeeded();
    render();
    if (state.settings.soundMode !== "off") {
        syncSoundMode();
    }
    syncFocusEnvironment();
    initializeClock();
    initializeLocalStorageMode();
    reconcileDailyStreak(localDay());
    if (location.hash.startsWith("#together?")) openSharedStart();
    bindGuide();
}

function bindGuide() {
    const get = id => document.getElementById(id);
    const dialog = get("guideDialog");
    const title = get("guideTitle");
    const spotlight = get("guideSpotlight");
    const next = get("guideNext");
    const back = get("guideBack");
    const hint = get("guideHint");
    const launcher = get("guideLauncher");
    const button = get("guideButton");
    if (!dialog?.showModal) return;
    const steps = [
        ["home", "dailyStreak", "Welcome to Friction", "Home shows your week and your daily streak. Keep a completed session to light the flame."],
        ["focus", "timerDisplay", "Start a focus session", "Settle into a task, then use Start Session. Log distractions or pause for a break in Session Controls."],
        ["focus", "stuckBtn", "Get unstuck", "Open I’m stuck for six ways to get started. The picker can suggest a tool, and you can pin one line of advice beside the timer."],
        ["focus", "parkingSection", "Park thoughts or make a to-do", "Save a thought for later so you can get back to work. Switch to To-Do Tasks to start a session tied to a task."],
        ["systems", "tabSystemBuilder", "Build a repeatable routine", "System Builder turns a goal into Full, Reduced, and Survival actions. Choose what fits your energy today."],
        ["sessions", "tabSessions", "Review your work", "Previous Sessions shows your saved outcomes. After Focus you can review parked thoughts and leave a restart bookmark for a linked task."],
        ["settings", "exportFriction", "Make Friction yours", "Change your theme, sounds, and buddy in Settings, or download a backup. App Rules covers study media, shared timers, streak freezes, and the rest."]
    ];
    let index = 0;
    let originalTab;
    let originalScroll;
    let target;

    function hideHint() {
        hint.hidden = true;
        try { localStorage.setItem(GUIDE_KEY, "seen"); } catch { /* Available for this page. */ }
    }

    function positionSpotlight() {
        if (!dialog.open || !target) return;
        const rect = target.getBoundingClientRect();
        const left = Math.max(2, rect.left - 7);
        const top = Math.max(2, rect.top - 7);
        const width = Math.max(0, Math.min(innerWidth - 2, rect.right + 7) - left);
        const height = Math.max(0, Math.min(innerHeight - 2, rect.bottom + 7) - top);
        for (const [key, value] of Object.entries({ x: left, y: top, w: width, h: height })) {
            spotlight.style.setProperty(`--guide-${key}`, `${value}px`);
        }
        get("guideCard").dataset.placement = rect.top + rect.height / 2 > innerHeight * 0.46 ? "top" : "bottom";
    }

    function showStep() {
        const [tab, id, heading, copy] = steps[index];
        state.activeTab = tab;
        render();
        target = get(id);
        if (!target?.getClientRects().length) target = elements.timerDisplay;
        title.textContent = heading;
        get("guideCopy").textContent = copy;
        get("guideStep").textContent = `${index + 1} of ${steps.length}`;
        back.disabled = index === 0;
        const last = index === steps.length - 1;
        next.textContent = last ? "Finish tour" : "Next";
        get("guideRules").hidden = !last;
        target.scrollIntoView({ block: "center", behavior: "instant" });
        positionSpotlight();
        title.focus({ preventScroll: true });
    }

    function start() {
        if (document.querySelector("dialog[open]")) return;
        originalTab = state.activeTab;
        originalScroll = window.scrollY;
        index = 0;
        hideHint();
        dialog.showModal();
        showStep();
    }

    launcher.hidden = false;
    button.addEventListener("click", start);
    hint.addEventListener("click", () => {
        hideHint();
        button.focus({ preventScroll: true });
    });
    get("guideSkip").addEventListener("click", () => dialog.close());
    get("guideRules").addEventListener("click", () => dialog.close());
    back.addEventListener("click", () => { index -= 1; showStep(); });
    next.addEventListener("click", () => {
        if (index === steps.length - 1) dialog.close();
        else { index += 1; showStep(); }
    });
    dialog.addEventListener("close", () => {
        state.activeTab = originalTab;
        render();
        window.scrollTo({ top: originalScroll, behavior: "instant" });
        button.focus({ preventScroll: true });
    });
    window.addEventListener("resize", positionSpotlight);
    window.addEventListener("scroll", positionSpotlight, { passive: true });

    try {
        if (localStorage.getItem(GUIDE_KEY)) return;
        const returning = [STORAGE_KEY, SYSTEM_BUILDER_STORAGE_KEY, FRIEND_NOTE_KEY].some(key => localStorage.getItem(key) !== null);
        if (returning || location.hash.startsWith("#together?") || isSystemsHash(location.hash)) hint.hidden = false;
        else requestAnimationFrame(start);
    } catch { /* The tutorial button is still available. */ }
}

function bindEvents() {
    elements.appTabs.forEach((tabButton) => {
        tabButton.addEventListener("click", () => setActiveTab(tabButton.dataset.tab));
    });
    elements.focusSystemBuilderBtn.addEventListener("click", () => {
        setActiveTab("systems");
        const panel = document.getElementById("panel-systems");
        panel.scrollIntoView({ block: "start" });
        panel.focus({ preventScroll: true });
    });
    elements.natureTrackList.addEventListener("change", handleTrackSelection);
    elements.noiseTrackList.addEventListener("change", handleTrackSelection);
    elements.handpanTrackList.addEventListener("change", handleTrackSelection);
    elements.customMediaInput.addEventListener("input", () => {
        mediaInputEdited = true;
        cancelPendingMediaSave();
        setCustomMediaFeedback("");
    });

    elements.heroStartBtn.addEventListener("click", () => {
        setActiveTab("focus");
        startSession();
    });
    elements.heroPetBtn.addEventListener("click", () => setActiveTab("pet"));
    document.getElementById("petFocusBtn").addEventListener("click", () => {
        setActiveTab("focus");
        elements.timerDisplay.scrollIntoView({ block: "center" });
        elements.timerDisplay.focus({ preventScroll: true });
    });
    document.getElementById("petHistoryBtn").addEventListener("click", () => {
        setActiveTab("sessions");
        const title = document.getElementById("historyTitle");
        title.scrollIntoView({ block: "start" });
        title.focus({ preventScroll: true });
    });
    elements.homeFocusBtn.addEventListener("click", () => setActiveTab("focus"));
    elements.focusHomeBtn.addEventListener("click", () => setActiveTab("home"));
    elements.startBtn.addEventListener("click", startSession);
    bindStuckTools();
    elements.clearSystemTaskBtn.addEventListener("click", clearSystemTask);
    elements.completeBtn.addEventListener("click", () => reviewOutcome("completed"));
    elements.distractedBtn.addEventListener("click", markDistracted);
    elements.breakBtn.addEventListener("click", takeBreak);
    elements.failBtn.addEventListener("click", () => reviewOutcome("failed"));
    elements.parkThoughtBtn.addEventListener("click", parkThought);
    elements.parkingLotInput.addEventListener("input", () => {
        if (selectedParkingSection === null && !elements.parkingLotInput.value.trim()) renderParkingLot();
    });
    elements.parkingLotInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            parkThought();
        }
    });
    elements.clearParkingLotBtn.addEventListener("click", clearParkingLot);
    elements.parkingLotList.addEventListener("click", handleParkingLotAction);
    document.getElementById("askSystemForTasks").addEventListener("change", ({ target }) => {
        state.settings.askSystemForTasks = target.checked;
        saveAndRender();
    });
    document.getElementById("sessionHistoryFilter").addEventListener("change", renderSessionHistory);
    document.getElementById("sessionTypeFilter").addEventListener("change", renderSessionHistory);
    document.getElementById("parkingSection").addEventListener("change", ({ target }) => {
        selectedParkingSection = target.value;
        renderParkingLot();
    });
    document.getElementById("newParkingSection").addEventListener("click", () => {
        const form = document.getElementById("parkingSectionForm");
        form.hidden = !form.hidden;
        if (!form.hidden) document.getElementById("parkingSectionName").focus();
    });
    document.getElementById("parkingSectionForm").addEventListener("submit", createParkingSection);
    document.getElementById("parkingSectionName").addEventListener("input", ({ target }) => target.setCustomValidity(""));
    document.getElementById("deleteParkingSection").addEventListener("click", deleteParkingSection);
    elements.resetWeekBtn.addEventListener("click", () => {
        clearWeeklyResetConfirmation();
        elements.resetWeekDialog.showModal();
        elements.resetWeekInput.focus();
    });
    elements.resetWeekInput.addEventListener("input", () => {
        elements.confirmResetWeekBtn.disabled = elements.resetWeekInput.value !== "RESET";
    });
    elements.cancelResetWeekBtn.addEventListener("click", () => elements.resetWeekDialog.close());
    elements.resetWeekDialog.addEventListener("close", clearWeeklyResetConfirmation);
    elements.resetWeekForm.addEventListener("submit", resetWeek);
    elements.themeSelect.addEventListener("change", (event) => updateTheme(event.target.value));
    elements.paperTintInput.addEventListener("input", (event) => updatePaperTint(event.target.value));
    elements.shapeSelect.addEventListener("change", (event) => updateBackgroundShape(event.target.value));
    elements.motionBackgroundToggle.addEventListener("change", (event) => updateMotionBackgroundPreference(event.target.checked));
    elements.soundModeSelect?.addEventListener("change", (event) => updateSoundMode(event.target.value));
    elements.hintsToggle.addEventListener("change", (event) => updateHintsPreference(event.target.checked));
    elements.petAppearanceSelect.addEventListener("change", (event) => updatePetAppearance(event.target.value));
    elements.environmentPlayBtn.addEventListener("click", playEnvironment);
    elements.environmentPauseBtn.addEventListener("click", pauseEnvironment);
    elements.environmentVolume.addEventListener("input", (event) => updateEnvironmentVolume(event.target.value));
    elements.showMediaBtn.addEventListener("click", () => { syncFocusEnvironment(true); render(); });
    elements.saveCustomLinkBtn.addEventListener("click", saveCustomMediaLink);
    elements.openCustomLinkBtn.addEventListener("click", openCustomMediaLink);
    elements.openYoutubePlaylistBtn.addEventListener("click", openCustomMediaLink);
    elements.openSpotifyPlaylistBtn.addEventListener("click", openCustomMediaLink);
    document.querySelectorAll(".youtube-pick-list a").forEach(link => {
        link.addEventListener("click", stopStudyAudioForYouTube);
    });
    elements.removeCustomLinkBtn.addEventListener("click", removeCustomMediaLink);
    elements.signOutBtn.addEventListener("click", signOutUser);
    elements.resetDataInput.addEventListener("input", updateResetDataConfirmation);
    elements.cancelResetDataBtn.addEventListener("click", closeResetDataDialog);
    elements.confirmResetDataBtn.addEventListener("click", confirmLocalDataReset);
    elements.resetDataDialog.addEventListener("close", clearResetDataConfirmation);
}

function bindStuckTools() {
    const dialog = elements.stuckDialog;
    const title = document.getElementById("stuckTitle");
    const allTools = document.getElementById("stuckBackBtn");
    const exit = document.getElementById("stuckExitBtn");
    const steps = dialog.querySelectorAll("[data-stuck-step]");
    const quiet = dialog.querySelector('[data-stuck-step="quiet"]');
    const fiveSetup = document.getElementById("stuckFiveSetup");
    const fiveCountdown = document.getElementById("stuckFiveCountdown");
    const plan = document.getElementById("stuckIfThen");
    const planResult = document.getElementById("stuckPlanResult");
    const distraction = document.getElementById("stuckDistraction");
    const obstacle = document.getElementById("stuckObstacle");
    const suggestion = document.getElementById("stuckSuggestedTool");
    const pinAdvice = document.getElementById("stuckPinAdvice");
    const useTool = document.getElementById("stuckUseTool");
    const pinText = document.getElementById("stuckPinText");
    let currentStep;
    let usedTool;
    let pinSource;
    let exerciseTimer = null;

    bindFriendNote();

    function showStep(step, label) {
        currentStep = step;
        steps.forEach((panel) => { panel.hidden = panel.dataset.stuckStep !== step; });
        title.textContent = label;
        useTool.hidden = step !== "messy" && step !== "friend";
        pinAdvice.hidden = step !== "friend" && (step !== "plan" || !planResult.textContent);
        allTools.hidden = step === "choices";
        exit.textContent = "Back to Focus";
        if (!dialog.open) {
            dialog.returnValue = "";
            dialog.showModal();
        }
        dialog.scrollTop = 0;
        title.focus({ preventScroll: true });
    }

    function updateExerciseClock() {
        if (!exerciseTimer) return;
        const { endsAt, clock, hint, status, finishMessage, interval } = exerciseTimer;
        const secondsLeft = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
        const minutes = Math.floor(secondsLeft / 60);
        clock.textContent = `${minutes}:${String(secondsLeft % 60).padStart(2, "0")}`;
        if (secondsLeft === 0) {
            window.clearInterval(interval);
            exerciseTimer = null;
            hint.hidden = true;
            status.textContent = finishMessage;
            exit.textContent = "Back to Focus";
            usedTool = currentStep;
        }
    }

    function startExerciseTimer(panel, minutes, finishMessage) {
        const hint = panel.querySelector("[data-stuck-timer-hint]");
        const status = panel.querySelector("[data-stuck-timer-status]");
        hint.hidden = false;
        status.textContent = "";
        allTools.hidden = true;
        exit.textContent = "End early";
        exerciseTimer = {
            endsAt: Date.now() + minutes * 60_000,
            clock: panel.querySelector("[data-stuck-clock]"),
            hint,
            status,
            finishMessage,
            interval: window.setInterval(updateExerciseClock, 250)
        };
        updateExerciseClock();
    }

    elements.stuckBtn.addEventListener("click", () => showStep("choices", "I’m stuck"));
    allTools.addEventListener("click", () => showStep("choices", "I’m stuck"));
    document.getElementById("stuckSuggest").addEventListener("click", () => showStep("suggest", "Help me pick a tool"));
    const updateSuggestion = () => { suggestion.textContent = `Open ${TOOL_LABELS[obstacle.value]}`; };
    obstacle.addEventListener("change", updateSuggestion);
    updateSuggestion();
    suggestion.addEventListener("click", () => dialog.querySelector(`[data-stuck-choice="${obstacle.value}"]`)?.click());
    const returnForFive = () => {
        if (state.activeTab !== "focus") setActiveTab("focus");
        showStep("five", TOOL_LABELS.five);
    };
    const dismissReturn = () => updateFocusDraft(() => { state.dismissedReturnAt = lastFocusActivity(); });
    for (const id of ["returnFive", "homeReturnFive"]) document.getElementById(id).addEventListener("click", returnForFive);
    for (const id of ["dismissReturn", "dismissHomeReturn"]) document.getElementById(id).addEventListener("click", dismissReturn);
    for (const id of ["returnTask", "homeReturnTask"]) {
        document.getElementById(id).addEventListener("click", event => startTodoFocus(event.currentTarget.dataset.taskId));
    }
    document.getElementById("clearFocusAdvice").addEventListener("click", () => updateFocusDraft(() => { state.focusAdvice = ""; }));
    useTool.addEventListener("click", () => {
        usedTool = currentStep;
        dialog.close("use");
    });
    pinAdvice.addEventListener("click", () => {
        pinSource = currentStep;
        const note = document.getElementById("stuckFriendNote");
        const selection = note.value.slice(note.selectionStart, note.selectionEnd);
        const text = pinSource === "friend" ? selection || note.value.trim().split(/\r?\n/, 1)[0] : planResult.textContent;
        pinText.value = text.replace(/\s+/g, " ").trim().slice(0, 240);
        showStep("advice", "Pin a line in Focus");
    });
    document.getElementById("stuckPinForm").addEventListener("submit", (event) => {
        event.preventDefault();
        const advice = pinText.value.trim();
        const tool = pinSource;
        dialog.close("pin");
        updateFocusDraft(() => {
            if (state.sessionState !== "idle") return false;
            state.focusAdvice = advice;
            state.startTool = tool;
        });
    });
    dialog.querySelectorAll("[data-stuck-choice]").forEach((choice) => {
        choice.addEventListener("click", () => {
            const step = choice.dataset.stuckChoice;
            showStep(step, choice.querySelector("strong").textContent);
            if (step === "quiet") {
                quietBreakActive = true;
                syncSoundMode();
                syncFocusEnvironment();
                startExerciseTimer(quiet, 10, "Ten minutes are up. When you’re ready, try one small step.");
            }
        });
    });

    document.getElementById("stuckStartFive").addEventListener("click", () => {
        fiveSetup.hidden = true;
        fiveCountdown.hidden = false;
        startExerciseTimer(fiveCountdown, 5, "Five minutes are up. You can stop here or go back to Focus and start a session.");
        title.focus();
    });
    plan.addEventListener("input", () => {
        planResult.textContent = "";
        pinAdvice.hidden = true;
    });
    plan.addEventListener("submit", (event) => {
        event.preventDefault();
        const fields = new FormData(plan);
        const cue = fields.get("cue").trim();
        const response = fields.get("response").trim();
        planResult.textContent = `If ${cue}, then I’ll ${response.replace(/[.!?]+$/, "")}.`;
        usedTool = "plan";
        pinAdvice.hidden = false;
    });
    distraction.addEventListener("submit", (event) => {
        event.preventDefault();
        usedTool = "distraction";
        dialog.close("use");
    });
    dialog.addEventListener("close", () => {
        const tool = usedTool;
        usedTool = null;
        if (tool && ["use", "focus"].includes(dialog.returnValue)) updateFocusDraft(() => {
            if (state.sessionState !== "idle") return false;
            state.startTool = tool;
        });
        if (exerciseTimer) window.clearInterval(exerciseTimer.interval);
        exerciseTimer = null;
        fiveSetup.hidden = false;
        fiveCountdown.hidden = true;
        plan.reset();
        pinText.value = "";
        planResult.textContent = "";
        distraction.reset();
        if (quietBreakActive) {
            quietBreakActive = false;
            syncSoundMode();
            syncFocusEnvironment();
        }
        if (state.activeTab === "focus") {
            (elements.stuckBtn.hidden ? elements.timerDisplay : elements.stuckBtn).focus({ preventScroll: true });
        }
    });
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && dialog.open) updateExerciseClock();
    });
}

function updateFocusDraft(change) {
    return withSessionLock(() => {
        if (canUseStorage) refreshSharedSession();
        if (change() !== false) saveAndRender();
    });
}

function bindFriendNote() {
    const note = document.getElementById("stuckFriendNote");
    const status = document.getElementById("stuckFriendStatus");
    const clear = document.getElementById("stuckClearNote");
    const savedMessage = "Your latest note is saved in this browser.";
    const temporaryMessage = "Browser saving is unavailable. Your note stays in this tab until you refresh or close it.";

    function readNote() {
        try {
            note.value = window.localStorage.getItem(FRIEND_NOTE_KEY) ?? "";
            status.textContent = savedMessage;
        } catch {
            status.textContent = temporaryMessage;
        }
        clear.disabled = note.value === "";
    }

    function saveNote() {
        try {
            if (note.value) window.localStorage.setItem(FRIEND_NOTE_KEY, note.value);
            else window.localStorage.removeItem(FRIEND_NOTE_KEY);
            status.textContent = note.value ? savedMessage : "Note cleared from this browser.";
        } catch {
            status.textContent = note.value ? temporaryMessage : "Cleared in this tab. Friction couldn’t clear a saved copy from this browser.";
        }
        clear.disabled = note.value === "";
    }

    readNote();
    note.addEventListener("input", saveNote);
    clear.addEventListener("click", () => {
        note.value = "";
        saveNote();
        note.focus();
    });
    window.addEventListener("storage", (event) => {
        if ((event.key === FRIEND_NOTE_KEY || event.key === null) && event.storageArea === window.localStorage) readNote();
    });
}

function setActiveTab(tabName) {
    if (tabName !== state.activeTab) dismissCompletion();
    state.activeTab = normalizeTab(tabName);
    if (state.activeTab === "systems" && !isSystemsHash(location.hash)) {
        history.replaceState(null, "", "#systems");
    } else if ((state.activeTab !== "systems" && isSystemsHash(location.hash))
        || (state.activeTab !== "focus" && location.hash === "#focus-session")) {
        history.replaceState(null, "", location.pathname + location.search);
    }
    saveAndRender();
}

function isSystemsHash(hash) {
    return /^#(?:systems|motivation|review-\d{1,20}|task-[a-f\d-]{36}|task-legacy-\d{1,2})$/.test(hash);
}

export function openFocusSession() {
    setActiveTab("focus");
    elements.timerDisplay.scrollIntoView({ block: "center" });
    elements.timerDisplay.focus({ preventScroll: true });
}

function loadState() {
    if (!canUseStorage) {
        return structuredClone(defaultState);
    }

    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (!saved) {
            return structuredClone(defaultState);
        }

        const parsed = JSON.parse(saved);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed)
            ? sanitizeState(parsed) : structuredClone(defaultState);
    } catch (error) {
        console.warn("Unable to load saved Friction state.", error);
        return structuredClone(defaultState);
    }
}

function sanitizeState(savedState) {
    const snapshot = { ...savedState };
    delete snapshot.motivation;
    delete snapshot.taskParking;
    delete snapshot.completedParkingTasks;
    const timerStartedAt = validTimestamp(savedState.timerStartedAt);
    const timerEndsAt = validTimestamp(savedState.timerEndsAt);
    return {
        ...defaultState,
        ...snapshot,
        activeTab: normalizeTab(savedState.activeTab),
        settings: sanitizeSettings(savedState.settings ?? undefined),
        focusEnvironment: sanitizeFocusEnvironment(savedState.focusEnvironment ?? undefined),
        parkingLot: sanitizeParkingLot(savedState.parkingLot),
        todoTasks: readTodoTasks(savedState),
        parkingSections: sanitizeParkingSections(savedState.parkingSections),
        sessionHistory: sanitizeSessionHistory(savedState.sessionHistory),
        sessionBaseline: sanitizeSessionBaseline(savedState.sessionBaseline),
        sessionOpenedAt: validTimestamp(savedState.sessionOpenedAt),
        sessionShared: validTimestamp(savedState.sessionShared?.start) && Number.isInteger(savedState.sessionShared.minutes)
            && savedState.sessionShared.minutes >= 5 && savedState.sessionShared.minutes <= 50
            ? { start: savedState.sessionShared.start, minutes: savedState.sessionShared.minutes } : null,
        lastFocusAt: validTimestamp(savedState.lastFocusAt),
        dismissedReturnAt: validTimestamp(savedState.dismissedReturnAt),
        restoredAt: isTodoId(savedState.restoredAt) ? savedState.restoredAt : null,
        startTool: Object.hasOwn(TOOL_LABELS, savedState.startTool) ? savedState.startTool : null,
        startHour: Number.isInteger(savedState.startHour) && savedState.startHour >= 0 && savedState.startHour < 24 ? savedState.startHour : null,
        focusAdvice: shortText(savedState.focusAdvice),
        dailyStreak: readDailyStreak(savedState.dailyStreak),
        restartBookmarks: readRestartBookmarks(savedState.restartBookmarks),
        parkingRefs: readParkingRefs(savedState.parkingRefs),
        cleanSessionCount: toPositiveNumber(savedState.cleanSessionCount, 0),
        cleanSessionDays: sanitizeCleanDays(savedState.cleanSessionDays),
        petGrowthCredit: toPositiveNumber(savedState.petGrowthCredit, 0),
        petGrowthCheckpoint: sanitizePetGrowthCheckpoint(savedState.petGrowthCheckpoint),
        systemTask: typeof savedState.systemTask === "string" ? savedState.systemTask.slice(0, 240) : "",
        sessionSystem: savedState.sessionState === "idle" ? null : sanitizeSessionSystem(savedState.sessionSystem),
        sessionTodo: savedState.sessionState === "idle" ? null : sanitizeSessionTodo(savedState.sessionTodo),
        sessionDuration: clampSessionMinutes(toPositiveNumber(savedState.sessionDuration, CONFIG.defaultSessionMinutes)),
        failStreak: toPositiveNumber(savedState.failStreak, 0),
        successStreak: toPositiveNumber(savedState.successStreak, 0),
        currentDistractionCount: toPositiveNumber(savedState.currentDistractionCount, 0),
        currentBreakCount: toPositiveNumber(savedState.currentBreakCount, 0),
        weeklyCompleted: toPositiveNumber(savedState.weeklyCompleted, 0),
        weeklyDistractionTotal: toPositiveNumber(savedState.weeklyDistractionTotal, 0),
        weeklyBreakTotal: Object.hasOwn(savedState, "weeklyBreakTotal")
            ? toPositiveNumber(savedState.weeklyBreakTotal, 0)
            : Math.max(
                0,
                toPositiveNumber(savedState.totalBreakCount, 0) - toPositiveNumber(savedState.currentBreakCount, 0)
            ),
        weeklySessionCount: toPositiveNumber(savedState.weeklySessionCount, 0),
        totalCompletedSessions: toPositiveNumber(savedState.totalCompletedSessions, savedState.weeklyCompleted || 0),
        totalFailedSessions: toPositiveNumber(savedState.totalFailedSessions, 0),
        totalDistractionCount: toPositiveNumber(savedState.totalDistractionCount, savedState.weeklyDistractionTotal || 0),
        totalBreakCount: toPositiveNumber(savedState.totalBreakCount, 0),
        ...sanitizePetProgress(savedState),
        adaptiveProfile: sanitizeAdaptiveProfile(savedState.adaptiveProfile ?? undefined),
        nextPetRewardThreshold: Math.max(CONFIG.petRewardSessionStep, toPositiveNumber(savedState.nextPetRewardThreshold, CONFIG.petRewardSessionStep)),
        cleanStreakBonusSessionsLeft: toPositiveNumber(savedState.cleanStreakBonusSessionsLeft, 0),
        cleanStreakBonusMinutes: savedState.cleanStreakBonusSessionsLeft > 0
            ? Math.min(CONFIG.cleanStreakRewardMinutes, toPositiveNumber(savedState.cleanStreakBonusMinutes, CONFIG.cleanStreakRewardMinutes))
            : 0,
        resumeEnvironmentAfterBreak: normalizeSessionState(savedState.sessionState) === "paused"
            && savedState.resumeEnvironmentAfterBreak === true,
        timeLeft: Math.min(CONFIG.adaptiveMaxMinutes * 60,
            Math.floor(toPositiveNumber(savedState.timeLeft, CONFIG.defaultSessionMinutes * 60))),
        sessionState: savedState.sessionState === "running" && !validTimestamp(savedState.timerEndsAt)
            ? "awaiting-result" : normalizeSessionState(savedState.sessionState),
        timerStartedAt,
        timerEndsAt: timerStartedAt && timerEndsAt
            ? Math.min(timerEndsAt, timerStartedAt + CONFIG.adaptiveMaxMinutes * 60_000) : timerEndsAt
    };
}

function sanitizeCleanDays(days) {
    return Array.isArray(days)
        ? [...new Set(days.filter(day => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)))].slice(0, 10) : [];
}

function sanitizePetGrowthCheckpoint(checkpoint) {
    if (!Number.isInteger(checkpoint?.level) || checkpoint.level < 1 || checkpoint.level > 5) return null;
    return {
        level: checkpoint.level,
        cleanCount: toPositiveNumber(checkpoint.cleanCount, 0),
        cleanDays: sanitizeCleanDays(checkpoint.cleanDays),
        completions: toPositiveNumber(checkpoint.completions, 0),
        target: Math.max(CONFIG.petRewardSessionStep, toPositiveNumber(checkpoint.target, CONFIG.petRewardSessionStep))
    };
}

function sanitizePetProgress(saved) {
    const legacy = typeof saved.petStressed !== "boolean";
    let level = Math.max(1, Math.min(5, Math.floor(toPositiveNumber(saved.petLevel, 1))));
    let distractions = toPositiveNumber(saved.petStressDistractions, 0);
    let failures = toPositiveNumber(saved.petStressFailures, 0);

    if (legacy && level >= 3) {
        // Older versions used the milestones to determine the displayed form.
        level = 3 + PET_EVOLUTION_GOALS.filter(goal =>
            saved.cleanSessionCount >= goal.sessions
            && sanitizeCleanDays(saved.cleanSessionDays).length >= goal.days
        ).length;
    }
    if (legacy && normalizeSessionState(saved.sessionState) !== "idle") {
        distractions = toPositiveNumber(saved.sessionBaseline?.petStressDistractions,
            Math.max(0, distractions - toPositiveNumber(saved.currentDistractionCount, 0)));
    }
    const atLimit = distractions >= CONFIG.petSadDistractionThreshold || failures >= CONFIG.petSadFailureThreshold;
    return {
        petLevel: level,
        petStressed: level <= 3 && (legacy ? atLimit : saved.petStressed),
        petStressDistractions: legacy && atLimit ? 0 : distractions,
        petStressFailures: legacy && atLimit ? 0 : failures
    };
}

function normalizeTab(value) {
    return ["home", "focus", "systems", "pet", "sessions", "settings"].includes(value) ? value : "home";
}

function sanitizeParkingLot(savedParkingLot, limit = 5) {
    if (!Array.isArray(savedParkingLot)) {
        return [];
    }

    return savedParkingLot
        .filter((thought) => typeof thought === "string")
        .map((thought) => thought.trim().slice(0, 160))
        .filter(Boolean)
        .slice(0, limit);
}

function sanitizeSettings(savedSettings = {}) {
    return {
        theme: ["classic", "blueprint", "sunset", "forest", "midnight", "citrus", "white", "black"].includes(savedSettings.theme)
            ? savedSettings.theme
            : "classic",
        paperTint: normalizeColorValue(savedSettings.paperTint),
        backgroundShape: ["doodles", "orbit", "confetti", "calm", "minimal"].includes(savedSettings.backgroundShape)
            ? savedSettings.backgroundShape
            : "doodles",
        motionBackground: savedSettings.motionBackground === true,
        soundMode: "off",
        showHints: savedSettings.showHints !== false,
        askSystemForTasks: savedSettings.askSystemForTasks !== false,
        petAppearance: Object.hasOwn(CONFIG.petAppearances, savedSettings.petAppearance)
            ? savedSettings.petAppearance
            : savedSettings.petAppearance === "unicorn" || savedSettings.petAppearance === "cow" ? "horse" : "dragon"
    };
}

function sanitizeFocusEnvironment(savedEnvironment = {}) {
    const selected = normalizeEnvironmentKey(savedEnvironment.selected);
    const defaultTrackId = getDefaultTrackIdForEnvironment(selected);
    const candidateTrackId = typeof savedEnvironment.selectedTrackId === "string"
        ? savedEnvironment.selectedTrackId
        : defaultTrackId;
    const validTrackId = selected === "custom" || isTrackIdValidForEnvironment(selected, candidateTrackId)
        ? candidateTrackId
        : defaultTrackId;
    const safeCustomLink = sanitizeCustomMediaLink(savedEnvironment.customLink);
    return {
        selected,
        selectedTrackId: validTrackId,
        isPlaying: false,
        volume: Math.min(100, Math.max(0, toPositiveNumber(savedEnvironment.volume, 55))),
        customLink: safeCustomLink,
        customMediaType: parseStudyLink(safeCustomLink)?.provider === "spotify" ? "spotify" : parseStudyLink(safeCustomLink)?.type || "playlist"
    };
}

function sanitizeAdaptiveProfile(savedProfile = {}) {
    const recentEvents = Array.isArray(savedProfile.recentEvents)
        ? savedProfile.recentEvents
            .filter((event) => event && typeof event.type === "string")
            .slice(-CONFIG.adaptiveRecentEventLimit)
        : [];

    return {
        recentEvents,
        recommendedMinutes: clampSessionMinutes(toPositiveNumber(savedProfile.recommendedMinutes, CONFIG.defaultSessionMinutes)),
        focusStyle: typeof savedProfile.focusStyle === "string" ? savedProfile.focusStyle.slice(0, 80) : "Learning Mode",
        lastReason: typeof savedProfile.lastReason === "string"
            ? savedProfile.lastReason.slice(0, 240)
            : "Friction is waiting for a few sessions before it adapts.",
        lastTip: typeof savedProfile.lastTip === "string"
            ? savedProfile.lastTip.slice(0, 240)
            : "Finish a few sessions so Friction can learn your rhythm."
    };
}

function normalizeEnvironmentKey(value) {
    if (["rain", "forest", "ocean", "nature"].includes(value)) {
        return "nature";
    }

    if (value === "noise" || value === "handpan" || value === "custom") {
        return value;
    }

    return "nature";
}

function isTrackIdValidForEnvironment(environmentKey, trackId) {
    return (CONFIG.builtInEnvironmentTracks[environmentKey] || []).some((track) => track.id === trackId);
}

function validTimestamp(value) {
    return Number.isFinite(value) && value > 0 && value <= 8.64e15 ? value : null;
}

function normalizeSessionState(value) {
    return ["idle", "running", "paused", "awaiting-result"].includes(value) ? value : "idle";
}

function toPositiveNumber(value, fallback) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function clampSessionMinutes(value) {
    return Math.min(
        CONFIG.adaptiveMaxMinutes,
        Math.max(CONFIG.minimumSessionMinutes, Math.round(value))
    );
}

function persistState() {
    if (!canUseStorage) {
        return false;
    }

    try {
        state.dailyStreak = streakForToday(state.dailyStreak, localDay());
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        return true;
    } catch (error) {
        canUseStorage = false;
        showStorageWarning();
        console.warn("Unable to save Friction state.", error);
        return false;
    }
}

function withSessionLock(change) {
    return navigator.locks
        ? navigator.locks.request(SYSTEM_BUILDER_STORAGE_KEY, change) : Promise.resolve(change());
}

function startSession() {
    return withSessionLock(() => {
        if (canUseStorage) refreshSharedSession();
        beginSession();
    });
}

export function startSystemSession(getSelection) {
    return withSessionLock(() => {
        if (!canUseStorage) return "storage";
        if (isFocusPage) refreshSharedSession();
        else state = loadState();
        if (state.sessionState !== "idle") return "busy";
        const selection = sanitizeSessionSystem(getSelection());
        if (!selection) return "unavailable";
        return beginSession(selection) ? "started" : "storage";
    });
}

function beginSession(system = null, task = null, shared = null) {
    if (state.sessionState !== "idle") {
        updateOutput("Finish the current session before starting another.");
        render();
        return false;
    }

    const started = Date.now();
    const deadline = shared ? shared.start + shared.minutes * 60_000 : started + state.sessionDuration * 60_000;
    if (shared && (started < shared.start || started >= deadline)) return false;
    dismissCompletion();
    focusFollowup = null;
    state.activeTab = "focus";
    state.sessionSystem = system;
    state.sessionTodo = task;
    state.systemTask = "";
    state.currentDistractionCount = 0;
    state.currentBreakCount = 0;
    state.sessionShared = shared ? { start: shared.start, minutes: shared.minutes } : null;
    state.timeLeft = Math.ceil((deadline - started) / 1000);
    state.sessionState = "running";
    state.resumeEnvironmentAfterBreak = false;
    state.timerStartedAt = started;
    state.sessionOpenedAt = state.timerStartedAt;
    state.startHour = new Date(state.timerStartedAt).getHours();
    state.lastFocusAt = state.timerStartedAt;
    state.sessionBaseline = captureSessionBaseline(state);
    state.timerEndsAt = deadline;

    if (!persistState() && system) {
        resetActiveSession();
        render();
        return false;
    }
    startTimer();
    if ("Notification" in window && Notification.permission === "default") requestTimerNotificationPermission();
    updateOutput(`Session started. ${state.adaptiveProfile.lastTip}`);
    render();
    return true;
}

function startTimer() {
    stopTimer();

    timer = window.setInterval(() => {
        if (state.sessionState !== "running" || !state.timerEndsAt) {
            stopTimer();
            return;
        }

        state.timeLeft = Math.max(0, Math.ceil((state.timerEndsAt - Date.now()) / 1000));

        if (state.timeLeft === 0) {
            // Other open pages can resolve or reset the same session.
            const stored = canUseStorage ? loadState() : state;
            if (stored.sessionState !== "running" || stored.timerEndsAt !== state.timerEndsAt) {
                refreshSharedSession();
                return;
            }
            stopTimer();
            state.sessionState = "awaiting-result";
            updateOutput("Time is up. Mark how the session went.");
            saveAndRender();
            sendTimerNotification();
            return;
        }

        renderTimer();
    }, 1000);
}

function stopTimer() {
    if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
    }
}

function resumeRunningSessionIfNeeded() {
    if (state.sessionState !== "running" || !state.timerEndsAt) {
        return;
    }

    state.timeLeft = Math.max(0, Math.ceil((state.timerEndsAt - Date.now()) / 1000));

    if (state.timeLeft === 0) {
        state.sessionState = "awaiting-result";
        state.timerStartedAt = null;
        state.timerEndsAt = null;
        updateOutput("Your earlier session ended while the page was closed. Mark the result now.");
        persistState();
        return;
    }

    startTimer();
}

function captureSessionBaseline(source) {
    return Object.fromEntries([
        ...sessionBaselineFields.map(key => [key, source[key]]),
        ["adaptiveProfile", structuredClone(source.adaptiveProfile)]
    ]);
}

function sanitizeSessionBaseline(source) {
    if (!source || typeof source !== "object" || !sessionBaselineFields.every(key => Number.isFinite(source[key]) && source[key] >= 0)) return null;
    return {
        ...captureSessionBaseline(source),
        sessionDuration: clampSessionMinutes(source.sessionDuration),
        adaptiveProfile: sanitizeAdaptiveProfile(source.adaptiveProfile || {})
    };
}

function sessionType(system, task) {
    return system ? "system" : task ? "todo" : "focus";
}

function sessionTypeLabel(type) {
    return { system: "System session", todo: "To-Do session", focus: "Focus session" }[type];
}

function sanitizeSessionHistory(history) {
    if (!Array.isArray(history)) return [];
    return history.flatMap(entry => {
        if (!entry || !validTimestamp(entry.endedAt) || !["completed", "failed", "deleted", "ended-early"].includes(entry.result)) return [];
        if (entry.result === "ended-early") return [{ endedAt: entry.endedAt, result: entry.result, type: "focus" }];
        const row = { endedAt: entry.endedAt, result: entry.result, type: ["system", "todo"].includes(entry.type) ? entry.type : "focus" };
        if (entry.result !== "deleted") {
            // History may include sessions run before the cap dropped from 60 to 50 minutes.
            row.minutes = Math.min(60, Math.max(5, Math.round(toPositiveNumber(entry.minutes, CONFIG.defaultSessionMinutes))));
            row.distractions = toPositiveNumber(entry.distractions, 0);
            row.breaks = toPositiveNumber(entry.breaks, 0);
            if (validDay(entry.endedDay)) row.endedDay = entry.endedDay;
            if (Number.isInteger(entry.startHour) && entry.startHour >= 0 && entry.startHour < 24) row.startHour = entry.startHour;
            if (entry.startTool === "direct" || Object.hasOwn(TOOL_LABELS, entry.startTool)) row.startTool = entry.startTool;
            const system = sanitizeSessionSystem(entry.system);
            if (row.type === "todo") {
                const task = sanitizeSessionTodo(entry.task);
                if (task) row.task = task;
                if (entry.result === "completed" && ["credited", "unavailable"].includes(entry.taskCredit)) row.taskCredit = entry.taskCredit;
            }
            if (row.type === "system" && system) {
                row.system = system;
                if (entry.result === "completed" && ["pending", "credited", "unavailable"].includes(entry.systemCredit)) {
                    row.systemCredit = entry.systemCredit;
                    if (entry.systemCredit === "pending") {
                        row.creditId = isCreditId(entry.creditId) ? entry.creditId : `legacy-${entry.endedAt}`;
                    }
                    if (entry.systemCredit === "credited" && entry.systemFinished === true) row.systemFinished = true;
                }
            }
        }
        return [row];
    });
}

function sanitizeSessionTodo(value) {
    if (!isTodoId(value?.id) || typeof value.text !== "string" || !value.text.trim()) return null;
    return { id: value.id, text: value.text.trim().slice(0, 160) };
}

function sanitizeSessionSystem(value) {
    if (!value || typeof value.id !== "string" || !/^\d{1,20}$/.test(value.id)
        || typeof value.name !== "string" || !value.name.trim()
        || typeof value.action !== "string" || !value.action.trim()) return null;
    return {
        id: value.id, name: value.name.slice(0, 500), action: value.action.slice(0, 500), core: value.core === true,
        ...(value.cycle === 0 || validTimestamp(value.cycle) ? { cycle: value.cycle } : {})
    };
}

function reviewOutcome(outcome) {
    if (!canResolveSession() || review.open) return;
    const early = outcome === "completed" && !state.sessionSystem && !state.sessionTodo
        && ((state.sessionState === "running" && state.timerEndsAt > Date.now())
            || (state.sessionState === "paused" && state.timeLeft > 0));
    reviewSession = {
        outcome,
        early,
        openedAt: state.sessionOpenedAt || state.timerStartedAt,
        distractions: state.currentDistractionCount,
        breaks: state.currentBreakCount
    };
    const { distractions, breaks } = reviewSession;
    review.querySelector("#sessionReviewTitle").textContent = early ? "End this session early?" : "Review this session";
    review.querySelector("[data-review-summary]").textContent = early
        ? "Regular Focus sessions need the full timer to earn progress."
        : `${outcome === "completed" ? "Completed" : "Failed"} · ${distractions} distraction${distractions === 1 ? "" : "s"} · ${breaks} break${breaks === 1 ? "" : "s"}`;
    review.querySelector("[data-review-effect]").textContent = early
        ? "Ending now resets the timer and restores your earlier stats. You can choose whether to save a history entry next."
        : state.sessionTodo && outcome === "completed"
        ? "Keeping this completed session also marks its To-Do task done."
        : state.sessionSystem?.core && outcome === "completed"
            ? "Keeping this completed session also checks off its core action in System Builder."
        : "Keep this session to include it in your Focus stats and pet progress.";
    review.querySelector("[data-review-delete]").hidden = early;
    showReviewActions(early ? ["end-early"] : ["keep", "delete"], early ? "Continue Focusing" : "Cancel");
}

function showReviewActions(choices, cancelLabel) {
    for (const button of review.querySelectorAll("button:not([value=cancel])")) {
        button.hidden = button.disabled = !choices.includes(button.value);
    }
    const cancel = review.querySelector("[value=cancel]");
    cancel.textContent = cancelLabel;
    review.returnValue = "cancel";
    review.showModal();
    if (!choices.includes("keep")) cancel.focus();
}

function reviewEarlyHistory() {
    reviewSession = { endedEarlyAt: Date.now() };
    review.querySelector("#sessionReviewTitle").textContent = "Add this to Previous Sessions?";
    review.querySelector("[data-review-summary]").textContent = "The timer has reset.";
    review.querySelector("[data-review-effect]").textContent = "You can save an Ended early entry for reference. Either choice leaves stats, streaks, and pet progress as they were before the session.";
    showReviewActions(["save-early"], "Don’t Save");
}

function resolveReviewedSession() {
    const pending = reviewSession;
    const decision = review.returnValue;
    reviewSession = null;
    if (!pending) return;
    if (pending.endedEarlyAt) {
        if (decision === "save-early") return withSessionLock(() => saveEarlyHistory(pending.endedEarlyAt));
        return;
    }
    if (!(pending.early ? decision === "end-early" : ["keep", "delete"].includes(decision))) return;
    return withSessionLock(() => commitReviewedSession(pending, decision));
}

function saveEarlyHistory(endedAt) {
    if (canUseStorage) {
        // A reset in another tab clears both the history and any outstanding choice.
        if (localStorage.getItem(STORAGE_KEY) === null) return;
        refreshSharedSession();
    }
    state.sessionHistory.unshift({ endedAt, result: "ended-early", type: "focus" });
    state.sessionHistory.sort((first, second) => second.endedAt - first.endedAt);
    updateOutput("Added to Previous Sessions as Ended early.");
    saveAndRender();
}

function commitReviewedSession(pending, decision) {
    if (canUseStorage) {
        const saved = loadState();
        if (saved.sessionState === "idle" || (saved.sessionOpenedAt || saved.timerStartedAt) !== pending.openedAt
            || saved.currentDistractionCount !== pending.distractions || saved.currentBreakCount !== pending.breaks) {
            refreshSharedSession();
            return;
        }
        state.sessionHistory = saved.sessionHistory;
        state.todoTasks = saved.todoTasks;
        state.parkingLot = saved.parkingLot;
        state.parkingSections = saved.parkingSections;
        state.parkingRefs = saved.parkingRefs;
        state.restartBookmarks = saved.restartBookmarks;
        state.dailyStreak = saved.dailyStreak;
    }
    prepareFocusFollowup(pending.openedAt);
    if (decision === "end-early") {
        restoreUnkeptSessionStats();
        resetActiveSession();
        updateOutput("Session ended early. The timer is ready to start again.");
        saveAndRender();
        reviewEarlyHistory();
    } else if (decision === "delete") {
        const type = sessionType(state.sessionSystem, state.sessionTodo);
        restoreUnkeptSessionStats();
        resetActiveSession();
        state.sessionHistory.unshift({ endedAt: Date.now(), result: "deleted", type });
        updateOutput("Session deleted. It was excluded from progress.");
        saveAndRender();
    } else if (pending.outcome === "completed") {
        completeSession();
    } else {
        failSession();
    }
}

function renderSessionHistory() {
    if (state.activeTab !== "sessions") return;
    const filter = document.getElementById("sessionHistoryFilter").value;
    const type = document.getElementById("sessionTypeFilter").value;
    const entries = state.sessionHistory.filter(entry =>
        (filter === "all" || entry.result === filter) && (type === "all" || entry.type === type));
    const list = document.getElementById("sessionHistoryList");
    const rows = document.createDocumentFragment();
    for (const entry of entries) {
        const row = document.createElement("li");
        const status = document.createElement("strong");
        const time = document.createElement("time");
        row.dataset.disposition = entry.result;
        const label = { completed: "Completed", failed: "Failed", deleted: "Deleted", "ended-early": "Ended early" }[entry.result];
        status.textContent = `${label} · ${sessionTypeLabel(entry.type)}`;
        const endedAt = new Date(entry.endedAt);
        time.dateTime = endedAt.toISOString();
        time.textContent = endedAt.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
        row.append(status, time);
        if (entry.result === "completed" || entry.result === "failed") {
            const summary = document.createElement("span");
            summary.textContent = `${entry.minutes} min planned · ${entry.distractions} distractions · ${entry.breaks} breaks`;
            row.append(summary);
            if (entry.task) {
                const task = document.createElement("span");
                const credit = { credited: "Task marked done", unavailable: "Task no longer available" }[entry.taskCredit];
                task.textContent = credit ? `${entry.task.text} · ${credit}` : entry.task.text;
                row.append(task);
            }
            if (entry.system) {
                const action = document.createElement("span");
                action.textContent = `${entry.system.name} · ${entry.system.action}`;
                row.append(action);
                const credit = {
                    credited: entry.systemFinished ? "Core action completed · System completed" : "Core action completed",
                    pending: "Checklist update pending",
                    unavailable: "Core action no longer available"
                }[entry.systemCredit];
                if (credit) {
                    const note = document.createElement("span");
                    note.textContent = credit;
                    row.append(note);
                }
            }
        }
        rows.append(row);
    }
    list.replaceChildren(rows);
    const empty = document.getElementById("sessionHistoryEmpty");
    empty.hidden = entries.length > 0;
    empty.textContent = filter === "all" && type === "all"
        ? "Sessions appear here after you choose Keep or Delete."
        : "No sessions match this filter.";
}

function completeSession() {
    if (!canResolveSession()) {
        return;
    }

    const isCleanSession = state.currentDistractionCount === 0 && state.currentBreakCount === 0;
    const sessionSnapshot = getSessionSnapshot("completed");
    const wasBonusSession = state.cleanStreakBonusSessionsLeft > 0;
    finalizeSessionBase();
    state.weeklyCompleted += 1;
    state.totalCompletedSessions += 1;
    state.successStreak = isCleanSession ? state.successStreak + 1 : 0;
    state.failStreak = 0;

    let sessionMessage = "Session completed. Nice work.";
    applyBonusCountdown();

    if (isCleanSession) {
        state.cleanSessionCount += 1;
        const now = new Date();
        const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        if (state.cleanSessionDays.length < 10 && !state.cleanSessionDays.includes(day)) state.cleanSessionDays.push(day);
    } else {
        sessionMessage = "Session completed, but it was not clean enough for a clean-win streak.";
    }

    const earnedCleanReward = isCleanSession
        && state.successStreak === CONFIG.cleanStreakRewardThreshold
        && state.cleanStreakBonusSessionsLeft <= 0
        && state.sessionDuration < CONFIG.adaptiveMaxMinutes;

    if (earnedCleanReward) {
        state.cleanStreakBonusSessionsLeft = CONFIG.cleanStreakRewardSessions;
        const nextDuration = clampSessionMinutes(state.sessionDuration + CONFIG.cleanStreakRewardMinutes);
        state.cleanStreakBonusMinutes = nextDuration - state.sessionDuration;
        state.sessionDuration = nextDuration;
        sessionMessage = "Three clean sessions in a row. Your next sessions just got longer.";
    }

    const petMessage = applyPetSessionOutcome(sessionSnapshot, isCleanSession);
    recordAdaptiveEvent("completed");
    const adaptiveMessage = applyAdaptiveSessionPlan({
        allowIncrease: !earnedCleanReward && !wasBonusSession,
        allowDecrease: !wasBonusSession
            && sessionSnapshot.distractions < CONFIG.distractionLimit
            && sessionSnapshot.breaks < CONFIG.breakLimit
    });
    updateOutput(`${petMessage || sessionMessage} ${adaptiveMessage}`);
    const entry = recordLocalSession(sessionSnapshot);
    state.dailyStreak = completeStreakDay(state.dailyStreak, entry.endedDay);
    const temporary = !canUseStorage;
    const saved = persistState();
    const checklist = saved ? syncSystemSessionCredit(entry) : null;
    render();
    if (saved || temporary) showSessionCompletion(entry, checklist, temporary);
}

function markDistracted() {
    return updateRunningSession("running", recordDistraction);
}

function updateRunningSession(expectedState, change) {
    const openedAt = state.sessionOpenedAt || state.timerStartedAt;
    return withSessionLock(() => {
        if (canUseStorage) refreshSharedSession();
        if (openedAt !== (state.sessionOpenedAt || state.timerStartedAt) || state.sessionState !== expectedState) return;
        change();
    });
}

function recordDistraction() {
    if (state.sessionState !== "running") {
        updateOutput("Start a session first.");
        render();
        return;
    }

    state.currentDistractionCount += 1;
    state.totalDistractionCount += 1;
    recordAdaptiveEvent("distraction");
    updateAdaptiveProfile();

    if (state.currentDistractionCount >= CONFIG.distractionLimit) {
        state.sessionDuration = CONFIG.minimumSessionMinutes;
        state.successStreak = 0;
        updateOutput(`Too many distractions. The next session resets to 10 minutes. ${state.adaptiveProfile.lastTip}`);
    } else {
        updateOutput(`Distraction recorded. ${state.currentDistractionCount} of ${CONFIG.distractionLimit} this session. ${state.adaptiveProfile.lastTip}`);
    }

    saveAndRender();
}

function takeBreak() {
    if (state.sessionState === "paused") return updateRunningSession("paused", resumeSessionFromBreak);
    return updateRunningSession("running", pauseRunningSession);
}

function pauseRunningSession() {
    if (state.sessionState !== "running") {
        updateOutput("Start a session first.");
        render();
        return;
    }

    state.timeLeft = Math.max(0, Math.ceil((state.timerEndsAt - Date.now()) / 1000));
    if (state.timeLeft === 0) {
        stopTimer();
        state.sessionState = "awaiting-result";
        state.timerStartedAt = null;
        state.timerEndsAt = null;
        updateOutput("Time is up. Mark how the session went.");
        saveAndRender();
        return;
    }

    stopTimer();
    state.sessionState = "paused";
    state.timerStartedAt = null;
    state.timerEndsAt = null;
    state.currentBreakCount += 1;
    state.totalBreakCount += 1;
    pauseEnvironmentForBreak();
    recordAdaptiveEvent("break");
    updateAdaptiveProfile();

    if (state.currentBreakCount === CONFIG.breakLimit) {
        state.sessionDuration = Math.max(CONFIG.minimumSessionMinutes, state.sessionDuration - 5);
        state.successStreak = 0;
        updateOutput(`Break paused. Too many breaks means the next session is shorter. Press Resume when you are ready. ${state.adaptiveProfile.lastTip}`);
    } else {
        updateOutput(`Break paused. ${state.currentBreakCount} of ${CONFIG.breakLimit} this session. Press Resume when you are ready. ${state.adaptiveProfile.lastTip}`);
    }

    saveAndRender();
}

function pauseEnvironmentForBreak() {
    const descriptor = getCurrentEnvironmentDescriptor();
    state.resumeEnvironmentAfterBreak = state.focusEnvironment.isPlaying && descriptor.isGenerated === true;
    resumeLocalAudioAfterBreak = state.resumeEnvironmentAfterBreak;
    state.focusEnvironment.isPlaying = false;
    syncFocusEnvironment();
}

function resumeSessionFromBreak() {
    state.sessionState = "running";
    state.timerStartedAt = Date.now();
    state.timerEndsAt = state.timerStartedAt + (state.timeLeft * 1000);

    const shouldResumeEnvironment = state.resumeEnvironmentAfterBreak || resumeLocalAudioAfterBreak;
    state.resumeEnvironmentAfterBreak = false;
    resumeLocalAudioAfterBreak = false;
    if (shouldResumeEnvironment) {
        state.focusEnvironment.isPlaying = true;
    }

    syncFocusEnvironment();
    startTimer();
    updateOutput(shouldResumeEnvironment
        ? "Focus session resumed. Your study audio is resuming too."
        : "Focus session resumed.");
    saveAndRender();
}

function failSession() {
    if (!canResolveSession()) {
        return;
    }

    const sessionSnapshot = getSessionSnapshot("failed");
    finalizeSessionBase();
    state.totalFailedSessions += 1;
    state.failStreak += 1;
    state.successStreak = 0;

    let sessionMessage = "Session failed. Shake it off and try again.";

    if (state.failStreak === CONFIG.failStreakPenaltyThreshold) {
        state.sessionDuration = Math.max(CONFIG.minimumSessionMinutes, state.sessionDuration - 5);
        sessionMessage = "Two failed sessions in a row. Your next session is shorter.";
    }

    applyBonusCountdown();
    recordAdaptiveEvent("failed");
    const adaptiveMessage = applyAdaptiveSessionPlan({ allowIncrease: false, allowDecrease: false });
    const petMessage = applyPetSessionOutcome(sessionSnapshot, false);
    updateOutput(`${petMessage || sessionMessage} ${adaptiveMessage}`);
    recordLocalSession(sessionSnapshot);
    saveAndRender();
}

function canResolveSession() {
    if (state.sessionState === "idle") {
        updateOutput("Start a session first.");
        render();
        return false;
    }

    return true;
}

function finalizeSessionBase() {
    state.weeklySessionCount += 1;
    state.weeklyDistractionTotal += state.currentDistractionCount;
    state.weeklyBreakTotal += state.currentBreakCount;
    resetActiveSession();
}

function restoreUnkeptSessionStats() {
    if (state.sessionBaseline) {
        Object.assign(state, state.sessionBaseline);
    } else {
        state.totalDistractionCount = Math.max(0, state.totalDistractionCount - state.currentDistractionCount);
        state.totalBreakCount = Math.max(0, state.totalBreakCount - state.currentBreakCount);
        updateAdaptiveProfile();
    }
}

function resetActiveSession() {
    stopTimer();
    resumeLocalAudioAfterBreak = false;
    state.sessionBaseline = null;
    state.sessionOpenedAt = null;
    state.sessionShared = null;
    state.startTool = null;
    state.startHour = null;
    state.focusAdvice = "";
    state.sessionSystem = null;
    state.sessionTodo = null;
    state.sessionState = "idle";
    state.resumeEnvironmentAfterBreak = false;
    state.timerStartedAt = null;
    state.timerEndsAt = null;
    state.currentDistractionCount = 0;
    state.currentBreakCount = 0;
    state.timeLeft = state.sessionDuration * 60;
    syncFocusEnvironment();
}

function applyBonusCountdown() {
    if (state.cleanStreakBonusSessionsLeft <= 0) {
        return;
    }

    state.cleanStreakBonusSessionsLeft -= 1;

    if (state.cleanStreakBonusSessionsLeft === 0) {
        state.sessionDuration = Math.max(
            CONFIG.minimumSessionMinutes,
            state.sessionDuration - state.cleanStreakBonusMinutes
        );
        state.cleanStreakBonusMinutes = 0;
    }
}

function applyPetSessionOutcome({ result, distractions }, clean) {
    if (clean) {
        if (state.petStressed) {
            state.petStressed = false;
            state.petStressDistractions = 0;
            state.petStressFailures = 0;
            return "Your pet recovered its normal form.";
        }
        state.petStressDistractions = Math.max(0, state.petStressDistractions - CONFIG.distractionLimit);
        state.petStressFailures = Math.max(0, state.petStressFailures - 1);
    } else {
        state.petStressDistractions += distractions;
        if (result === "failed") state.petStressFailures += 1;
        if (state.petStressDistractions >= CONFIG.petSadDistractionThreshold
            || state.petStressFailures >= CONFIG.petSadFailureThreshold) {
            return applyPetPenalty();
        }
    }
    if (state.petStressed || result !== "completed") return "";
    return checkPetGrowth(clean);
}

function applyPetPenalty() {
    state.petStressDistractions = 0;
    state.petStressFailures = 0;
    if (state.petLevel === 1 && state.petStressed) return "Your pet stays in its stressed Baby form.";
    if (state.petLevel <= 3 && !state.petStressed) {
        state.petStressed = true;
        return "Your pet is stressed. Keep a clean completion to help it recover.";
    }

    state.petGrowthCheckpoint = bestPetGrowth();
    state.petLevel -= 1;
    state.petStressed = false;
    state.petGrowthCredit = 0;
    state.cleanSessionCount = 0;
    state.cleanSessionDays = [];
    state.nextPetRewardThreshold = state.weeklyCompleted + CONFIG.petRewardSessionStep;
    return `Your pet dropped to Level ${state.petLevel}. The next growth milestone starts fresh.`;
}

function checkPetGrowth(clean) {
    if (state.petLevel < 3) {
        if (state.weeklyCompleted + state.petGrowthCredit < state.nextPetRewardThreshold
            || getWeeklyAverage() > CONFIG.petRewardMaxAverageDistractions) return "";
        state.nextPetRewardThreshold += CONFIG.petRewardSessionStep;
    } else {
        const goal = PET_EVOLUTION_GOALS.find(entry => entry.level === state.petLevel + 1);
        if (!clean || !goal || state.cleanSessionCount < goal.sessions || state.cleanSessionDays.length < goal.days) return "";
    }
    state.petLevel += 1;
    return `Your pet grew to Level ${state.petLevel}.`;
}

function bestPetGrowth() {
    const current = {
        level: state.petLevel,
        cleanCount: state.cleanSessionCount,
        cleanDays: [...state.cleanSessionDays],
        completions: state.weeklyCompleted + state.petGrowthCredit,
        target: state.nextPetRewardThreshold
    };
    const best = state.petGrowthCheckpoint;
    if (!best || current.level > best.level) return current;
    if (current.level < best.level) return best;
    const betterWeeklyProgress = current.target - current.completions <= best.target - best.completions ? current : best;
    return {
        ...betterWeeklyProgress,
        cleanCount: Math.max(current.cleanCount, best.cleanCount),
        cleanDays: sanitizeCleanDays([...current.cleanDays, ...best.cleanDays])
    };
}

function clearWeeklyResetConfirmation() {
    elements.resetWeekInput.value = "";
    elements.confirmResetWeekBtn.disabled = true;
}

function resetWeek(event) {
    event.preventDefault();
    if (elements.resetWeekInput.value !== "RESET") return;

    if (canUseStorage) refreshSharedSession();
    if (state.sessionState !== "idle") restoreUnkeptSessionStats();
    const growth = bestPetGrowth();
    state.weeklyCompleted = 0;
    state.weeklyDistractionTotal = 0;
    state.weeklyBreakTotal = 0;
    state.weeklySessionCount = 0;
    state.failStreak = 0;
    state.successStreak = 0;
    state.petLevel = growth.level;
    state.petStressed = false;
    state.petStressDistractions = 0;
    state.petStressFailures = 0;
    state.petGrowthCheckpoint = null;
    state.petGrowthCredit = growth.level < 3 ? growth.completions : 0;
    state.nextPetRewardThreshold = growth.target;
    state.cleanSessionCount = growth.cleanCount;
    state.cleanSessionDays = [...growth.cleanDays];
    resetActiveSession();
    elements.resetWeekDialog.close();
    updateOutput(`Weekly stats reset. Pet restored to Level ${state.petLevel}.`);
    saveAndRender();
}

function getWeeklyAverage() {
    if (state.weeklySessionCount === 0) {
        return 0;
    }

    return state.weeklyDistractionTotal / state.weeklySessionCount;
}

function sanitizeParkingSections(sections) {
    if (!Array.isArray(sections)) return [];
    return sections.flatMap(section => {
        if (!section || typeof section.id !== "string" || !/^list-[a-f0-9-]+$/.test(section.id) || typeof section.name !== "string") return [];
        const name = section.name.trim().slice(0, 40);
        return name ? [{ id: section.id, name, items: sanitizeParkingLot(section.items, 50) }] : [];
    });
}

function currentParkingSection() {
    return state.parkingSections.find(section => section.id === selectedParkingSection)
        || (selectedParkingSection === "tasks"
            ? { id: "tasks", name: "To-Do Tasks", items: state.todoTasks }
            : { id: "thoughts", name: "Distracting Thoughts", items: state.parkingLot });
}

function createParkingSection(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = document.getElementById("parkingSectionName");
    const name = input.value.trim();
    return updateFocusDraft(() => {
        const names = ["Distracting Thoughts", "To-Do Tasks", ...state.parkingSections.map(section => section.name)];
        if (!name || names.some(existing => existing.toLowerCase() === name.toLowerCase())) {
            input.setCustomValidity(name ? "Choose a different section name." : "Enter a section name.");
            input.reportValidity();
            return false;
        }
        const section = { id: `list-${crypto.randomUUID()}`, name, items: [] };
        state.parkingSections.push(section);
        selectedParkingSection = section.id;
        form.hidden = true;
        input.value = "";
        elements.parkingLotInput.focus();
    });
}

function deleteParkingSection() {
    const section = currentParkingSection();
    if (!section.id.startsWith("list-")) return;
    if (section.items.length && !window.confirm(`Delete “${section.name}” and its saved items?`)) return;
    return updateFocusDraft(() => {
        state.parkingSections = state.parkingSections.filter(item => item.id !== section.id);
        state.parkingRefs = state.parkingRefs.filter(item => item.section !== section.id);
        selectedParkingSection = elements.parkingLotInput.value.trim() ? null : "thoughts";
        document.getElementById("parkingSection").focus();
    });
}

function parkThought() {
    if (selectedParkingSection === null) {
        document.getElementById("parkingSection").focus();
        return;
    }
    const thought = elements.parkingLotInput.value.trim().slice(0, 160);
    if (!thought) {
        elements.parkingLotInput.focus();
        return;
    }
    const section = currentParkingSection();
    if (section.id === "tasks") {
        addTodoTask(thought);
        return;
    }
    return updateFocusDraft(() => {
        const target = findThoughtSection(section.id);
        if (!target) {
            updateOutput("That section was removed. Choose where to save your thought.");
            return false;
        }
        const existing = target.items.indexOf(thought);
        if (existing < 0 && target.id !== "thoughts" && target.items.length >= 50) {
            updateOutput("This section is full. Dismiss an item to make room.");
            return false;
        }
        if (existing >= 0) target.items.splice(existing, 1);
        target.items.unshift(thought);
        const ref = state.parkingRefs.find(item => item.section === target.id && item.text === thought);
        const openedAt = state.sessionOpenedAt || state.timerStartedAt;
        if (ref) ref.openedAt = openedAt;
        else state.parkingRefs.unshift({ id: crypto.randomUUID(), section: target.id, text: thought, openedAt });
        if (target.id === "thoughts") target.items.splice(5);
        pruneParkingRefs(openedAt);
        elements.parkingLotInput.value = "";
        updateOutput(`Saved in ${target.name}.`);
    });
}

function clearParkingLot() {
    const section = currentParkingSection();
    if (!section.items.length || !window.confirm(`Clear all items in “${section.name}”?`)) return;
    if (section.id === "tasks") {
        updateTodoTasks(() => {
            state.todoTasks = [];
            updateOutput("To-Do Tasks cleared.");
        });
        return;
    }
    return updateFocusDraft(() => {
        const target = findThoughtSection(section.id);
        if (!target) return false;
        target.items.length = 0;
        state.parkingRefs = state.parkingRefs.filter(item => item.section !== target.id);
        updateOutput(`${target.name} cleared.`);
    });
}

function handleParkingLotAction(event) {
    const button = event.target.closest("button[data-parking-action]");
    if (!button) return;

    if (button.dataset.todoId) {
        handleTodoAction(button);
        return;
    }
    const { parkingSection, parkingText, parkingId } = button.dataset;
    return updateFocusDraft(() => {
        const section = findThoughtSection(parkingSection);
        const ref = state.parkingRefs.find(item => item.section === parkingSection && item.text === parkingText);
        if (!section || (ref?.id ?? "") !== parkingId || !section.items.includes(parkingText)) return false;
        section.items.splice(section.items.indexOf(parkingText), 1);
        state.parkingRefs = state.parkingRefs.filter(item => item !== ref);
        updateOutput("Item dismissed from the parking lot.");
    });
}

function findThoughtSection(id) {
    if (id === "thoughts") return { id, name: "Distracting Thoughts", items: state.parkingLot };
    return state.parkingSections.find(section => section.id === id);
}

function readParkingRefs(value) {
    if (!Array.isArray(value)) return [];
    return value.filter(item => isTodoId(item?.id) && (item.section === "thoughts" || /^list-[a-f0-9-]+$/.test(item.section)) && shortText(item.text, 160))
        .map(({ id, section, text, openedAt }) => ({ id, section, text: shortText(text, 160), openedAt: validTimestamp(openedAt) }));
}

function pruneParkingRefs(openedAt) {
    state.parkingRefs = state.parkingRefs.filter(item => {
        const section = findThoughtSection(item.section);
        return section && (section.items.includes(item.text) || (openedAt && item.openedAt === openedAt));
    });
}

function updateTodoTasks(change) {
    return withSessionLock(() => {
        if (canUseStorage) refreshSharedSession();
        if (change() !== false) saveAndRender();
    });
}

function addTodoTask(text) {
    return updateTodoTasks(() => {
        const existing = state.todoTasks.findIndex(task => task.text === text);
        if (existing < 0 && state.todoTasks.length >= 50) {
            updateOutput("This section is full. Dismiss an item to make room.");
            return false;
        }
        const task = existing === -1 ? { id: crypto.randomUUID(), text, done: false } : state.todoTasks.splice(existing, 1)[0];
        state.todoTasks.unshift(task);
        elements.parkingLotInput.value = "";
        updateOutput("Saved in To-Do Tasks.");
        if (existing === -1 && canUseStorage && state.settings.askSystemForTasks) {
            // Open the question after the task has been saved.
            queueMicrotask(() => {
                if (!canUseStorage || todoPrompt.open) return;
                promptedTodoId = task.id;
                todoPrompt.returnValue = "skip";
                todoPrompt.querySelector("[data-todo-prompt-text]").textContent = task.text;
                todoPrompt.showModal();
            });
        }
    });
}

async function handleTodoAction(button) {
    const id = button.dataset.todoId;
    const action = button.dataset.parkingAction;
    if (action === "system") {
        openTodoSystem(id);
        return;
    }
    if (action === "start") return startTodoFocus(id);
    await updateTodoTasks(() => {
        const task = state.todoTasks.find(item => item.id === id);
        if (!task) return false;
        if (action === "toggle") task.done = !task.done;
        else {
            state.todoTasks = state.todoTasks.filter(item => item !== task);
            updateOutput("Item dismissed from the parking lot.");
        }
    });
    if (action === "toggle") elements.parkingLotList.querySelector(`[data-todo-id="${id}"][data-parking-action="toggle"]`)?.focus();
}

function startTodoFocus(id) {
    return withSessionLock(() => {
        if (canUseStorage) refreshSharedSession();
        const task = state.todoTasks.find(item => item.id === id && !item.done);
        if (task && beginSession(null, sanitizeSessionTodo(task))) {
            elements.timerDisplay.scrollIntoView({ block: "center" });
            elements.timerDisplay.focus({ preventScroll: true });
        }
    });
}

function openTodoSystem(id) {
    const linked = readBuilderSystems().find(system => system?.sourceTaskId === id && /^\d{1,20}$/.test(system.id));
    location.hash = linked ? `review-${linked.id}` : `task-${id}`;
}

function readBuilderSystems() {
    try {
        const store = JSON.parse(localStorage.getItem(SYSTEM_BUILDER_STORAGE_KEY) || "{}");
        return Array.isArray(store?.systems) ? store.systems : [];
    } catch {
        return [];
    }
}

// Call under the shared session and system lock after committing the system store.
export function saveFinishedTodoSystems(systems) {
    if (!canUseStorage || !systems.some(system => isTodoId(system?.sourceTaskId))) return;
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        if (!saved || typeof saved !== "object" || Array.isArray(saved)) return;
        const tasks = readTodoTasks(saved);
        if (!applyFinishedTodoSystems(tasks, systems)) return;
        saved.todoTasks = tasks;
        delete saved.taskParking;
        delete saved.completedParkingTasks;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        state.todoTasks = tasks;
        if (isFocusPage) renderParkingLot();
    } catch {
        showStorageWarning();
    }
}

function recordAdaptiveEvent(type) {
    const event = {
        type,
        distractions: state.currentDistractionCount,
        breaks: state.currentBreakCount,
        sessionMinutes: state.sessionDuration,
        at: Date.now()
    };

    state.adaptiveProfile.recentEvents = [
        ...(state.adaptiveProfile.recentEvents || []),
        event
    ].slice(-CONFIG.adaptiveRecentEventLimit);
}

function updateAdaptiveProfile() {
    const insight = getAdaptiveInsight();
    state.adaptiveProfile.recommendedMinutes = insight.recommendedMinutes;
    state.adaptiveProfile.focusStyle = insight.focusStyle;
    state.adaptiveProfile.lastReason = insight.reason;
    state.adaptiveProfile.lastTip = insight.tip;
    return insight;
}

function applyAdaptiveSessionPlan({ allowIncrease = true, allowDecrease = true } = {}) {
    const insight = updateAdaptiveProfile();
    const previousMinutes = state.sessionDuration;
    let nextMinutes = insight.recommendedMinutes;

    if (!allowIncrease && nextMinutes > previousMinutes) {
        nextMinutes = previousMinutes;
    }
    if (!allowDecrease && nextMinutes < previousMinutes) {
        nextMinutes = previousMinutes;
    }

    state.adaptiveProfile.recommendedMinutes = nextMinutes;

    if (state.sessionState !== "running") {
        state.sessionDuration = nextMinutes;
        state.timeLeft = state.sessionDuration * 60;
    }

    if (nextMinutes > previousMinutes) {
        return `Adaptive Coach bumped the next session to ${nextMinutes} minutes because ${ensureFinalPunctuation(insight.reason.toLowerCase())}`;
    }

    if (nextMinutes < previousMinutes) {
        return `Adaptive Coach eased the next session to ${nextMinutes} minutes because ${ensureFinalPunctuation(insight.reason.toLowerCase())}`;
    }

    return `Adaptive Coach kept the next session at ${nextMinutes} minutes because ${ensureFinalPunctuation(insight.reason.toLowerCase())}`;
}

function ensureFinalPunctuation(text) {
    const cleaned = String(text || "").trim();
    return /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`;
}

function getAdaptiveInsight() {
    const recentEvents = state.adaptiveProfile.recentEvents || [];
    const recentCounts = countRecentAdaptiveEvents(recentEvents);
    const totalSessions = state.totalCompletedSessions + state.totalFailedSessions;
    const completionRate = totalSessions > 0 ? state.totalCompletedSessions / totalSessions : 0;
    const averageDistractions = totalSessions > 0 ? state.totalDistractionCount / totalSessions : 0;
    const averageBreaks = totalSessions > 0 ? state.totalBreakCount / totalSessions : 0;
    let recommendedMinutes = state.sessionDuration;
    let focusStyle = "Learning Mode";
    let reason = "Friction is waiting for a few sessions before it adapts.";
    let tip = "Finish a few sessions so Friction can learn your rhythm.";

    if (totalSessions === 0 && recentEvents.length === 0) {
        return {
            recommendedMinutes: clampSessionMinutes(recommendedMinutes),
            focusStyle,
            reason,
            tip
        };
    }

    if (state.failStreak >= 2 || recentCounts.failed >= 2) {
        recommendedMinutes -= CONFIG.adaptiveStepMinutes;
        focusStyle = "Recovery Mode";
        reason = "failed sessions are stacking up";
        tip = "Try a shorter block, write one tiny goal before starting, and stop after the first real win.";
    } else if (recentCounts.distraction >= 4 || averageDistractions >= 2) {
        recommendedMinutes -= CONFIG.adaptiveStepMinutes;
        focusStyle = "Distraction Reset";
        reason = "distraction clicks are trending high";
        tip = "Before the next session, move one tempting tab/app away and pick a single task sentence.";
    } else if (recentCounts.break >= 4 || averageBreaks >= 2) {
        recommendedMinutes -= CONFIG.adaptiveStepMinutes;
        focusStyle = "Energy Saver";
        reason = "break clicks are showing lower energy";
        tip = "Use a lighter session and plan one real break after the timer instead of breaking mid-flow.";
    } else if (state.successStreak >= 3 && completionRate >= 0.7 && averageDistractions <= 1) {
        recommendedMinutes += CONFIG.adaptiveStepMinutes;
        focusStyle = "Deep Work Stretch";
        reason = "your completion streak is strong and distractions are low";
        tip = "You can handle a longer block. Keep the same environment and protect the first five minutes.";
    } else if (completionRate >= 0.6) {
        focusStyle = "Steady Builder";
        reason = "your completions are outweighing rough sessions";
        tip = "Stay at this length and aim for one less distraction click than last time.";
    } else {
        recommendedMinutes -= CONFIG.adaptiveStepMinutes;
        focusStyle = "Gentle Restart";
        reason = "the app sees mixed results and is reducing pressure";
        tip = "Make the next block easier: smaller goal, fewer tabs, and a visible finish line.";
    }

    return {
        recommendedMinutes: clampSessionMinutes(recommendedMinutes),
        focusStyle,
        reason,
        tip
    };
}

function countRecentAdaptiveEvents(recentEvents) {
    return recentEvents.reduce((counts, event) => {
        counts[event.type] = (counts[event.type] || 0) + 1;
        return counts;
    }, {
        completed: 0,
        failed: 0,
        distraction: 0,
        break: 0
    });
}

function render() {
    miniFocus.updateSession(
        state.sessionState, getSessionStatusLabel(),
        `${state.currentDistractionCount}/${CONFIG.distractionLimit}`,
        `${state.currentBreakCount}/${CONFIG.breakLimit}`, state.sessionSystem, state.sessionTodo
    );
    renderTimer();
    if (!isFocusPage) return;
    renderTabs();
    applyThemeSettings();
    renderStatusBits();
    renderPet();
    renderHomeHighlights();
    renderAdaptiveCoach();
    renderSessionControls();
    renderSettings();
    renderFocusEnvironment();
    renderParkingLot();
    renderSessionHistory();
    renderFocusProgress();
}

function renderTabs() {
    elements.appTabs.forEach((tabButton) => {
        const isActive = tabButton.dataset.tab === state.activeTab;
        tabButton.classList.toggle("is-active", isActive);
        tabButton.setAttribute("aria-pressed", String(isActive));
    });

    elements.appPanels.forEach((panel) => {
        const isActive = panel.dataset.panel === state.activeTab;
        panel.hidden = !isActive;
        panel.classList.toggle("is-active", isActive);
    });
}

function renderStatusBits() {
    elements.sessionInfo.textContent = `${state.sessionDuration} minutes`;
    elements.sessionStatus.textContent = getSessionStatusLabel();
    elements.weeklyHeadline.textContent = `${state.weeklyCompleted} completed this week`;
    elements.weeklyCompleted.textContent = String(state.weeklyCompleted);
    elements.weeklyDistractions.textContent = getWeeklyAverage().toFixed(2);
    elements.breakInfo.textContent = String(state.weeklyBreakTotal + state.currentBreakCount);
    elements.distractionInfo.textContent = String(state.weeklyDistractionTotal + state.currentDistractionCount);
    elements.focusDistractionCounter.textContent = `${state.currentDistractionCount} / ${CONFIG.distractionLimit}`;
    elements.focusBreakCounter.textContent = `${state.currentBreakCount} / ${CONFIG.breakLimit}`;
    elements.timerNote.textContent = getTimerNote();
    const sessionIsActive = state.sessionState !== "idle";
    elements.startBtn.disabled = sessionIsActive;
    elements.stuckBtn.hidden = sessionIsActive;
    if (elements.stuckDialog.open && (sessionIsActive || state.activeTab !== "focus")) elements.stuckDialog.close();
    elements.startBtn.textContent = state.sessionState === "paused"
        ? "Session Paused"
        : state.sessionState === "running"
            ? "Session Running"
            : state.sessionState === "awaiting-result" ? "Mark Session Result" : "Start Session";
    elements.welcomeMessage.textContent = getWelcomeMessage();
    elements.heroPurpose.textContent = getHeroPurpose();
}

function renderSessionControls() {
    const isDisabled = state.sessionState === "idle";
    elements.completeBtn.disabled = isDisabled;
    elements.failBtn.disabled = isDisabled;
    elements.distractedBtn.disabled = state.sessionState !== "running";
    elements.breakBtn.disabled = isDisabled || state.sessionState === "awaiting-result";
    elements.breakBtn.textContent = state.sessionState === "paused" ? "Resume" : "Break";
    elements.breakBtn.setAttribute("aria-pressed", String(state.sessionState === "paused"));
    if (document.getElementById("togetherDialog")?.open && !document.getElementById("togetherCountdown").hidden) drawSharedStart();
}

function renderTimer() {
    const displaySeconds = state.sessionState === "idle"
        ? state.sessionDuration * 60
        : state.sessionState === "awaiting-result" ? 0 : state.timeLeft;

    const minutes = Math.floor(displaySeconds / 60);
    const seconds = String(displaySeconds % 60).padStart(2, "0");
    const timeString = `${minutes}:${seconds}`;
    miniFocus.updateTime(timeString);
    if (!isFocusPage) return;
    elements.timerDisplay.textContent = timeString;
    elements.focusSessionType.textContent = sessionTypeLabel(sessionType(state.sessionSystem, state.sessionTodo));
    elements.focusSystemAction.hidden = !state.sessionSystem && !state.sessionTodo && !state.systemTask;
    elements.focusSystemAction.textContent = state.sessionSystem
        ? `${state.sessionSystem.name} · ${state.sessionSystem.action}`
        : state.sessionTodo?.text || state.systemTask;
    elements.clearSystemTaskBtn.hidden = !state.systemTask || state.sessionState === "running" || state.sessionState === "paused";

    if (state.sessionState === "running") {
        document.title = `${timeString} — Friction`;
    } else if (state.sessionState === "paused") {
        document.title = `${timeString} paused — Friction`;
    } else if (state.sessionState === "awaiting-result") {
        document.title = "⏰ Time's up — Friction";
    } else {
        document.title = "Friction: Adaptor";
    }
}

function clearSystemTask() {
    state.systemTask = "";
    saveAndRender();
}

function renderPet() {
    const petAppearance = getPetAppearance();
    const currentStage = getPetStageFromLevel(state.petLevel);
    const petMood = getPetMood();
    const petSketch = petArtwork(state.settings.petAppearance, currentStage.key, petMood.key);
    elements.petAvatar.innerHTML = `
        <div class="pet-stamp-art">${petSketch}</div>
        <div class="pet-stamp-copy">
            <strong>${petAppearance.emoji}</strong>
            <span>Lv ${state.petLevel}${petMood.isSad ? " · stressed" : ""}</span>
        </div>
    `;
    elements.petAvatar.dataset.mood = petMood.key;
    elements.petAvatar.dataset.pet = state.settings.petAppearance;
    elements.petInfo.textContent = String(state.petLevel);
    const petMoodLabel = petMood.isSad ? `${petMood.label} ` : "";
    elements.petLevelDisplay.textContent = `${petMoodLabel}${currentStage.displayName} Level ${state.petLevel}`;
    renderPetGrowth(currentStage.key);
    elements.petSummary.textContent = petMood.isSad
        ? "Keep a clean completion to return your pet to its normal form."
        : petAppearance.summary;
    document.getElementById("petPenaltyNote").textContent = getPetPenaltyNote();
    elements.petPortrait.dataset.pet = state.settings.petAppearance;
    elements.petPortrait.dataset.mood = petMood.key;
    elements.petSketch.innerHTML = petSketch;
    renderPetLevelCards();
}

function renderPetGrowth(stage) {
    const full = stage === "full";
    const advanced = full || stage === "adult" || stage === "evolved";
    const meters = document.getElementById("petGrowthMeters");
    const hint = document.getElementById("petGrowthHint");
    document.getElementById("petGrowthTitle").textContent = full ? "Milestone Reached" : "Next Growth Milestone";

    let progress;
    if (advanced) {
        const goal = PET_EVOLUTION_GOALS[stage === "adult" ? 0 : 1];
        elements.petGoal.textContent = stage === "adult" ? "Evolved" : "Full Potential";
        progress = [
            { label: "Kept clean sessions", value: state.cleanSessionCount, target: goal.sessions },
            { label: "Different study days", value: state.cleanSessionDays.length, target: goal.days }
        ];
        hint.textContent = full
            ? "Your highest form is unlocked for every pet you choose."
            : "Keep a completion with zero breaks and distractions. Study on a new day to advance the days goal.";
    } else {
        elements.petGoal.textContent = stage === "baby" ? "Teen" : "Adult";
        progress = [{ label: "Completions toward this level", value: state.weeklyCompleted + state.petGrowthCredit, target: state.nextPetRewardThreshold }];
        hint.textContent = `Keep weekly distractions at or below ${CONFIG.petRewardMaxAverageDistractions} per session on average. Your current average is ${getWeeklyAverage().toFixed(2)}.`;
    }

    meters.replaceChildren(...progress.map(({ label, value, target }, index) => {
        const row = document.createElement("div");
        row.className = "pet-growth-meter";
        const caption = document.createElement("label");
        const count = document.createElement("strong");
        const meter = document.createElement("progress");
        const capped = Math.min(value, target);
        meter.id = `petGrowthMeter${index}`;
        meter.value = capped;
        meter.max = target;
        caption.htmlFor = meter.id;
        count.textContent = `${capped} / ${target}`;
        caption.append(label, count);
        row.append(caption, meter);
        return row;
    }));
}

function getPetGrowthProgress(stage) {
    const nextGoal = stage === "adult" ? PET_EVOLUTION_GOALS[0]
        : stage === "evolved" ? PET_EVOLUTION_GOALS[1] : null;
    if (nextGoal) return `${Math.min(state.cleanSessionCount, nextGoal.sessions)}/${nextGoal.sessions} clean sessions · ${Math.min(state.cleanSessionDays.length, nextGoal.days)}/${nextGoal.days} days`;
    if (stage === "full") return "Full Potential reached";
    return `${Math.max(state.nextPetRewardThreshold - state.weeklyCompleted - state.petGrowthCredit, 0)} more completed sessions until the next growth target`;
}

function renderHomeHighlights() {
    const descriptor = getCurrentEnvironmentDescriptor();
    const stage = getPetStageFromLevel(state.petLevel);
    const petMood = getPetMood();
    const cleanWins = Math.max(state.successStreak, 0);
    const environmentDetail = state.focusEnvironment.isPlaying ? "Built-in study audio is playing." : descriptor.caption;

    elements.homeEnvironmentSummary.textContent = descriptor.trackLabel;
    elements.homeEnvironmentDetail.textContent = environmentDetail;
    elements.homePetSummary.textContent = `${stage.displayName} · Lv ${state.petLevel}${petMood.isSad ? " · stressed" : ""}`;
    elements.homePetDetail.textContent = petMood.isSad
        ? "Keep a clean completion to help your pet recover."
        : getPetGrowthProgress(stage.key);
    elements.homeMomentumSummary.textContent = `${cleanWins} clean win${cleanWins === 1 ? "" : "s"}`;
    elements.homeMomentumDetail.textContent = cleanWins >= CONFIG.cleanStreakRewardThreshold
        ? "You already earned a longer focus block. Keep the streak calm."
        : `${Math.max(CONFIG.cleanStreakRewardThreshold - cleanWins, 0)} clean session${CONFIG.cleanStreakRewardThreshold - cleanWins === 1 ? "" : "s"} left to unlock bonus time.`;
}

function renderAdaptiveCoach() {
    const profile = state.adaptiveProfile;
    elements.adaptiveHomeSummary.textContent = `${profile.focusStyle} · ${profile.recommendedMinutes} min next`;
    elements.adaptiveHomeDetail.textContent = `${profile.lastReason} ${profile.lastTip}`;
    elements.adaptiveFocusSummary.textContent = `Next session: ${profile.recommendedMinutes} minutes`;
    elements.adaptiveFocusTip.textContent = `${profile.focusStyle}: ${profile.lastTip}`;
}

function renderSettings() {
    document.getElementById("askSystemForTasks").checked = state.settings.askSystemForTasks;
    elements.themeSelect.value = state.settings.theme;
    elements.paperTintInput.value = normalizeColorValue(state.settings.paperTint);
    elements.paperTintValue.textContent = normalizeColorValue(state.settings.paperTint);
    elements.shapeSelect.value = state.settings.backgroundShape;
    elements.motionBackgroundToggle.checked = state.settings.motionBackground;
    if (elements.soundModeSelect) {
        elements.soundModeSelect.value = state.settings.soundMode;
    }
    elements.hintsToggle.checked = state.settings.showHints;
    elements.petAppearanceSelect.value = state.settings.petAppearance;
}

function renderFocusEnvironment() {
    const descriptor = getCurrentEnvironmentDescriptor();
    elements.natureTrackList.innerHTML = renderTrackOptions("nature");
    elements.noiseTrackList.innerHTML = renderTrackOptions("noise");
    elements.handpanTrackList.innerHTML = renderTrackOptions("handpan");
    elements.activeEnvironmentLabel.textContent = descriptor.environmentLabel;
    elements.currentTrackLabel.textContent = descriptor.trackLabel;
    elements.environmentVolume.value = String(state.focusEnvironment.volume);
    elements.environmentVolumeValue.textContent = `${state.focusEnvironment.volume}%`;
    elements.environmentVolume.disabled = !descriptor.canAdjustVolume;
    if (!mediaInputEdited) elements.customMediaInput.value = state.focusEnvironment.customLink;
    elements.savedCustomLink.textContent = state.focusEnvironment.customLink
        ? state.focusEnvironment.customLink
        : "No custom link saved yet.";
    elements.customMediaTypeLabel.textContent = state.focusEnvironment.customLink
        ? `Saved source type: ${getSavedCustomSourceLabel()}`
        : "No saved custom source yet.";
    elements.openCustomLinkBtn.disabled = !state.focusEnvironment.customLink;
    elements.removeCustomLinkBtn.disabled = !state.focusEnvironment.customLink;
    elements.environmentPlayBtn.disabled = state.sessionState === "paused" || !descriptor.isGenerated;
    elements.environmentPauseBtn.disabled = !descriptor.canPause;
    elements.focusMediaTitle.textContent = descriptor.title;
    elements.focusMediaCaption.textContent = descriptor.caption;
    elements.focusMediaType.textContent = descriptor.typeLabel;
    elements.openYoutubePlaylistBtn.hidden = descriptor.provider !== "youtube";
    elements.openSpotifyPlaylistBtn.hidden = descriptor.provider !== "spotify";
    const saved = parseStudyLink(state.focusEnvironment.customLink);
    const youtubeAction = curatedYouTubePlayback(saved) ? "Play on YouTube" : "Check and open on YouTube";
    elements.openYoutubePlaylistBtn.textContent = youtubeAction;
    elements.openCustomLinkBtn.textContent = saved?.provider === "spotify"
        ? "Open in Spotify" : saved ? youtubeAction : "Open Source";
    elements.focusMediaStage.dataset.shell = descriptor.shell;
    elements.focusMediaTitle.parentElement.dataset.shell = descriptor.shell;
    elements.focusMediaStage.hidden = descriptor.embedUrl === "about:blank";
    elements.focusGeneratedCaption.hidden = !descriptor.isGenerated;
    elements.focusGeneratedCaption.textContent = state.focusEnvironment.isPlaying ? "Playing in this tab" : "Use Play to start.";
}

function renderParkingLot() {
    const section = currentParkingSection();
    const needsDestination = Boolean(elements.parkingLotInput.value.trim()) && selectedParkingSection !== section.id;
    selectedParkingSection = needsDestination ? null : section.id;
    const select = document.getElementById("parkingSection");
    const choices = [
        { id: "thoughts", name: "Distracting Thoughts" },
        { id: "tasks", name: "To-Do Tasks" },
        ...state.parkingSections
    ];
    const options = choices.map(({ id, name }) => new Option(name, id, false, id === selectedParkingSection));
    if (needsDestination) {
        const placeholder = new Option("Choose a section", "", false, true);
        placeholder.disabled = true;
        options.unshift(placeholder);
    }
    select.replaceChildren(...options);
    const draftStatus = document.getElementById("parkingDraftStatus");
    draftStatus.hidden = !needsDestination;
    draftStatus.textContent = needsDestination ? "That section was removed. Your draft is still here. Choose a section before parking it." : "";
    elements.parkThoughtBtn.disabled = needsDestination;
    document.getElementById("parkingSectionTitle").textContent = section.name;
    document.getElementById("deleteParkingSection").hidden = !section.id.startsWith("list-");
    elements.parkingLotList.replaceChildren();
    elements.clearParkingLotBtn.disabled = section.items.length === 0;

    if (!section.items.length) {
        const emptyItem = document.createElement("li");
        emptyItem.className = "parking-lot-empty";
        emptyItem.textContent = "Nothing waiting for later yet.";
        elements.parkingLotList.append(emptyItem);
        return;
    }

    const systems = section.id === "tasks" ? readBuilderSystems() : [];
    section.items.forEach((thought) => {
        const item = document.createElement("li");
        const copy = document.createElement("span");
        copy.textContent = section.id === "tasks" ? thought.text : thought;
        const actions = document.createElement("div");
        actions.className = "parking-lot-item-actions";
        if (section.id === "tasks") {
            const bookmark = findRestartBookmark({ kind: "todo", id: thought.id, action: "" });
            if (bookmark) {
                const next = document.createElement("small");
                next.textContent = `Next time: ${bookmark}`;
                next.className = "todo-restart-note";
                copy.append(document.createElement("br"), next);
            }
            item.classList.toggle("parked-task-done", thought.done);
            const linked = systems.some(system => system?.sourceTaskId === thought.id);
            const toggle = todoAction(thought, "toggle", thought.done ? "Undo" : "Done");
            toggle.setAttribute("aria-pressed", String(thought.done));
            if (!thought.done) {
                const start = todoAction(thought, "start", "Start Focus");
                start.disabled = state.sessionState !== "idle";
                actions.append(start);
            }
            if (canUseStorage && (linked || !thought.done)) {
                actions.append(todoAction(thought, "system", linked ? "Review System" : "Build a System"));
            }
            actions.append(toggle, todoAction(thought, "dismiss", "Dismiss"));
        } else {
            const dismissButton = document.createElement("button");
            dismissButton.type = "button";
            dismissButton.className = "text-action parking-dismiss";
            dismissButton.dataset.parkingAction = "dismiss";
            dismissButton.dataset.parkingSection = section.id;
            dismissButton.dataset.parkingText = thought;
            dismissButton.dataset.parkingId = state.parkingRefs.find(item => item.section === section.id && item.text === thought)?.id ?? "";
            dismissButton.textContent = "Dismiss";
            actions.append(dismissButton);
        }
        item.append(copy, actions);
        elements.parkingLotList.append(item);
    });
}

function shortText(value, length = 240) {
    return typeof value === "string" ? value.trim().slice(0, length) : "";
}

function readRestartBookmarks(value) {
    if (!Array.isArray(value)) return [];
    return value.flatMap(row => {
        if (!row || !shortText(row.text)) return [];
        if (row.kind === "todo" && isTodoId(row.id)) return [{ kind: row.kind, id: row.id, action: "", text: shortText(row.text) }];
        if (row.kind === "system" && /^\d{1,20}$/.test(row.id) && shortText(row.action, 500)) {
            return [{ kind: row.kind, id: row.id, action: shortText(row.action, 500), text: shortText(row.text) }];
        }
        return [];
    });
}

function bookmarkTarget(system = state.sessionSystem, task = state.sessionTodo) {
    if (system) return { kind: "system", id: system.id, action: system.action };
    return task ? { kind: "todo", id: task.id, action: "" } : null;
}

function sameBookmark(first, second) {
    return first.kind === second.kind && first.id === second.id && first.action === second.action;
}

function findRestartBookmark(target) {
    return target ? state.restartBookmarks.find(item => sameBookmark(item, target))?.text ?? "" : "";
}

export function systemRestartBookmark(id, action) {
    return findRestartBookmark({ kind: "system", id, action });
}

function prepareFocusFollowup(openedAt) {
    if (!isFocusPage) return;
    const target = bookmarkTarget();
    const ids = state.parkingRefs.filter(item => item.openedAt === openedAt).map(item => item.id);
    focusFollowup = target || ids.length ? { target, ids, openedAt, hadThoughts: ids.length > 0 } : null;
}

function bindFocusFollowup() {
    const get = id => document.getElementById(id);
    const bookmark = get("focusBookmarkText");
    const list = get("focusThoughtReviewList");

    get("openFocusFollowup").addEventListener("click", openFocusFollowup);
    get("focusBookmarkForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const target = focusFollowup?.target;
        if (!target) return;
        const text = shortText(bookmark.value);
        await updateFocusDraft(() => {
            if (focusFollowup?.target !== target) return false;
            const exists = target.kind === "todo" ? state.todoTasks.some(item => item.id === target.id)
                : readBuilderSystems().some(item => item.id === target.id);
            if (!exists) {
                get("focusBookmarkFeedback").textContent = "This task is no longer available.";
                return false;
            }
            state.restartBookmarks = state.restartBookmarks.filter(item => !sameBookmark(item, target));
            if (text) state.restartBookmarks.push({ ...target, text });
            get("focusBookmarkFeedback").textContent = text ? "Restart bookmark saved." : "Restart bookmark cleared.";
        });
    });
    list.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-thought-action]");
        const review = focusFollowup;
        if (!button || !review) return;
        const { thoughtId, thoughtAction } = button.dataset;
        const feedback = get("focusThoughtFeedback");
        await updateFocusDraft(() => {
            if (review !== focusFollowup || !review.ids.includes(thoughtId)) return false;
            const ref = state.parkingRefs.find(item => item.id === thoughtId && item.openedAt === review.openedAt);
            const section = ref && findThoughtSection(ref.section);
            if (!section) {
                feedback.textContent = "That thought is no longer in the Parking Lot.";
                return false;
            }
            if (thoughtAction === "todo") {
                if (state.todoTasks.length >= 50 && !state.todoTasks.some(task => task.text === ref.text)) {
                    feedback.textContent = "To-Do Tasks is full. Make space and try again.";
                    return false;
                }
                if (!state.todoTasks.some(task => task.text === ref.text)) state.todoTasks.unshift({ id: crypto.randomUUID(), text: ref.text, done: false });
            }
            const index = section.items.indexOf(ref.text);
            if (thoughtAction === "keep") {
                if (index < 0) section.items.unshift(ref.text);
                if (section.id === "thoughts") section.items.splice(5);
                ref.openedAt = null;
            } else {
                if (index >= 0) section.items.splice(index, 1);
                state.parkingRefs = state.parkingRefs.filter(item => item.id !== thoughtId);
            }
            review.ids = review.ids.filter(id => id !== thoughtId);
            feedback.textContent = { keep: "Kept in the Parking Lot.", todo: "Added to To-Do Tasks.", dismiss: "Thought dismissed." }[thoughtAction];
        });
        renderThoughtReview();
    });
}

function openFocusFollowup() {
    if (!focusFollowup || state.sessionState !== "idle") return;
    document.getElementById("focusBookmarkForm").hidden = !focusFollowup.target;
    document.getElementById("focusBookmarkText").value = findRestartBookmark(focusFollowup.target);
    document.getElementById("focusBookmarkFeedback").textContent = "";
    document.getElementById("focusThoughtFeedback").textContent = "";
    renderThoughtReview();
    document.getElementById("focusFollowupDialog").showModal();
}

function renderThoughtReview() {
    const list = document.getElementById("focusThoughtReviewList");
    const refs = state.parkingRefs.filter(item => focusFollowup?.ids.includes(item.id)
        && item.openedAt === focusFollowup.openedAt && findThoughtSection(item.section));
    document.getElementById("focusThoughtReview").hidden = !focusFollowup?.hadThoughts;
    list.replaceChildren();
    for (const ref of refs) {
        const row = document.createElement("li");
        const actions = document.createElement("div");
        actions.className = "parking-lot-item-actions";
        for (const [action, label] of [["todo", "Make To-Do"], ["keep", "Keep for later"], ["dismiss", "Dismiss"]]) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "text-action";
            button.dataset.thoughtAction = action;
            button.dataset.thoughtId = ref.id;
            button.textContent = label;
            actions.append(button);
        }
        row.append(ref.text, actions);
        list.append(row);
    }
}

function renderFocusProgress() {
    const today = localDay();
    renderedFocusDay = today;
    const get = id => document.getElementById(id);
    const streak = streakForToday(state.dailyStreak, today);
    const count = streak?.count ?? 0;
    const freezes = streak?.freezes ?? 2;
    const flame = !count ? "out" : streak.frozen ? "frozen" : "lit";
    get("dailyStreak").dataset.flame = flame;
    get("streakCount").textContent = `${count} ${count === 1 ? "day" : "days"}`;
    get("streakDetail").textContent = `${freezes} ${freezes === 1 ? "freeze" : "freezes"} · ${flame === "frozen" ? "Protected" : `Flame ${flame}`}`;

    const bookmark = findRestartBookmark(bookmarkTarget());
    get("focusBookmark").hidden = !bookmark;
    get("focusBookmark").textContent = bookmark ? `Pick up here: ${bookmark}` : "";
    get("focusAdvice").hidden = !state.focusAdvice;
    get("focusAdviceText").textContent = state.focusAdvice;
    const idle = state.sessionState === "idle";
    const last = lastFocusActivity();
    const hideReturn = !idle || !last || localDay(last) > today - 3 || state.dismissedReturnAt === last;
    get("focusReturn").hidden = hideReturn;
    get("homeReturn").hidden = hideReturn;
    const nextTask = state.todoTasks.find(item => !item.done);
    for (const button of [get("returnTask"), get("homeReturnTask")]) {
        button.hidden = !nextTask;
        button.dataset.taskId = nextTask?.id ?? "";
        button.textContent = nextTask ? `Start: ${nextTask.text}` : "";
    }
    get("focusFollowup").hidden = !idle || !focusFollowup || !(focusFollowup.target || focusFollowup.ids.length);
    completionPopup.querySelector("[data-success-followup]").hidden = get("focusFollowup").hidden;
    get("openFocusFollowup").textContent = focusFollowup?.target && focusFollowup.ids.length ? "Review parked thoughts and next step"
        : focusFollowup?.target ? "Save a restart bookmark" : "Review parked thoughts";
    if (get("focusFollowupDialog").open) renderThoughtReview();
    if (state.activeTab === "home" && get("studyRecap").open) renderStudyRecap();
}

function lastFocusActivity() {
    return state.lastFocusAt ?? state.sessionHistory.find(entry => entry.result === "completed" || entry.result === "failed")?.endedAt ?? null;
}

function renderStudyRecap() {
    const recap = studyRecap(state.sessionHistory, localDay());
    const content = document.getElementById("studyRecapContent");
    const summary = document.createElement("p");
    summary.textContent = recap.total ? `${recap.completed} of ${recap.total} kept sessions completed this week (Monday to Sunday).`
        : "Keep a Focus, To-Do, or System session this week to see your recap.";
    content.replaceChildren(summary);
    if (!recap.total) return;
    for (const [index, title] of ["Planned session length", "Start time", "Starting tool"].entries()) {
        const heading = document.createElement("h3");
        heading.textContent = title;
        const list = document.createElement("ul");
        for (const { label, completed, total } of recap.groups[index]) {
            const row = document.createElement("li");
            row.textContent = `${label} · ${completed}/${total} completed (${Math.round(completed / total * 100)}%)${total < 3 ? " · small sample" : ""}`;
            list.append(row);
        }
        content.append(heading, list);
    }
}

function bindTogether() {
    const get = id => document.getElementById(id);
    const dialog = get("togetherDialog");
    const form = get("togetherForm");
    const invite = get("togetherInvite");
    const feedback = get("togetherFeedback");
    const link = get("togetherLink");
    get("joinTogether").addEventListener("click", () => {
        const shared = readSharedStart(location.hash);
        if (shared) withSessionLock(() => {
            if (canUseStorage) refreshSharedSession();
            beginSession(null, null, shared);
        });
    });
    get("togetherComplete").addEventListener("click", () => reviewOutcome("completed"));
    get("togetherDistracted").addEventListener("click", markDistracted);
    get("togetherBreak").addEventListener("click", takeBreak);
    get("togetherFail").addEventListener("click", () => reviewOutcome("failed"));
    get("openTogether").addEventListener("click", () => {
        const soon = new Date(Date.now() + 120_000);
        soon.setSeconds(0, 0);
        get("togetherStart").value = new Date(soon.getTime() - soon.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
        get("togetherCountdown").hidden = true;
        form.hidden = false;
        invite.hidden = true;
        feedback.textContent = "";
        dialog.showModal();
    });
    form.addEventListener("submit", event => {
        event.preventDefault();
        const start = new Date(get("togetherStart").value).getTime();
        if (!Number.isFinite(start) || start <= Date.now()) {
            feedback.textContent = "Pick a start time in the future.";
            return;
        }
        const fields = new URLSearchParams({ start: String(start), minutes: get("togetherMinutes").value });
        const task = shortText(get("togetherTask").value, 120);
        if (task) fields.set("task", task);
        const url = new URL("friction_html.html", location.href);
        url.hash = `together?${fields}`;
        link.value = url.href;
        get("openTogetherInvite").href = url.href;
        invite.hidden = false;
        const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
        const message = task ? "Anyone with the link can read the task label." : "Your shared start link is ready.";
        feedback.textContent = local ? `${message} Use the hosted Friction site to make a link for another device.` : message;
    });
    get("copyTogether").addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(link.value);
            feedback.textContent = "Link copied.";
        } catch {
            link.focus();
            link.select();
            feedback.textContent = "Copy the selected link to share it.";
        }
    });
    dialog.addEventListener("close", () => {
        if (location.hash.startsWith("#together?")) history.replaceState(null, "", "#focus-session");
    });
}

function openSharedStart() {
    const dialog = document.getElementById("togetherDialog");
    document.getElementById("togetherForm").hidden = true;
    document.getElementById("togetherInvite").hidden = true;
    document.getElementById("togetherCountdown").hidden = false;
    document.getElementById("togetherFeedback").textContent = "";
    drawSharedStart();
    if (!dialog.open) dialog.showModal();
}

function drawSharedStart() {
    const shared = readSharedStart(location.hash);
    const details = document.getElementById("togetherDetails");
    const clock = document.getElementById("togetherClock");
    const status = document.getElementById("togetherStatus");
    const join = document.getElementById("joinTogether");
    const controls = document.getElementById("togetherControls");
    if (!shared) {
        join.hidden = true;
        controls.hidden = true;
        details.textContent = "";
        clock.textContent = "";
        status.textContent = "This shared start link is invalid.";
        return;
    }
    const now = Date.now();
    const waiting = now < shared.start;
    const end = waiting ? shared.start : shared.start + shared.minutes * 60_000;
    const left = Math.max(0, Math.ceil((end - now) / 1000));
    const idle = state.sessionState === "idle";
    const joined = !idle && shared.start === state.sessionShared?.start && shared.minutes === state.sessionShared.minutes;
    join.hidden = !idle || waiting || !left;
    controls.hidden = !joined;
    if (joined) {
        const time = state.sessionState === "awaiting-result" ? 0 : state.timeLeft;
        const format = `${Math.floor(time / 60)}:${String(time % 60).padStart(2, "0")}`;
        const distractions = `${state.currentDistractionCount} distraction${state.currentDistractionCount === 1 ? "" : "s"}`;
        const breaks = `${state.currentBreakCount} break${state.currentBreakCount === 1 ? "" : "s"}`;
        document.getElementById("togetherPersonal").textContent = `Your session: ${format}${state.sessionState === "paused" ? " · Paused" : ""} · ${distractions} · ${breaks}`;
        document.getElementById("togetherDistracted").disabled = elements.distractedBtn.disabled;
        const breakButton = document.getElementById("togetherBreak");
        breakButton.disabled = elements.breakBtn.disabled;
        breakButton.textContent = elements.breakBtn.textContent;
    }
    details.textContent = `${shared.minutes} minutes · ${new Date(shared.start).toLocaleString()}${shared.task ? ` · ${shared.task}` : ""}`;
    clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    const message = waiting ? "Until the shared start" : left
        ? (!idle && !joined ? "Finish your other Focus session before joining." : "Shared work time remaining")
        : "This shared countdown has ended.";
    if (status.textContent !== message) status.textContent = message;
}

function backupAppSnapshot(source) {
    const data = Object.fromEntries(Object.keys(defaultState).map(key => [key, source[key]]));
    if (data.sessionState !== "idle") {
        if (data.sessionBaseline) Object.assign(data, data.sessionBaseline);
        else {
            data.totalDistractionCount = Math.max(0, data.totalDistractionCount - data.currentDistractionCount);
            data.totalBreakCount = Math.max(0, data.totalBreakCount - data.currentBreakCount);
        }
        data.focusAdvice = "";
        data.startTool = null;
    }
    return {
        ...data, activeTab: "home", sessionState: "idle", restoredAt: null,
        sessionBaseline: null, sessionOpenedAt: null, sessionShared: null, timerStartedAt: null, timerEndsAt: null, startHour: null,
        currentDistractionCount: 0, currentBreakCount: 0, systemTask: "", sessionSystem: null, sessionTodo: null,
        resumeEnvironmentAfterBreak: false, timeLeft: data.sessionDuration * 60,
        focusEnvironment: { ...data.focusEnvironment, isPlaying: false }
    };
}

function downloadFrictionBackup() {
    const app = backupAppSnapshot(canUseStorage ? loadState() : state);
    const builder = sanitizeSystemStore(JSON.parse(localStorage.getItem(SYSTEM_BUILDER_STORAGE_KEY) ?? "{}"));
    const friendNote = localStorage.getItem(FRIEND_NOTE_KEY)?.slice(0, 4000) ?? "";
    const data = { format: "friction-backup", version: 1, exportedAt: Date.now(), app, builder, friendNote };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `friction-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function readFrictionBackup(raw) {
    const record = value => value && typeof value === "object" && !Array.isArray(value);
    if (!record(raw) || raw.format !== "friction-backup" || raw.version !== 1 || !validTimestamp(raw.exportedAt)) {
        throw new Error("Choose a supported Friction backup file.");
    }
    const { app, builder, friendNote } = raw;
    const requiredLists = ["todoTasks", "sessionHistory", "parkingLot", "parkingSections", "parkingRefs", "restartBookmarks"];
    if (!record(app) || !record(builder) || !record(app.settings) || !record(app.focusEnvironment)
        || !record(app.adaptiveProfile) || typeof friendNote !== "string" || friendNote.length > 4000
        || !requiredLists.every(key => Array.isArray(app[key])) || !Array.isArray(builder.systems)
        || !builder.systems.every(system => record(system) && typeof system.id === "string" && /^\d{1,20}$/.test(system.id))) {
        throw new Error("This backup is missing valid Friction data.");
    }
    const sanitized = backupAppSnapshot(sanitizeState(app));
    const systems = sanitizeSystemStore(builder);
    if (requiredLists.some(key => sanitized[key].length !== app[key].length) || systems.systems.length !== builder.systems.length
        || new Set(builder.systems.map(system => system.id)).size !== builder.systems.length) {
        throw new Error("This backup contains invalid or duplicate records. Your current data has not changed.");
    }
    return { app: sanitized, builder: systems, friendNote };
}

function bindBackup() {
    const get = id => document.getElementById(id);
    const dialog = get("restoreDialog");
    const confirm = get("restoreFriction");
    let pending;
    let selection = 0;
    function download(feedback) {
        return withSessionLock(() => {
            try {
                downloadFrictionBackup();
                feedback.textContent = "Backup download started.";
            } catch {
                feedback.textContent = "The backup could not be read from this browser.";
            }
        });
    }
    get("exportFriction").addEventListener("click", () => download(get("backupFeedback")));
    get("chooseFrictionBackup")?.addEventListener("click", () => get("importFriction").click());
    get("exportBeforeRestore").addEventListener("click", () => download(get("restoreFeedback")));
    get("exportBeforeReset").addEventListener("click", () => download(get("resetBackupFeedback")));
    get("importFriction").addEventListener("change", async (event) => {
        const id = ++selection;
        const file = event.target.files[0];
        event.target.value = "";
        if (!file) return;
        const feedback = get("backupFeedback");
        pending = null;
        feedback.textContent = "";
        try {
            if (file.size > 24_000_000) throw new Error("This file is too large to restore in browser storage.");
            const backup = readFrictionBackup(JSON.parse(await file.text()));
            if (id !== selection) return;
            pending = backup;
            const counts = [[backup.app.todoTasks.length, "To-Do task"], [backup.builder.systems.length, "system"], [backup.app.sessionHistory.length, "session"]];
            const items = counts.map(([count, label]) => `${count} ${label}${count === 1 ? "" : "s"}`).join(", ");
            get("restoreSummary").textContent = `${items}, settings, progress, and ${backup.friendNote ? "a friend note" : "no friend note"}.`;
            get("restoreFeedback").textContent = "";
            confirm.disabled = false;
            if (!dialog.open) dialog.showModal();
        } catch (error) {
            if (id === selection) feedback.textContent = error instanceof SyntaxError ? "This is not a valid Friction JSON backup." : error.message;
        }
    });
    dialog.addEventListener("close", () => { pending = null; });
    confirm.addEventListener("click", async () => {
        if (!pending) return;
        const backup = pending;
        confirm.disabled = true;
        try {
            await withSessionLock(() => {
                if (pending !== backup) return;
                if (state.sessionState !== "idle" || loadState().sessionState !== "idle") throw new Error("Finish the active Focus session before restoring a backup.");
                const app = { ...backup.app, restoredAt: crypto.randomUUID() };
                replaceBackupRecords(localStorage, [
                    [FRIEND_NOTE_KEY, backup.friendNote || null],
                    [SYSTEM_BUILDER_STORAGE_KEY, JSON.stringify(backup.builder)],
                    [STORAGE_KEY, JSON.stringify(app)]
                ]);
                history.replaceState(null, "", location.pathname + location.search);
                location.reload();
            });
        } catch (error) {
            get("restoreFeedback").textContent = error.message;
            confirm.disabled = false;
        }
    });
}

function todoAction(task, action, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = action === "dismiss" ? "text-action parking-dismiss" : "text-action";
    button.dataset.parkingAction = action;
    button.dataset.todoId = task.id;
    button.textContent = label;
    return button;
}

function getSessionStatusLabel() {
    if (state.sessionState === "running") {
        return "Running";
    }

    if (state.sessionState === "awaiting-result") {
        return "Awaiting Result";
    }

    if (state.sessionState === "paused") {
        return "Paused";
    }

    return "Ready";
}

function getTimerNote() {
    if (state.sessionState === "running") {
        return "Timer is live. You can still mark a break or end the session early.";
    }

    if (state.sessionState === "awaiting-result") {
        return "Timer finished. Record the result to update your streak and pet.";
    }

    if (state.sessionState === "paused") {
        const descriptor = getCurrentEnvironmentDescriptor();
        return descriptor.provider === "spotify"
            ? "Timer paused. The Spotify player returns when you resume."
            : descriptor.provider === "youtube"
                ? "Timer paused. Pause YouTube separately if it is playing."
            : "Timer and study audio are paused. Press Resume when you are ready.";
    }

    return "Start a focus block and let the clock run while you work.";
}

function getWelcomeMessage() {
    if (state.sessionState === "running") {
        return "You are in the middle of a focus session. Keep the noise down and protect the streak.";
    }

    if (state.sessionState === "paused") {
        return "Your focus session is paused. Resume when you are ready to keep going.";
    }

    if (state.weeklyCompleted >= state.nextPetRewardThreshold - 1) {
        return "You are close to the next pet milestone. One more strong session could do it.";
    }

    return "Start your next session, check your weekly stats, and keep an eye on your pet's progress.";
}

function getHeroPurpose() {
    if (state.settings.showHints) {
        return "Start a focus session or work through a plan one step at a time. Friction adjusts your session length and tracks the progress that helps your pet grow.";
    }

    return "Use a focus timer, track your sessions, and build plans you can return to.";
}

function getPetAppearance() {
    return CONFIG.petAppearances[state.settings.petAppearance] || CONFIG.petAppearances.dragon;
}

function getPetMood() {
    const isSad = state.petStressed && state.petLevel <= 3;
    return { key: isSad ? "sad" : "steady", label: isSad ? "Stressed" : "", isSad };
}

function getPetPenaltyNote() {
    const distractions = Math.max(CONFIG.petSadDistractionThreshold - state.petStressDistractions, 0);
    const failures = Math.max(CONFIG.petSadFailureThreshold - state.petStressFailures, 0);
    const consequence = state.petLevel > 3 || (state.petStressed && state.petLevel > 1)
        ? `drops to Level ${state.petLevel - 1} in its normal form`
        : state.petStressed ? "stays in its stressed Baby form" : "enters its stressed form";
    return `After ${distractions} more distraction${distractions === 1 ? "" : "s"} or ${failures} more failed session${failures === 1 ? "" : "s"} from kept sessions, your pet ${consequence}.`;
}

function getPetStageFromLevel(levelNumber) {
    const key = petStage(levelNumber);
    const appearance = getPetAppearance();
    const label = key === "full" ? "Full Potential" : key[0].toUpperCase() + key.slice(1);
    const customTitle = appearance.stageTitles?.[key];
    return {
        key,
        displayName: customTitle ?? `${appearance.emoji} ${label}`,
        title: customTitle ?? `${label} ${appearance.emoji}`
    };
}

function renderPetLevelCards() {
    const petAppearance = getPetAppearance();
    const petMood = getPetMood();
    const currentStage = getPetStageFromLevel(state.petLevel);
    const cardMarkup = [
        { key: "baby", label: "Level 1", title: `Baby ${petAppearance.emoji}`, body: "The first tiny version of your focus buddy. It appears when the habit is just getting started." },
        { key: "teen", label: "Level 2", title: `Teen ${petAppearance.emoji}`, body: "A scrappier middle stage that shows your rhythm is getting more reliable." },
        { key: "adult", label: "Level 3", title: `Adult ${petAppearance.emoji}`, body: "A full-grown companion that reflects stronger consistency and calmer sessions." },
        { key: "evolved", label: "Level 4", title: `Evolved ${petAppearance.emoji}`, body: "Keep 10 clean completions over at least five different days." },
        { key: "full", label: "Level 5", title: `Full Potential ${petAppearance.emoji}`, body: "Keep 20 clean completions over at least ten different days." }
    ].map(entry => `
        <article class="level-card wobble-md ${currentStage.key === entry.key && !petMood.isSad ? "is-current" : ""}">
            <div class="level-card-head">
                <div class="level-sketch" data-pet="${state.settings.petAppearance}">${petArtwork(state.settings.petAppearance, entry.key)}</div>
                <div>
                    <span class="mini-label">${entry.label}</span>
                    <strong>${petAppearance.stageTitles?.[entry.key] ?? entry.title}</strong>
                </div>
            </div>
            <p>${entry.body}</p>
        </article>
    `).join("");

    const moodCardMarkup = state.petLevel <= 3 ? `
        <article class="level-card stress-form-card ${petMood.isSad ? "is-current" : "is-locked"} wobble-md">
            <div class="level-card-head">
                <div class="level-sketch" data-pet="${state.settings.petAppearance}">${petArtwork(state.settings.petAppearance, currentStage.key, "sad")}</div>
                <div>
                    <span class="mini-label">${petMood.isSad ? "Stress Form Active" : "Stress Form"}</span>
                    <strong>Stressed ${currentStage.title}</strong>
                </div>
            </div>
            <p>Keep a clean completion to return to the normal form at this level.</p>
        </article>
    ` : "";

    elements.petLevels.innerHTML = `${cardMarkup}${moodCardMarkup}`;
}

function renderTrackOptions(environmentKey) {
    return (CONFIG.builtInEnvironmentTracks[environmentKey] || []).map((track) => {
        const isActive = state.focusEnvironment.selected === environmentKey && state.focusEnvironment.selectedTrackId === track.id;
        return `<option value="${track.id}" ${isActive ? "selected" : ""}>${track.label}</option>`;
    }).join("");
}

function getEnvironmentLabel(environmentKey) {
    const labels = {
        nature: "Nature",
        noise: "Noise",
        handpan: "Handpan",
        custom: "Custom Link"
    };

    return labels[environmentKey] || "None selected";
}

function getDefaultTrackIdForEnvironment(environmentKey) {
    const tracks = CONFIG.builtInEnvironmentTracks[environmentKey] || [];
    return tracks[0]?.id || "";
}

function getSelectedBuiltInTrack() {
    const environmentKey = state.focusEnvironment.selected === "custom"
        ? "nature"
        : state.focusEnvironment.selected;
    const tracks = CONFIG.builtInEnvironmentTracks[environmentKey] || [];
    return tracks.find((track) => track.id === state.focusEnvironment.selectedTrackId) || tracks[0] || null;
}

function getCurrentEnvironmentDescriptor() {
    const { selected, customLink, isPlaying } = state.focusEnvironment;
    const base = { provider: "none", embedUrl: "about:blank", canPause: false, canAdjustVolume: false };
    if (selected === "custom") {
        const link = parseStudyLink(customLink);
        if (link?.provider === "spotify") {
            const paused = state.sessionState === "paused";
            const caption = paused
                ? "Resume the Focus timer to restore the Spotify player."
                : "Use Spotify’s player controls. If only previews are available, open Spotify and sign in there.";
            return {
                ...base, environmentLabel: "Custom Link", trackLabel: "Spotify Playlist", title: "Spotify Playlist",
                provider: "spotify", typeLabel: "Spotify embed", shell: "spotify-playlist", caption,
                embedUrl: paused ? "about:blank" : `https://open.spotify.com/embed/playlist/${link.id}`
            };
        }
        if (link?.provider === "youtube") {
            const provider = link.music ? "YouTube Music" : "YouTube";
            const curated = curatedYouTubePlayback(link);
            const title = curated ? "BBC Earth · Animal ASMR" : `${provider} ${link.type}`;
            const caption = curated ? "This curated Nature playlist plays on its original YouTube channel."
                : "Friction checks for YouTube’s Music category before opening this link on YouTube.";
            return {
                ...base, provider: "youtube", environmentLabel: "Custom Link", trackLabel: title, title,
                typeLabel: "Plays on YouTube", shell: "external-media", caption
            };
        }
        const caption = "Save a shareable Spotify playlist or a YouTube music link.";
        return {
            ...base, environmentLabel: "Custom Link", trackLabel: "No custom source", title: "Custom study media",
            typeLabel: "No media loaded", shell: "empty", caption
        };
    }
    const track = getSelectedBuiltInTrack();
    return {
        ...base, provider: "local", isGenerated: true, canPause: isPlaying, canAdjustVolume: true,
        environmentLabel: getEnvironmentLabel(selected), trackLabel: track.label, title: track.label,
        caption: "This sound is generated in Friction.", typeLabel: "Built-in audio", shell: "generated"
    };
}

function getSavedCustomSourceLabel() {
    const link = parseStudyLink(state.focusEnvironment.customLink);
    if (!link) return "No media loaded";
    if (link.provider === "spotify") return "Spotify playlist";
    return `${link.music ? "YouTube Music" : "YouTube"} ${link.type}`;
}

function updateOutput(message) {
    if (elements.output) elements.output.textContent = message;
}

function sanitizeCustomMediaLink(rawUrl) {
    return parseStudyLink(rawUrl)?.url || "";
}

function saveAndRender() {
    persistState();
    render();
    scheduleLocalSave();
}

function detectStorageAvailability() {
    try {
        const probeKey = "__friction_probe__";
        window.localStorage.setItem(probeKey, "1");
        window.localStorage.removeItem(probeKey);
        return true;
    } catch (error) {
        console.warn("Local storage is unavailable in this browser context.", error);
        return false;
    }
}

function showStorageWarning() {
    const notice = elements.storageToast || document.getElementById("storageNotice");
    if (notice) notice.hidden = false;
}

function initializeLocalStorageMode() {
    elements.appShell.hidden = false;
    const startup = document.getElementById("appStartup");
    if (startup) startup.hidden = true;
    elements.signOutBtn.disabled = !canUseStorage;
    elements.authUserLabel.textContent = canUseStorage ? "This Browser" : "Temporary Tab";
    elements.syncStatusLabel.textContent = canUseStorage
        ? "Progress saves on this browser, without a login. Anyone using this browser profile can see it."
        : "Local saving is blocked, so progress may disappear when this tab closes.";
    render();
}

function scheduleLocalSave() {
    // Kept as a no-op so older event handlers can keep using saveAndRender().
}

function recordLocalSession({ result, durationMinutes, distractions, breaks, system, task, startHour, startTool }) {
    const endedAt = Date.now();
    const entry = { result, endedAt, endedDay: localDay(endedAt), minutes: durationMinutes, distractions, breaks, type: sessionType(system, task), startTool };
    if (startHour !== null) entry.startHour = startHour;
    if (task) {
        entry.task = task;
        if (result === "completed") {
            const source = state.todoTasks.find(item => item.id === task.id);
            entry.taskCredit = source ? "credited" : "unavailable";
            if (source) source.done = true;
        }
    }
    if (system) {
        entry.system = system;
        if (system.core && result === "completed") {
            entry.systemCredit = "pending";
            entry.creditId = crypto.randomUUID();
        }
    }
    state.sessionHistory.unshift(entry);
    return entry;
}

// Write the session first. If the checklist write fails, retry the pending credit on reopening Friction.
function syncSystemSessionCredit(currentEntry) {
    if (!canUseStorage) return null;
    const pending = state.sessionHistory.filter(entry => entry.systemCredit === "pending");
    if (!pending.length && !currentEntry?.system) return null;
    try {
        const builder = JSON.parse(localStorage.getItem(SYSTEM_BUILDER_STORAGE_KEY) || "{}");
        const systems = Array.isArray(builder?.systems) ? builder.systems : [];
        const pendingIds = new Set(pending.map(entry => entry.creditId));
        let changed = false;
        const resolutions = pending.map(entry => {
            const { id, action, cycle } = entry.system;
            const system = systems.find(item => String(item?.id) === id);
            if (!system) return { credit: "unavailable" };
            const receipts = readCreditReceipts(system);
            if (Object.hasOwn(receipts, entry.creditId)) {
                return { credit: "credited", finished: receipts[entry.creditId] };
            }
            const history = readSystemStatusHistory(system);
            if (getSystemStatus(system, history) !== "in-progress"
                || (cycle !== undefined && (history[0]?.at ?? 0) !== cycle)) return { credit: "unavailable" };
            const { actions, completed } = getSystemChecklist(system);
            if (!actions.includes(action)) return { credit: "unavailable" };

            system.completedActions = completed.includes(action) ? completed : [...completed, action];
            system.updatedAt = Date.now();
            const finished = finishSystemIfReady(system);
            // Keep receipts for entries still pending in Focus storage, including this write.
            system.creditReceipts = Object.fromEntries(Object.entries(receipts).filter(([id]) => pendingIds.has(id)));
            system.creditReceipts[entry.creditId] = finished;
            changed = true;
            return { credit: "credited", finished };
        });
        if (changed) localStorage.setItem(SYSTEM_BUILDER_STORAGE_KEY, JSON.stringify(builder));
        if (pending.length) {
            applyFinishedTodoSystems(state.todoTasks, systems);
            pending.forEach((entry, index) => {
                const { credit, finished } = resolutions[index];
                entry.systemCredit = credit;
                if (finished) entry.systemFinished = true;
                delete entry.creditId;
            });
            persistState();
            if (changed) window.dispatchEvent(new Event("friction-system-checklist-updated"));
            if (isFocusPage) renderSessionHistory();
        }
        const currentSystem = systems.find(item => String(item?.id) === currentEntry?.system?.id);
        return currentSystem ? getSystemChecklist(currentSystem) : null;
    } catch (error) {
        console.warn("Unable to update the System Builder checklist.", error);
        showStorageWarning();
        return null;
    }
}

function showSessionCompletion(entry, checklist, temporary) {
    const title = entry.systemFinished ? "System completed!" : "Nice work, session completed!";
    let detail = temporary ? "Saved for this tab." : "Saved in Previous Sessions.";
    if (entry.system) {
        detail = `${entry.system.name} · ${entry.system.action}`;
        if (entry.systemCredit === "pending") detail += " · Checklist update pending";
        else if (entry.systemCredit === "unavailable") detail += " · Checklist credit unavailable";
        else if (checklist) detail += ` · ${checklist.completed.length} of ${checklist.actions.length} actions done`;
    }
    if (entry.task) {
        detail = `${entry.task.text} · ${entry.taskCredit === "credited" ? "Task marked done" : "Task no longer available"}`;
        if (temporary) detail += " · This tab only";
    }
    completionPopup.querySelector("[data-success-title]").textContent = title;
    completionPopup.querySelector("[data-success-detail]").textContent = detail;
    const link = completionPopup.querySelector("[data-success-review]");
    link.hidden = !entry.systemFinished;
    if (entry.systemFinished) link.href = isFocusPage ? `#review-${entry.system.id}` : `friction_html.html#review-${entry.system.id}`;
    completionPopup.hidden = false;
    completionAnnouncement.textContent = `${title} ${detail}`;
}

export function dismissCompletion() {
    completionPopup.hidden = true;
    completionAnnouncement.textContent = "";
}

function signOutUser() {
    if (!canUseStorage) {
        showStorageWarning();
        return;
    }

    clearResetDataConfirmation();
    elements.resetDataDialog.showModal();
    elements.resetDataInput.focus();
}

function updateResetDataConfirmation() {
    elements.confirmResetDataBtn.disabled = elements.resetDataInput.value !== "CLEAR";
}

function clearResetDataConfirmation() {
    document.getElementById("resetBackupFeedback").textContent = "";
    elements.resetDataInput.value = "";
    elements.confirmResetDataBtn.disabled = true;
}

function closeResetDataDialog() {
    elements.resetDataDialog.close();
}

async function confirmLocalDataReset() {
    if (elements.resetDataInput.value !== "CLEAR") {
        updateOutput("Local data reset canceled. Nothing was deleted.");
        updateResetDataConfirmation();
        return;
    }

    elements.confirmResetDataBtn.disabled = true;
    const clear = () => {
        window.localStorage.removeItem(GUIDE_KEY);
        window.localStorage.removeItem(FRIEND_NOTE_KEY);
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem(SYSTEM_BUILDER_STORAGE_KEY);
    };
    try {
        if (navigator.locks) await navigator.locks.request(SYSTEM_BUILDER_STORAGE_KEY, clear);
        else clear();
        window.location.reload();
    } catch {
        showStorageWarning();
        updateResetDataConfirmation();
    }
}

function getSessionSnapshot(result) {
    return {
        result,
        system: state.sessionSystem,
        task: state.sessionTodo,
        durationMinutes: state.sessionShared?.minutes ?? state.sessionBaseline?.sessionDuration ?? state.sessionDuration,
        distractions: state.currentDistractionCount,
        breaks: state.currentBreakCount,
        startedAt: state.timerStartedAt ? new Date(state.timerStartedAt).toISOString() : null,
        startHour: state.startHour ?? (state.timerStartedAt ? new Date(state.timerStartedAt).getHours() : null),
        startTool: state.startTool ?? "direct",
        successStreak: state.successStreak,
        failStreak: state.failStreak,
        petLevel: state.petLevel
    };
}

function initializeClock() {
    fetchCurrentTime();
    updateClockDisplay();
    clockTimer = window.setInterval(updateClockDisplay, 1000);
}

async function fetchCurrentTime() {
    try {
        const response = await fetch("https://worldtimeapi.org/api/ip");
        if (!response.ok) {
            throw new Error("Time API failed");
        }
        const data = await response.json();
        const apiTime = data.unixtime ? data.unixtime * 1000 : Date.parse(data.datetime);
        if (Number.isFinite(apiTime)) {
            serverTimeOffsetMs = apiTime - Date.now();
        }
    } catch (error) {
        serverTimeOffsetMs = 0;
        console.warn("Using local clock because current time API was unavailable.", error);
    }
}

function updateClockDisplay() {
    const now = new Date(Date.now() + serverTimeOffsetMs);
    elements.currentDateTime.textContent = now.toLocaleString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit"
    });
    if (location.hash.startsWith("#together?") && document.getElementById("togetherDialog").open) drawSharedStart();
    const today = localDay();
    if (today === renderedFocusDay) return;
    renderFocusProgress();
    reconcileDailyStreak(today);
}

function reconcileDailyStreak(today) {
    if (canUseStorage && streakForToday(state.dailyStreak, today) !== state.dailyStreak) {
        updateFocusDraft(() => streakForToday(state.dailyStreak, today) !== state.dailyStreak);
    }
}

function updateTheme(themeName) {
    state.settings.theme = ["classic", "blueprint", "sunset", "forest", "midnight", "citrus", "white", "black"].includes(themeName) ? themeName : "classic";
    state.settings.paperTint = getThemeDefaultTint(state.settings.theme);
    saveAndRender();
}

function getThemeDefaultTint(themeName) {
    const tints = {
        classic: "#fdfbf7",
        blueprint: "#eef4fb",
        sunset: "#fff3e8",
        forest: "#eef7ef",
        midnight: "#edf1fb",
        citrus: "#fff8ea",
        white: "#ffffff",
        black: "#eef2ff"
    };
    return tints[themeName] || tints.classic;
}

function updatePaperTint(colorValue) {
    state.settings.paperTint = normalizeColorValue(colorValue);
    saveAndRender();
}

function updateBackgroundShape(shapeName) {
    state.settings.backgroundShape = ["doodles", "orbit", "confetti", "calm", "minimal"].includes(shapeName)
        ? shapeName
        : "doodles";
    saveAndRender();
}

function updateMotionBackgroundPreference(isEnabled) {
    state.settings.motionBackground = Boolean(isEnabled);
    saveAndRender();
}

function updateHintsPreference(isEnabled) {
    state.settings.showHints = Boolean(isEnabled);
    saveAndRender();
}

function updatePetAppearance(appearanceKey) {
    state.settings.petAppearance = Object.hasOwn(CONFIG.petAppearances, appearanceKey)
        ? appearanceKey
        : "dragon";
    saveAndRender();
}

function updateSoundMode(soundMode) {
    state.settings.soundMode = ["off", "hum", "pulse", "noise"].includes(soundMode) ? soundMode : "off";
    syncSoundMode();
    saveAndRender();
}

function handleTrackSelection(event) {
    const environmentKey = event.target.id === "natureTrackList"
        ? "nature"
        : event.target.id === "noiseTrackList"
            ? "noise"
            : event.target.id === "handpanTrackList"
                ? "handpan"
                : "";
    if (!environmentKey) {
        return;
    }

    selectBuiltInTrack(environmentKey, event.target.value);
}

function selectBuiltInTrack(environmentKey, trackId) {
    if (!CONFIG.environmentOptions.includes(environmentKey) || environmentKey === "custom") {
        return;
    }

    if (!isTrackIdValidForEnvironment(environmentKey, trackId)) {
        return;
    }

    if (elements.saveCustomLinkBtn.disabled) {
        cancelPendingMediaSave();
        setCustomMediaFeedback("");
    }
    if (state.focusEnvironment.selectedTrackId !== trackId) {
        resumeLocalAudioAfterBreak = false;
        state.resumeEnvironmentAfterBreak = false;
    }
    state.focusEnvironment.selected = environmentKey;
    state.focusEnvironment.selectedTrackId = trackId;
    syncFocusEnvironment();
    saveAndRender();
}

function playEnvironment() {
    if (state.sessionState === "paused" || !getCurrentEnvironmentDescriptor().isGenerated) return;
    state.focusEnvironment.isPlaying = true;
    syncFocusEnvironment();
    saveAndRender();
}

function pauseEnvironment() {
    resumeLocalAudioAfterBreak = false;
    state.focusEnvironment.isPlaying = false;
    state.resumeEnvironmentAfterBreak = false;
    syncFocusEnvironment();
    saveAndRender();
}

function stopStudyAudioForYouTube() {
    if (state.focusEnvironment.isPlaying || state.resumeEnvironmentAfterBreak) {
        pauseEnvironment();
    } else if (getCurrentEnvironmentDescriptor().provider === "spotify") {
        syncFocusEnvironment(true);
    }
}

function updateEnvironmentVolume(volumeValue) {
    state.focusEnvironment.volume = Math.min(100, Math.max(0, Number(volumeValue) || 0));
    updateGeneratedEnvironmentVolume();
    persistState();
    elements.environmentVolumeValue.textContent = `${state.focusEnvironment.volume}%`;
}

async function saveCustomMediaLink() {
    const source = parseStudyLink(elements.customMediaInput.value);
    if (!source) {
        setCustomMediaFeedback("Paste a shareable Spotify playlist or a public YouTube music video or playlist URL.", "error");
        return;
    }
    const requestId = ++mediaSaveRequestId;
    const curated = curatedYouTubePlayback(source);
    elements.saveCustomLinkBtn.disabled = true;
    try {
        if (source.provider === "youtube" && !curated) {
            setCustomMediaFeedback("Checking the Music category with YouTube…");
            await checkYoutubeSource(source);
        }
        if (requestId !== mediaSaveRequestId) return;

        mediaInputEdited = false;
        resumeLocalAudioAfterBreak = false;
        state.focusEnvironment.customLink = source.url;
        state.focusEnvironment.customMediaType = source.provider === "spotify" ? "spotify" : source.type;
        state.focusEnvironment.selected = "custom";
        state.focusEnvironment.isPlaying = false;
        state.resumeEnvironmentAfterBreak = false;
        setCustomMediaFeedback(source.provider === "spotify"
            ? "Spotify playlist saved. Use the Spotify player or open it in Spotify."
            : curated ? "Curated playlist saved. Use Play on YouTube to listen."
                : "Checked and saved. Use Check and open on YouTube to play it.", "success");
        syncFocusEnvironment();
        saveAndRender();
    } catch (error) {
        if (requestId === mediaSaveRequestId) setCustomMediaFeedback(error.message, "error");
    } finally {
        if (requestId === mediaSaveRequestId) elements.saveCustomLinkBtn.disabled = false;
    }
}

async function checkYoutubeSource(source) {
    const params = new URLSearchParams({ id: source.id, type: source.type });
    const response = await fetch(`/api/validate-playlist?${params}`, {
        headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(25_000)
    }).catch(() => { throw new Error("YouTube checking is unavailable. Try again later."); });
    const result = await response.json().catch(() => null);
    if (result?.code === "not_configured") {
        throw new Error("Custom YouTube checks are temporarily unavailable. We’re working to restore them. Try a curated YouTube pick in Music Choices.");
    }
    if (!response.ok || !result?.ok) {
        throw new Error(typeof result?.message === "string"
            ? result.message.slice(0, 200) : "YouTube checking is unavailable. Try again later.");
    }
    const matchingId = source.type === "video" ? result.videoId : result.playlistId;
    if (matchingId !== source.id) throw new Error("YouTube checking returned an invalid result. Try again later.");
}

async function openCustomMediaLink() {
    const source = parseStudyLink(state.focusEnvironment.customLink);
    if (!source) return;
    if (source.provider === "spotify") {
        window.open(source.url, "_blank", "noopener,noreferrer");
        if (state.focusEnvironment.isPlaying || state.resumeEnvironmentAfterBreak) pauseEnvironment();
        return;
    }

    const curated = curatedYouTubePlayback(source);
    if (curated) {
        stopStudyAudioForYouTube();
        window.open(curated, "_blank", "noopener,noreferrer");
        return;
    }

    // Reserve the tab inside the click gesture, then navigate only after the check.
    const playbackTab = window.open("about:blank", "_blank");
    if (!playbackTab) {
        setCustomMediaFeedback("Allow pop-ups for Friction and try opening the YouTube link again.", "error");
        return;
    }
    playbackTab.opener = null;
    playbackTab.document.title = "Checking music link";
    playbackTab.document.body.textContent = "Friction is checking this music link with YouTube.";
    setCustomMediaFeedback("Rechecking this link with YouTube…");
    try {
        await checkYoutubeSource(source);
        if (playbackTab.closed || state.focusEnvironment.customLink !== source.url) {
            playbackTab.close();
            return;
        }
        stopStudyAudioForYouTube();
        playbackTab.location.replace(source.url);
        setCustomMediaFeedback("Checked and opened on YouTube.", "success");
    } catch (error) {
        playbackTab.close();
        setCustomMediaFeedback(error.message, "error");
    }
}

function cancelPendingMediaSave() {
    mediaSaveRequestId += 1;
    elements.saveCustomLinkBtn.disabled = false;
}

function removeCustomMediaLink() {
    cancelPendingMediaSave();
    mediaInputEdited = false;
    state.focusEnvironment.customLink = "";
    state.focusEnvironment.customMediaType = "playlist";
    if (state.focusEnvironment.selected === "custom") {
        state.focusEnvironment.selected = "nature";
        state.focusEnvironment.selectedTrackId = getDefaultTrackIdForEnvironment("nature");
    }
    syncFocusEnvironment();
    setCustomMediaFeedback("Custom link removed.");
    saveAndRender();
}

function setCustomMediaFeedback(message, tone = "") {
    elements.customMediaFeedback.textContent = message;
    elements.customMediaFeedback.dataset.tone = tone;
}

function applyThemeSettings() {
    document.body.classList.remove("theme-blueprint", "theme-sunset", "theme-forest", "theme-midnight", "theme-citrus", "theme-white", "theme-black");
    document.body.classList.remove("shapes-doodles", "shapes-orbit", "shapes-confetti", "shapes-calm", "shapes-minimal");

    if (state.settings.theme === "blueprint") {
        document.body.classList.add("theme-blueprint");
    } else if (state.settings.theme === "sunset") {
        document.body.classList.add("theme-sunset");
    } else if (state.settings.theme === "forest") {
        document.body.classList.add("theme-forest");
    } else if (state.settings.theme === "midnight") {
        document.body.classList.add("theme-midnight");
    } else if (state.settings.theme === "citrus") {
        document.body.classList.add("theme-citrus");
    } else if (state.settings.theme === "white") {
        document.body.classList.add("theme-white");
    } else if (state.settings.theme === "black") {
        document.body.classList.add("theme-black");
    }

    document.body.classList.add(`shapes-${state.settings.backgroundShape}`);
    document.body.classList.toggle("sketch-motion-paused", !state.settings.motionBackground);

    document.body.style.setProperty("--paper-custom", normalizeColorValue(state.settings.paperTint));
    syncSketchBackground();
}

function normalizeColorValue(colorValue) {
    return /^#[0-9a-fA-F]{6}$/.test(colorValue) ? colorValue : "#fdfbf7";
}

function getOrCreateAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
        return null;
    }

    if (!audioContext) {
        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume().catch(() => {
            updateOutput("Audio may need another tap because the browser blocked autoplay.");
        });
    }

    return audioContext;
}

function syncSoundMode() {
    stopBackgroundSound();

    if (quietBreakActive || state.settings.soundMode === "off") {
        return;
    }

    const context = getOrCreateAudioContext();
    if (!context) {
        updateOutput("Background sound is not supported in this browser.");
        return;
    }

    if (state.settings.soundMode === "hum") {
        createHumSound();
    } else if (state.settings.soundMode === "pulse") {
        createPulseSound();
    } else if (state.settings.soundMode === "noise") {
        createNoiseSound();
    }
}

function syncFocusEnvironment(forceReload = false) {
    if (!isFocusPage) return;
    const descriptor = getCurrentEnvironmentDescriptor();
    const embedUrl = quietBreakActive ? "about:blank" : descriptor.embedUrl;
    if (forceReload || lastFocusEmbedUrl !== embedUrl) {
        const frame = elements.focusMediaFrame;
        if (descriptor.provider === "spotify" && embedUrl !== "about:blank") {
            frame.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture");
            frame.setAttribute("allowfullscreen", "");
        } else {
            frame.removeAttribute("allow");
            frame.removeAttribute("allowfullscreen");
        }
        frame.src = embedUrl;
        lastFocusEmbedUrl = embedUrl;
    }
    if (quietBreakActive || !descriptor.isGenerated || !state.focusEnvironment.isPlaying || state.sessionState === "paused") {
        stopGeneratedEnvironment();
    } else if (forceReload || activeGeneratedTrackId !== state.focusEnvironment.selectedTrackId) {
        startGeneratedEnvironment();
    }
}

function initializeSketchBackground() {
    const canvas = elements.sketchFlowCanvas;
    if (!canvas || !("getContext" in canvas)) {
        return;
    }

    sketchFlowContext = canvas.getContext("2d", { alpha: true });
    if (!sketchFlowContext) {
        return;
    }

    window.addEventListener("resize", resizeSketchBackground, { passive: true });
    document.addEventListener("visibilitychange", syncSketchBackground);
    window.addEventListener("mousemove", handleDotFieldMouseMove, { passive: true });
    window.addEventListener("mouseleave", clearDotFieldMouse, { passive: true });
    resizeSketchBackground();
}

function resizeSketchBackground() {
    const canvas = elements.sketchFlowCanvas;
    if (!canvas || !sketchFlowContext) {
        return;
    }

    sketchFlowPixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
    sketchFlowWidth = Math.max(1, window.innerWidth);
    sketchFlowHeight = Math.max(1, window.innerHeight);
    canvas.width = Math.round(sketchFlowWidth * sketchFlowPixelRatio);
    canvas.height = Math.round(sketchFlowHeight * sketchFlowPixelRatio);
    canvas.style.width = `${sketchFlowWidth}px`;
    canvas.style.height = `${sketchFlowHeight}px`;
    buildDotField(sketchFlowWidth, sketchFlowHeight);
    syncSketchBackground();
}

function buildDotField(width, height) {
    const dotRadius = 1.5;
    const dotSpacing = 14;
    const step = dotRadius + dotSpacing;
    const cols = Math.max(1, Math.floor(width / step));
    const rows = Math.max(1, Math.floor(height / step));
    const padX = (width % step) / 2;
    const padY = (height % step) / 2;
    const dots = new Array(cols * rows);
    let index = 0;

    for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
            const ax = padX + col * step + step / 2;
            const ay = padY + row * step + step / 2;
            dots[index] = { ax, ay, sx: ax, sy: ay };
            index += 1;
        }
    }

    dotFieldDots = dots;
}

function handleDotFieldMouseMove(event) {
    dotFieldMouse.x = event.clientX;
    dotFieldMouse.y = event.clientY;
}

function clearDotFieldMouse() {
    dotFieldMouse.x = -9999;
    dotFieldMouse.y = -9999;
}

function updateDotFieldMouseSpeed() {
    const mouse = dotFieldMouse;
    const dx = mouse.prevX - mouse.x;
    const dy = mouse.prevY - mouse.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    mouse.speed += (distance - mouse.speed) * 0.5;
    if (mouse.speed < 0.001) {
        mouse.speed = 0;
    }
    mouse.prevX = mouse.x;
    mouse.prevY = mouse.y;
}

function parseCssColor(colorValue) {
    if (!colorValue) {
        return null;
    }

    const color = colorValue.trim();
    const hexMatch = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hexMatch) {
        const value = hexMatch[1];
        const expanded = value.length === 3
            ? value.split("").map((char) => char + char).join("")
            : value;
        return [
            Number.parseInt(expanded.slice(0, 2), 16),
            Number.parseInt(expanded.slice(2, 4), 16),
            Number.parseInt(expanded.slice(4, 6), 16)
        ];
    }

    const rgbMatch = color.match(/rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)/i);
    if (!rgbMatch) {
        return null;
    }

    return [
        Math.round(Number(rgbMatch[1])),
        Math.round(Number(rgbMatch[2])),
        Math.round(Number(rgbMatch[3]))
    ];
}

function getRelativeLuminance([red, green, blue]) {
    const [r, g, b] = [red, green, blue].map((value) => {
        const channel = Math.min(255, Math.max(0, value)) / 255;
        return channel <= 0.03928
            ? channel / 12.92
            : ((channel + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getColorContrast(firstColor, secondColor) {
    const firstLum = getRelativeLuminance(firstColor);
    const secondLum = getRelativeLuminance(secondColor);
    const light = Math.max(firstLum, secondLum);
    const dark = Math.min(firstLum, secondLum);
    return (light + 0.05) / (dark + 0.05);
}

function rgba(color, alpha) {
    return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
}

function refreshDotFieldPalette() {
    const styles = window.getComputedStyle(document.body);
    const background = parseCssColor(styles.backgroundColor)
        || parseCssColor(styles.getPropertyValue("--paper-custom"))
        || [253, 251, 247];
    const candidates = [
        parseCssColor(styles.getPropertyValue("--blue")),
        parseCssColor(styles.getPropertyValue("--ink")),
        parseCssColor(styles.getPropertyValue("--accent")),
        [255, 255, 255],
        [28, 32, 38]
    ].filter(Boolean);
    const bestCandidate = candidates.reduce((best, candidate) => {
        return getColorContrast(candidate, background) > getColorContrast(best, background) ? candidate : best;
    }, candidates[0]);
    const backgroundIsDark = getRelativeLuminance(background) < 0.56;
    const dotColor = backgroundIsDark || getColorContrast(bestCandidate, background) < 2.2
        ? [255, 255, 255]
        : bestCandidate;
    const glowColor = backgroundIsDark ? [255, 255, 255] : dotColor;

    dotFieldPalette = {
        dotStart: rgba(dotColor, backgroundIsDark ? 0.92 : 0.46),
        dotEnd: rgba(dotColor, backgroundIsDark ? 0.52 : 0.18),
        glowStart: rgba(glowColor, backgroundIsDark ? 0.24 : 0.14),
        glowEnd: rgba(glowColor, 0)
    };
}

function syncSketchBackground() {
    if (!sketchFlowContext) {
        return;
    }

    if (sketchFlowFrame) {
        window.cancelAnimationFrame(sketchFlowFrame);
        sketchFlowFrame = null;
    }

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    refreshDotFieldPalette();
    drawSketchBackground(window.performance.now());
    if (!state.settings.motionBackground || reducedMotion || document.hidden) {
        return;
    }

    sketchFlowLastFrameAt = 0;
    sketchFlowFrame = window.requestAnimationFrame(animateSketchBackground);
}

function animateSketchBackground(time) {
    if (!state.settings.motionBackground || document.hidden) {
        sketchFlowFrame = null;
        return;
    }

    if (time - sketchFlowLastFrameAt >= 84) {
        updateDotFieldMouseSpeed();
        drawSketchBackground(time);
        sketchFlowLastFrameAt = time;
    }

    sketchFlowFrame = window.requestAnimationFrame(animateSketchBackground);
}

function drawSketchBackground(time) {
    if (!sketchFlowContext || !sketchFlowWidth || !sketchFlowHeight) {
        return;
    }

    const context = sketchFlowContext;
    const width = sketchFlowWidth;
    const height = sketchFlowHeight;
    const mouse = dotFieldMouse;
    const cursorRadius = 500;
    const bulgeStrength = 67;
    const dotRadius = 1.5;
    const mouseDistanceX = mouse.x - mouse.prevX;
    const mouseDistanceY = mouse.y - mouse.prevY;
    const hasPointer = mouse.x > -1000;
    const targetEngagement = hasPointer ? Math.min(mouse.speed / 5, 1) : 0;
    dotFieldEngagement += (targetEngagement - dotFieldEngagement) * 0.08;

    context.setTransform(sketchFlowPixelRatio, 0, 0, sketchFlowPixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);

    const gradient = context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, dotFieldPalette.dotStart);
    gradient.addColorStop(1, dotFieldPalette.dotEnd);
    context.fillStyle = gradient;
    context.beginPath();

    for (const dot of dotFieldDots) {
        const dx = mouse.x - dot.ax;
        const dy = mouse.y - dot.ay;
        const distanceSquared = dx * dx + dy * dy;

        if (hasPointer && distanceSquared < cursorRadius * cursorRadius && dotFieldEngagement > 0.01) {
            const distance = Math.sqrt(distanceSquared);
            const falloff = 1 - distance / cursorRadius;
            const push = falloff * falloff * bulgeStrength * dotFieldEngagement;
            const angle = Math.atan2(dy, dx);
            dot.sx += (dot.ax - Math.cos(angle) * push - dot.sx) * 0.15;
            dot.sy += (dot.ay - Math.sin(angle) * push - dot.sy) * 0.15;
        } else {
            dot.sx += (dot.ax - dot.sx) * 0.1;
            dot.sy += (dot.ay - dot.sy) * 0.1;
        }

        context.moveTo(dot.sx + dotRadius, dot.sy);
        context.arc(dot.sx, dot.sy, dotRadius, 0, Math.PI * 2);
    }

    context.fill();

    if (hasPointer && dotFieldEngagement > 0.01) {
        const glow = context.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 160);
        glow.addColorStop(0, dotFieldPalette.glowStart);
        glow.addColorStop(1, dotFieldPalette.glowEnd);
        context.fillStyle = glow;
        context.beginPath();
        context.arc(mouse.x, mouse.y, 160, 0, Math.PI * 2);
        context.fill();
    }
}

function stopBackgroundSound() {
    activeSoundNodes.forEach((node) => {
        try {
            if (node.stop) {
                node.stop();
            }
            node.disconnect();
        } catch (error) {
            console.warn("Unable to stop sound node.", error);
        }
    });
    activeSoundNodes = [];
}

function stopGeneratedEnvironment() {
    environmentSoundNodes.forEach((node) => {
        try {
            if (node.stop) {
                node.stop();
            }
            if (node.disconnect) {
                node.disconnect();
            }
        } catch (error) {
            console.warn("Unable to stop environment node.", error);
        }
    });
    environmentSoundNodes = [];
    activeGeneratedTrackId = "";
}

function startGeneratedEnvironment() {
    const descriptor = getCurrentEnvironmentDescriptor();
    const track = getSelectedBuiltInTrack();
    if (!descriptor.isGenerated || !track) {
        return;
    }

    const context = getOrCreateAudioContext();
    if (!context) {
        state.focusEnvironment.isPlaying = false;
        updateOutput("Built-in environments are not supported in this browser.");
        return;
    }

    stopGeneratedEnvironment();
    activeGeneratedTrackId = track.id;

    if (track.generator === "forest") {
        createForestEnvironment();
    } else if (track.generator === "ocean") {
        createOceanEnvironment();
    } else if (track.generator === "river") {
        createRiverEnvironment();
    } else if (track.generator === "waterfall") {
        createLoopingNoise("white", "lowpass", 2100, 0.17);
        createLoopingNoise("brown", "lowpass", 340, 0.13);
    } else if (track.generator === "forest-rain") {
        createRainNoiseEnvironment();
        createChirpLayer([659, 880, 1047], 4.4, 0.025);
    } else if (track.generator === "mountain-wind") {
        createLoopingNoise("brown", "bandpass", 490, 0.18);
        createSlowSwell(0.05, 0.17, 0.09);
    } else if (track.generator === "birdsong") {
        createLoopingNoise("brown", "lowpass", 650, 0.10);
        createChirpLayer([988, 1318, 1568, 1760], 2.3, 0.033);
    } else if (track.generator === "brown-noise") {
        createBrownNoiseEnvironment();
    } else if (track.generator === "rain-noise") {
        createRainNoiseEnvironment();
    } else if (track.generator === "fan-noise") {
        createFanNoiseEnvironment();
    } else if (track.generator === "handpan-dawn") {
        createHandpanEnvironment([220, 261.63, 293.66, 329.63]);
    } else if (track.generator === "handpan-echo") {
        createHandpanEnvironment([196, 246.94, 293.66, 349.23]);
    } else if (track.generator === "handpan-night") {
        createHandpanEnvironment([174.61, 220, 261.63, 311.13]);
    }

    updateGeneratedEnvironmentVolume();
}

function updateGeneratedEnvironmentVolume() {
    const volume = state.focusEnvironment.volume / 100;
    environmentSoundNodes.forEach((node) => {
        if (node?.gain?.value !== undefined && node.dataset === "environment-gain") {
            node.gain.value = volume * Number(node.multiplier || 1);
        }
    });
}

function createEnvironmentGain(multiplier) {
    const gain = audioContext.createGain();
    gain.dataset = "environment-gain";
    gain.multiplier = multiplier;
    gain.gain.value = state.focusEnvironment.volume / 100 * multiplier;
    gain.connect(audioContext.destination);
    environmentSoundNodes.push(gain);
    return gain;
}

function createLoopingNoise(color = "white", filterType = "lowpass", frequency = 800, multiplier = 0.18) {
    const bufferSize = audioContext.sampleRate * 2;
    const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let index = 0; index < bufferSize; index += 1) {
        const white = Math.random() * 2 - 1;
        if (color === "brown") {
            lastOut = (lastOut + (0.02 * white)) / 1.02;
            data[index] = lastOut * 3.5;
        } else {
            data[index] = white * 0.35;
        }
    }

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = createEnvironmentGain(multiplier);
    source.buffer = buffer;
    source.loop = true;
    filter.type = filterType;
    filter.frequency.value = frequency;
    source.connect(filter);
    filter.connect(gain);
    source.start();
    environmentSoundNodes.push(source, filter);
}

function createForestEnvironment() {
    createLoopingNoise("white", "bandpass", 950, 0.11);
    createChirpLayer([880, 1174, 1318], 1.9, 0.035);
}

function createOceanEnvironment() {
    createLoopingNoise("brown", "lowpass", 420, 0.18);
    createSlowSwell(0.08, 0.14, 0.11);
}

function createRiverEnvironment() {
    createLoopingNoise("white", "highpass", 500, 0.12);
    createLoopingNoise("white", "bandpass", 1400, 0.06);
}

function createBrownNoiseEnvironment() {
    createLoopingNoise("brown", "lowpass", 520, 0.24);
}

function createRainNoiseEnvironment() {
    createLoopingNoise("white", "bandpass", 1600, 0.18);
    createLoopingNoise("brown", "lowpass", 480, 0.09);
}

function createFanNoiseEnvironment() {
    createLoopingNoise("white", "lowpass", 300, 0.14);
    const hum = createOscillatorNode("sine", 88, 0.025, environmentSoundNodes);
    hum.gain.disconnect();
    hum.gain.connect(createEnvironmentGain(0.55));
}

function createChirpLayer(notes, rateSeconds, multiplier) {
    const intervalId = window.setInterval(() => {
        if (state.sessionState === "idle" && !state.focusEnvironment.isPlaying) {
            return;
        }
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = "triangle";
        oscillator.frequency.value = notes[Math.floor(Math.random() * notes.length)];
        gain.gain.value = 0.0001;
        oscillator.connect(gain);
        gain.connect(createEnvironmentGain(multiplier));
        oscillator.start();
        gain.gain.exponentialRampToValueAtTime(1, audioContext.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.22);
        oscillator.stop(audioContext.currentTime + 0.24);
    }, rateSeconds * 1000);

    environmentSoundNodes.push({
        stop() {
            window.clearInterval(intervalId);
        },
        disconnect() {}
    });
}

function createSlowSwell(min, max, multiplier) {
    const oscillator = audioContext.createOscillator();
    const gainNode = createEnvironmentGain(multiplier);
    const modGain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 0.07;
    modGain.gain.value = (max - min) / 2;
    gainNode.gain.value = (min + max) / 2;
    oscillator.connect(modGain);
    modGain.connect(gainNode.gain);
    oscillator.start();
    environmentSoundNodes.push(oscillator, modGain);
}

function createHandpanEnvironment(scale) {
    const intervalId = window.setInterval(() => {
        const oscillator = audioContext.createOscillator();
        const overtone = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const out = createEnvironmentGain(0.12);
        const note = scale[Math.floor(Math.random() * scale.length)];
        oscillator.type = "sine";
        overtone.type = "triangle";
        oscillator.frequency.value = note;
        overtone.frequency.value = note * 2;
        gain.gain.value = 0.0001;
        oscillator.connect(gain);
        overtone.connect(gain);
        gain.connect(out);
        oscillator.start();
        overtone.start();
        gain.gain.exponentialRampToValueAtTime(1, audioContext.currentTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 1.8);
        oscillator.stop(audioContext.currentTime + 1.85);
        overtone.stop(audioContext.currentTime + 1.85);
    }, 1700);

    environmentSoundNodes.push({
        stop() {
            window.clearInterval(intervalId);
        },
        disconnect() {}
    });
}

function createHumSound() {
    const base = createOscillatorNode("sine", 174, 0.018);
    const harmony = createOscillatorNode("triangle", 261, 0.012);
    activeSoundNodes.push(base.oscillator, base.gain, harmony.oscillator, harmony.gain);
}

function createPulseSound() {
    const tone = createOscillatorNode("triangle", 220, 0.001);
    const lfo = audioContext.createOscillator();
    const lfoGain = audioContext.createGain();
    lfo.type = "sine";
    lfo.frequency.value = 0.18;
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(tone.gain.gain);
    lfo.start();
    activeSoundNodes.push(tone.oscillator, tone.gain, lfo, lfoGain);
}

function createNoiseSound() {
    const bufferSize = audioContext.sampleRate * 2;
    const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < bufferSize; index += 1) {
        data[index] = (Math.random() * 2 - 1) * 0.12;
    }

    const noise = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    noise.buffer = buffer;
    noise.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = 700;
    gain.gain.value = 0.04;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);
    noise.start();
    activeSoundNodes.push(noise, filter, gain);
}

function createOscillatorNode(type, frequency, volume, bucket = activeSoundNodes) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    bucket.push(oscillator, gain);
    return { oscillator, gain };
}

async function requestTimerNotificationPermission() {
    try {
        return await Notification.requestPermission();
    } catch {
        return "denied";
    }
}

async function sendTimerNotification() {
    if (!("Notification" in window)) return;
    const permission = Notification.permission === "default"
        ? await requestTimerNotificationPermission() : Notification.permission;
    if (permission !== "granted") return;
    try {
        new Notification("Friction — Time's Up", { body: "Your focus session ended. Mark your result.", icon: "favicon.svg" });
    } catch {
        // The timer result stays available in Friction when device notifications are unavailable.
    }
}

document.addEventListener("keydown", (event) => {
    if (!isFocusPage || document.querySelector("dialog[open]") || event.defaultPrevented || event.target.closest?.("button, a, input, select, textarea, summary, [contenteditable]")) {
        return;
    }
    if (event.code === "Space" && state.activeTab === "focus" && state.sessionState === "idle") {
        event.preventDefault();
        startSession();
    }
});
