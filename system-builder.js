import { dismissCompletion, openFocusSession, saveFinishedTodoSystems, startSystemSession } from "./frictionJS.js?v=studio1";
import {
    APP_KEY, SYSTEM_KEY, SYSTEM_STATUSES, finishSystemIfReady, getSystemChecklist, getSystemStatus, isTodoId,
    readCreditReceipts, readSystemStatusHistory, readTodoTasks, setSystemStatus, systemLines
} from "./system-progress.js";

const MAX_SYSTEMS = 20;
const obstacles = [
    "The task feels too large", "I do not know where to begin", "My phone distracts me",
    "I procrastinate until it is too late", "I lose motivation after a few days", "Schoolwork makes me too tired",
    "My schedule changes frequently", "I create unrealistic plans", "Missing one day makes me give up",
    "I forget what I planned", "I do not see progress quickly", "My work environment is not helpful"
];
const spellingCorrections = {
    "teh": "the", "thier": "their", "recieve": "receive", "becuase": "because", "bcuz": "because",
    "definately": "definitely", "seperate": "separate", "enviroment": "environment", "enviornment": "environment",
    "wrok": "work", "wroking": "working", "proejct": "project", "projcet": "project", "maotivtion": "motivation",
    "movtivation": "motivation", "movtivstion": "motivation", "plana": "plan", "paln": "plan",
    "studdy": "study", "algerba": "algebra", "algerbra": "algebra", "exersice": "exercise", "excersise": "exercise", "assignemnt": "assignment",
    "assigment": "assignment", "homeowrk": "homework", "homwork": "homework", "reserach": "research",
    "writting": "writing", "tomorow": "tomorrow", "tommorow": "tomorrow", "responsiblities": "responsibilities",
    "distractons": "distractions", "consistant": "consistent", "consistancy": "consistency", "sucess": "success",
    "sucessful": "successful", "acheive": "achieve", "acheiving": "achieving", "neccessary": "necessary",
    "nessacary": "necessary", "probaly": "probably", "prolly": "probably", "dont": "do not",
    "cant": "cannot", "wont": "will not", "im": "I am", "ive": "I have"
};
let store = loadStore() ?? { systems: [], autocorrectEnabled: true };
let temporaryStore = false;
let builderStep = 0;
let activeSystemId = null;
let reviewSystemId = null;
let editingSystemId = null;
let sourceTaskId = null;
const autocorrectTimers = new WeakMap();

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
if ($("#systemsView")) {
    initializeSystemsView();
} else {
    const target = /^(?:#review-[0-9]+|#task-[a-f0-9-]+|#task-legacy-[0-9]+)$/.test(location.hash)
        ? location.hash : "#systems";
    location.replace(`friction_html.html${target}`);
}

async function initializeSystemsView() {
    const obstacleChoices = $("#obstacleChoices");
    obstacleChoices.innerHTML = obstacles.map((item, index) => `<label><input type="checkbox" name="obstacles" value="${escapeHtml(item)}"><span>${escapeHtml(item)}</span></label>`).join("");

    bindEvents();
    $("#storageNotice").hidden = checkStorage();
    if (location.hash === "#motivation") history.replaceState(null, "", "#systems");
    if (store.systems.some(system => system.status === "in-progress" && getSystemChecklist(system).allDone)) {
        await updateStore(() => {});
    }
    if (!openLinkedSystemView()) renderDashboard();
}

function openLinkedSystemView() {
    if (!location.hash.startsWith("#task-")) return openLinkedReview();
    const id = location.hash.slice("#task-".length);
    if (!isTodoId(id)) return false;
    const linked = store.systems.find(system => system.sourceTaskId === id);
    if (linked) {
        history.replaceState(null, "", `#review-${linked.id}`);
        return openLinkedReview();
    }
    const task = readTodoTasks(getAppState()).find(item => item.id === id && !item.done);
    if (task && store.systems.length < MAX_SYSTEMS) openBuilder(null, task);
    else {
        showDashboard();
        showToast(task ? `You can save up to ${MAX_SYSTEMS} systems. Delete one before creating another.`
            : "This to-do is no longer open.");
    }
    return true;
}

function openLinkedReview() {
    const id = location.hash.match(/^#review-(\d{1,20})$/)?.[1];
    if (!id) return false;
    if (findSystem(id)) {
        openReview(id);
        focusSystemStatus();
    } else {
        showDashboard();
        showToast("This system is no longer available.");
    }
    return true;
}

function bindEvents() {
    $("#newSystemBtn").addEventListener("click", openBuilder);
    $("#closeBuilderBtn").addEventListener("click", closeBuilder);
    $("#builderNextBtn").addEventListener("click", nextBuilderStep);
    $("#builderBackBtn").addEventListener("click", previousBuilderStep);
    $("#builderForm").addEventListener("submit", activateSystem);
    $("#systemsList").addEventListener("click", handleSystemCardClick);
    $("#systemStatusFilter").addEventListener("change", renderDashboard);
    window.addEventListener("storage", event => {
        if (event.key !== SYSTEM_KEY && event.key !== null) return;
        if (temporaryStore && event.newValue !== null) return;
        reloadChecklist();
    });
    window.addEventListener("friction-system-checklist-updated", reloadChecklist);
    window.addEventListener("hashchange", () => {
        if (!openLinkedSystemView() && location.hash === "#systems") showDashboard();
    });
    window.addEventListener("pageshow", event => {
        if (!event.persisted || temporaryStore) return;
        reloadChecklist();
    });
    setupBuilderAutocorrect();
}

function reloadChecklist() {
    const latest = loadStore();
    if (!latest) return;
    const previousSystem = findSystem(activeSystemId);
    const previousReview = findSystem(reviewSystemId);
    store = latest;
    temporaryStore = false;
    if (!$("#systemsDashboard").hidden) {
        renderDashboard();
    } else if (!$("#dailySystemView").hidden) {
        const system = findSystem(activeSystemId);
        if (system?.status !== "in-progress") {
            showDashboard();
            return;
        }
        const markup = renderActionChecklist(system);
        if (previousSystem && markup === renderActionChecklist(previousSystem)) return;
        $(".action-checklist").innerHTML = markup;
        const selector = $("[data-focus-action]");
        const selected = selector.selectedOptions[0];
        selector.innerHTML = renderFocusActionOptions(system);
        const previousIndex = [...selector.options].findIndex(option =>
            option.value === selected?.value && option.textContent === selected.textContent);
        if (previousIndex !== -1) selector.selectedIndex = previousIndex;
    } else if (!$("#reviewSystemView").hidden) {
        const reviewed = findSystem(reviewSystemId);
        if (!reviewed) showDashboard();
        else if (JSON.stringify(previousReview) !== JSON.stringify(reviewed)) openReview(reviewSystemId);
    }
}

function loadStore() {
    try { return sanitizeStore(JSON.parse(localStorage.getItem(SYSTEM_KEY) || "{}")); }
    catch { return null; }
}
function updateStore(change) {
    const commit = () => {
        if (!temporaryStore) store = loadStore() ?? store;
        if (change() === false) return null;
        store = sanitizeStore(store);
        store.systems.forEach(finishSystemIfReady);
        temporaryStore = !writeStorage(SYSTEM_KEY, store);
        if (!temporaryStore) saveFinishedTodoSystems(store.systems);
        return !temporaryStore;
    };
    return navigator.locks ? navigator.locks.request(SYSTEM_KEY, commit) : Promise.resolve(commit());
}
function checkStorage() {
    try {
        const probe = "friction-builder-storage-check";
        localStorage.setItem(probe, "1");
        localStorage.removeItem(probe);
        return true;
    } catch {
        return false;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        $("#storageNotice").hidden = false;
        return false;
    }
}

function getAppState() {
    try {
        const app = JSON.parse(localStorage.getItem(APP_KEY) || "{}");
        return app && typeof app === "object" && !Array.isArray(app) ? app : {};
    } catch {
        return {};
    }
}
function sanitizeStore(rawStore) {
    rawStore = rawStore && typeof rawStore === "object" ? rawStore : {};
    return {
        systems: Array.isArray(rawStore.systems)
            ? rawStore.systems.map(sanitizeSystemRecord).filter(Boolean).slice(0, MAX_SYSTEMS)
            : [],
        autocorrectEnabled: rawStore.autocorrectEnabled !== false
    };
}
function sanitizeSystemRecord(rawSystem) {
    if (!rawSystem || typeof rawSystem !== "object") return null;
    const fields = ["name", "category", "goal", "why", "startingPoint", "targetOutcome", "targetDate", "deadlineType", "measure", "weeklyHours", "energyTime", "busyReality", "resources", "gaps", "nextStep", "fullAction", "reducedAction", "survivalAction", "days", "trigger", "place", "preparation", "restartProtocol", "reviewDay"];
    const system = {};
    fields.forEach(key => { system[key] = clampSystemText(rawSystem[key]); });
    system.id = /^[0-9]{1,20}$/.test(String(rawSystem.id || "")) ? String(rawSystem.id) : String(Date.now());
    if (isTodoId(rawSystem.sourceTaskId)) system.sourceTaskId = rawSystem.sourceTaskId;
    system.milestones = systemLines(rawSystem.milestones);
    const checklist = getSystemChecklist(rawSystem);
    system.weeklyActions = checklist.actions;
    system.environmentRules = systemLines(rawSystem.environmentRules);
    system.backupPlans = systemLines(rawSystem.backupPlans);
    system.obstacles = Array.isArray(rawSystem.obstacles) ? [...new Set(rawSystem.obstacles.filter(item => obstacles.includes(item)))] : [];
    system.completedActions = checklist.completed;
    const receipts = readCreditReceipts(rawSystem);
    if (Object.keys(receipts).length) system.creditReceipts = receipts;
    system.logs = Array.isArray(rawSystem.logs) ? rawSystem.logs.map(sanitizeSystemLog).filter(Boolean).slice(0, 50) : [];
    system.currentMode = ["Full", "Reduced", "Survival"].includes(rawSystem.currentMode) ? rawSystem.currentMode : "Full";
    system.currentMilestone = system.milestones.includes(rawSystem.currentMilestone) ? rawSystem.currentMilestone : (system.milestones[0] || system.nextStep);
    system.createdAt = Number.isFinite(Number(rawSystem.createdAt)) ? Number(rawSystem.createdAt) : Date.now();
    system.updatedAt = Number.isFinite(Number(rawSystem.updatedAt)) ? Number(rawSystem.updatedAt) : Date.now();
    system.statusHistory = readSystemStatusHistory(rawSystem);
    system.status = getSystemStatus(rawSystem, system.statusHistory);
    return system;
}
function sanitizeSystemLog(rawLog) {
    if (!rawLog || typeof rawLog !== "object") return null;
    return {
        completed: rawLog.completed === true,
        mode: ["Full", "Reduced", "Survival"].includes(rawLog.mode) ? rawLog.mode : "Full",
        difficulty: ["Easy", "Okay", "Hard"].includes(rawLog.difficulty) ? rawLog.difficulty : "Okay",
        friction: obstacles.includes(rawLog.friction) || rawLog.friction === "None" ? rawLog.friction : "None",
        nextAction: clampSystemText(rawLog.nextAction, 220),
        at: Number.isFinite(Number(rawLog.at)) ? Number(rawLog.at) : Date.now()
    };
}
function clampSystemText(value, limit = 500) {
    return typeof value === "string" ? value.trim().slice(0, limit) : "";
}
function setupBuilderAutocorrect() {
    const toggle = $("#autocorrectToggle");
    if (!toggle) return;
    toggle.checked = store.autocorrectEnabled !== false;
    toggle.addEventListener("change", async () => {
        const enabled = toggle.checked;
        if (enabled) applyBuilderAutocorrectToAll();
        const saved = await updateStore(() => { store.autocorrectEnabled = enabled; });
        showToast(saved ? (enabled ? "Autocorrect is on." : "Autocorrect is off.") : "Autocorrect changed for this tab only.");
    });
    $$("#builderForm input[type='text'], #builderForm input:not([type]), #builderForm textarea").forEach(field => {
        field.addEventListener("input", () => {
            window.clearTimeout(autocorrectTimers.get(field));
            autocorrectTimers.set(field, window.setTimeout(() => correctBuilderField(field), 700));
        });
        field.addEventListener("blur", () => correctBuilderField(field));
        field.addEventListener("change", () => correctBuilderField(field));
    });
}
function shouldAutocorrect() { return $("#autocorrectToggle")?.checked !== false; }
function applyBuilderAutocorrectToAll() {
    if (!shouldAutocorrect()) return;
    $$("#builderForm input[type='text'], #builderForm input:not([type]), #builderForm textarea").forEach(correctBuilderField);
}
function correctBuilderField(field) {
    if (!shouldAutocorrect() || field.readOnly || field.disabled) return;
    const corrected = autoCorrectText(field.value);
    if (corrected !== field.value) field.value = corrected;
}
function autoCorrectText(text) {
    return String(text || "").replace(/\b[a-z']+\b/gi, word => {
        const lower = word.toLowerCase();
        if (!Object.hasOwn(spellingCorrections, lower)) return word;
        const replacement = spellingCorrections[lower];
        if (word === word.toUpperCase()) return replacement.toUpperCase();
        if (word[0] === word[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
        return replacement;
    });
}

function openBuilder(systemId = null, task = null) {
    const system = typeof systemId === "string" ? findSystem(systemId) : null;
    if (!system && store.systems.length >= MAX_SYSTEMS) {
        showToast(`You can save up to ${MAX_SYSTEMS} systems. Delete one before creating another.`);
        return;
    }
    dismissCompletion();
    editingSystemId = system?.id || null;
    sourceTaskId = task?.id ?? null;
    builderStep = 0; $("#systemsDashboard").hidden = true; $("#builderForm").hidden = false;
    $("#builderForm").reset(); $("#builderForm [name=weeklyHours]").value = 4;
    $("#autocorrectToggle").checked = store.autocorrectEnabled !== false;
    $("#activateSystemBtn").textContent = editingSystemId ? "Save Changes" : "Activate My System";
    if (system) fillBuilderForm(system);
    if (task) fillBuilderForm({
        name: task.text, goal: task.text, targetOutcome: task.text,
        milestones: [task.text], weeklyActions: [task.text], nextStep: task.text
    });
    showBuilderStep();
}
function closeBuilder() {
    if (location.hash.startsWith("#task-")) history.replaceState(null, "", "#systems");
    editingSystemId = null;
    sourceTaskId = null;
    $("#builderForm").hidden = true;
    $("#systemsDashboard").hidden = false;
    $("#activateSystemBtn").textContent = "Activate My System";
}
function fillBuilderForm(system) {
    const form = $("#builderForm");
    const fields = ["name", "category", "goal", "why", "startingPoint", "targetOutcome", "targetDate", "deadlineType", "measure", "weeklyHours", "energyTime", "busyReality", "resources", "gaps", "milestones", "weeklyActions", "nextStep", "fullAction", "reducedAction", "survivalAction", "days", "trigger", "place", "preparation", "environmentRules", "backupPlans", "restartProtocol", "reviewDay"];
    fields.forEach(key => {
        const field = form.elements[key];
        if (!field) return;
        const value = Array.isArray(system[key]) ? system[key].join("\n") : system[key];
        if (value !== undefined && value !== null) field.value = value;
    });
    $$("input[name='obstacles']").forEach(input => {
        input.checked = Array.isArray(system.obstacles) && system.obstacles.includes(input.value);
    });
}
function nextBuilderStep() {
    if (!validateStep()) return;
    if (builderStep < 5) builderStep += 1;
    if (builderStep === 5) renderSummary(); showBuilderStep();
}
function previousBuilderStep() { if (builderStep > 0) builderStep -= 1; showBuilderStep(); }
function validateStep() {
    applyBuilderAutocorrectToAll();
    const invalid = $$(`[data-step="${builderStep}"] :is(input, textarea, select)`).find(field =>
        !field.validity.valid || (field.required && !field.value.trim())
    );
    $("#builderError").hidden = !invalid;
    if (invalid) {
        $("#builderError").textContent = invalid.validationMessage || "Fill in this required field before continuing.";
        invalid.focus();
        return false;
    }
    return true;
}
function showBuilderStep() {
    const titles = ["Define the goal", "Design for reality", "Make the actions concrete", "Build three operating modes", "Plan for friction and recovery", "Check the complete system"];
    $$(".builder-step").forEach(step => step.hidden = Number(step.dataset.step) !== builderStep);
    $$("[data-progress]").forEach(item => { const index = Number(item.dataset.progress); item.classList.toggle("is-active", index === builderStep); item.classList.toggle("is-done", index < builderStep); });
    $("#builderStepTitle").textContent = titles[builderStep]; $("#builderBackBtn").hidden = builderStep === 0;
    $("#builderNextBtn").hidden = builderStep === 5; $("#activateSystemBtn").hidden = builderStep !== 5;
    $("#builderError").hidden = true;
    $("#builderStepTitle").scrollIntoView({ block: "nearest" });
}
function formDataObject() {
    applyBuilderAutocorrectToAll();
    const data = new FormData($("#builderForm")); const result = { obstacles: [] };
    for (const [key, value] of data.entries()) key === "obstacles" ? result.obstacles.push(value) : result[key] = String(value).trim();
    return result;
}
const lines = value => String(value || "").split("\n").map(item => item.trim()).filter(Boolean);
function renderSummary() {
    const d = formDataObject();
    const actions = systemLines(d.weeklyActions);
    const milestones = systemLines(d.milestones);
    const environment = buildEnvironmentPlan(d);
    const recovery = buildRecoveryPlan(d);
    $("#systemSummary").innerHTML = `<div class="summary-grid">
        ${summaryBlock("Plan diagnosis", `<p>${escapeHtml(planDiagnosis(d))}</p><p><strong>Target:</strong> ${d.startingPoint ? `${escapeHtml(d.startingPoint)} to ` : ""}${escapeHtml(d.targetOutcome)}</p>`)}
        ${summaryBlock("Milestone path", listHtml(milestones))}
        ${summaryBlock("Core actions", listHtml(actions))}
        ${summaryBlock("Recommended rhythm", `<p>${escapeHtml(buildRhythm(d))}</p>`)}
        ${summaryBlock("Operating modes", `<strong>Full:</strong> ${escapeHtml(d.fullAction)}<br><strong>Reduced:</strong> ${escapeHtml(d.reducedAction)}<br><strong>Survival:</strong> ${escapeHtml(d.survivalAction)}`)}
        ${summaryBlock("Environment setup", listHtml(environment))}
        ${summaryBlock("Friction guardrails", listHtml(recovery))}
        ${summaryBlock("First move", `<p>${escapeHtml(d.nextStep)}</p><p>${escapeHtml(firstMoveReason(d))}</p>`)}
    </div>`;
}
function summaryBlock(title, content) { return `<article class="summary-block"><h3>${escapeHtml(title)}</h3>${content}</article>`; }
function listHtml(items) { return items.length ? `<ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : "<p>None added.</p>"; }
function planDiagnosis(data) {
    const obstacles = Array.isArray(data.obstacles) ? data.obstacles : [];
    const time = Number(data.weeklyHours) || 1;
    const category = data.category || "Custom goal";
    const why = data.why ? ` It matters because ${data.why}.` : "";
    const risk = obstacles.length
        ? `Main risk: ${obstacles.slice(0, 2).join(" and ").toLowerCase()}.`
        : "Main risk: losing clarity, so the system keeps the next action visible.";
    return `${category}: ${data.goal}. Target: ${data.targetOutcome}.${why} Time budget: about ${time} hour${time === 1 ? "" : "s"} per cycle. ${risk}`;
}
function formatTrigger(value) {
    const trigger = value?.trim() || "";
    if (!trigger) return "";
    return /^(after|before|when|at|on)\b/i.test(trigger)
        ? trigger.replace(/^\w+/, word => word.toLowerCase())
        : `after ${trigger}`;
}
function buildRhythm(data) {
    const time = Number(data.weeklyHours) || 1;
    const totalMinutes = Math.max(15, time * 60);
    const preferredSessionMinutes = data.deadlineType === "fixed" ? 50 : 45;
    const sessions = Math.max(1, Math.ceil(totalMinutes / preferredSessionMinutes));
    const minutes = Math.max(15, Math.min(60, Math.round((totalMinutes / sessions) / 5) * 5));
    const days = data.days || "your best available days";
    const trigger = formatTrigger(data.trigger);
    const place = data.place ? ` at ${data.place}` : " in one repeatable work spot";
    const energy = data.energyTime ? ` Your best energy window is ${data.energyTime.toLowerCase()}.` : "";
    const review = data.reviewDay ? ` Review and adjust on ${data.reviewDay}.` : "";
    return `Use ${sessions} focused session${sessions === 1 ? "" : "s"} per planning cycle, about ${minutes} minutes each, on ${days}${trigger ? ` ${trigger}` : ""}${place}.${energy} Start with the first core action and stop by logging the next smallest step.${review}`;
}
function buildEnvironmentPlan(data) {
    const rules = systemLines(data.environmentRules);
    const obstacles = Array.isArray(data.obstacles) ? data.obstacles.join(" ").toLowerCase() : "";
    const plan = [...rules];
    if (data.place) plan.unshift(`Use ${data.place} as the default work zone so starting feels familiar.`);
    if (data.preparation) plan.push(`Prepare before starting: ${data.preparation}.`);
    if (data.resources) plan.push(`Keep these resources ready: ${data.resources}.`);
    if (data.gaps) plan.push(`Close this gap early or ask for help: ${data.gaps}.`);
    if (data.busyReality) plan.push(`Plan around this real-life constraint: ${data.busyReality}.`);
    if (/phone|distract/.test(obstacles) && !plan.some(item => /phone|tab|notification/i.test(item))) plan.push("Put the phone away and open only the tabs or materials needed for the next action.");
    if (/environment|schedule|tired/.test(obstacles) && !plan.some(item => /energy|schedule|place|desk|space/i.test(item))) plan.push("Keep one clean, ready work spot with materials already visible.");
    if (!plan.length) plan.push("Before each session, clear the surface, open the needed material, and remove one obvious distraction.");
    return plan;
}
function buildRecoveryPlan(data) {
    const plans = systemLines(data.backupPlans);
    const obstacles = Array.isArray(data.obstacles) ? data.obstacles.join(" ").toLowerCase() : "";
    const recovery = [...plans];
    if (/large|begin|unrealistic/.test(obstacles)) recovery.push(`When the plan feels too big, switch to Survival Mode: ${data.survivalAction}.`);
    if (/tired|schedule|schoolwork/.test(obstacles)) recovery.push(`On low-energy days, use Reduced Mode instead of skipping: ${data.reducedAction}.`);
    if (/missing|give up|late/.test(obstacles)) recovery.push("After a missed session, do not stack overdue work. Restart with one current action.");
    if (data.deadlineType === "fixed") recovery.push("Because the deadline is fixed, protect the next action before adding extra work.");
    if (data.measure) recovery.push(`Use this progress signal during reviews: ${data.measure}.`);
    if (data.restartProtocol) recovery.push(data.restartProtocol);
    return recovery.length ? recovery : ["If you miss a session, return with Survival Mode, then choose the next current action."];
}
function firstMoveReason(data) {
    return data.why
        ? `This starts the work without needing full motivation, while still pointing back to why it matters: ${data.why}`
        : "This starts the work without waiting for perfect motivation or a perfect schedule.";
}
async function activateSystem(event) {
    event.preventDefault();
    if (builderStep < 5) {
        nextBuilderStep();
        return;
    }
    const activateButton = $("#activateSystemBtn");
    if (activateButton.disabled) return;
    const data = formDataObject();
    const id = editingSystemId;
    const taskId = sourceTaskId;
    activateButton.disabled = true;
    const buttonLabel = activateButton.textContent;
    activateButton.textContent = "Saving…";
    try {
        const saved = await updateStore(() => {
            const existing = id ? findSystem(id) : null;
            if (id && existing?.status !== "in-progress") {
                showToast("This system changed in another tab. Go back and open it again.");
                return false;
            }
            if (!id && store.systems.length >= MAX_SYSTEMS) {
                showToast(`You can save up to ${MAX_SYSTEMS} systems. Delete one before creating another.`);
                return false;
            }
            if (taskId && (store.systems.some(system => system.sourceTaskId === taskId)
                || !readTodoTasks(getAppState()).some(task => task.id === taskId && !task.done))) {
                showToast("This to-do was finished, removed, or linked to a system in another tab.");
                return false;
            }

            const milestones = systemLines(data.milestones);
            const weeklyActions = systemLines(data.weeklyActions);
            const now = Date.now();
            let newId = now;
            while (findSystem(String(newId))) newId += 1;
            const system = {
                ...existing,
                ...data,
                id: existing?.id ?? String(newId),
                milestones,
                weeklyActions,
                environmentRules: lines(data.environmentRules),
                backupPlans: lines(data.backupPlans),
                completedActions: (existing?.completedActions || []).filter(action => weeklyActions.includes(action)),
                logs: existing?.logs || [],
                currentMode: existing?.currentMode || "Full",
                currentMilestone: milestones.includes(existing?.currentMilestone) ? existing.currentMilestone : (milestones[0] || data.nextStep),
                statusHistory: existing ? existing.statusHistory : [{ status: "in-progress", at: now }],
                createdAt: existing?.createdAt || now,
                updatedAt: now
            };
            if (taskId) system.sourceTaskId = taskId;
            if (existing) store.systems = store.systems.map(item => item.id === id ? system : item);
            else store.systems.unshift(system);
        });
        if (saved === null) return;
        $("#systemStatusFilter").value = "all";
        closeBuilder();
        renderDashboard();
        const message = id && findSystem(id)?.status === "completed" ? "System completed."
            : id ? "System changes saved." : "Your system is active.";
        showToast(saved ? message : "System updated for this tab only.");
    } finally {
        if (!$("#builderForm").hidden) activateButton.textContent = buttonLabel;
        activateButton.disabled = false;
    }
}

function renderDashboard() {
    const list = $("#systemsList");
    if (!store.systems.length) { list.innerHTML = `<article class="empty-system sketch-panel"><img src="friction-logo.svg" alt=""><h3>No active systems yet.</h3><p>Build one goal structure with Full, Reduced, and Survival versions for the life you actually have.</p><button class="sketch-btn primary-btn" data-empty-new type="button">Build Your First System</button></article>`; list.querySelector("[data-empty-new]").addEventListener("click", openBuilder); return; }
    const filter = $("#systemStatusFilter").value;
    const systems = store.systems.filter(system => filter === "all" || system.status === filter);
    if (!systems.length) {
        list.innerHTML = '<p class="empty-system sketch-panel">No systems with this status.</p>';
        return;
    }
    list.innerHTML = systems.map(system => {
        normalizeSystem(system);
        const completed = system.logs.filter(log => log.completed).length; const consistency = system.logs.length ? Math.round(completed / system.logs.length * 100) : 0;
        const actionProgress = getCompletedActionCount(system);
        const last = system.logs[0]?.nextAction || system.nextStep;
        const systemId = escapeHtml(system.id);
        const active = system.status === "in-progress";
        const status = SYSTEM_STATUSES[system.status];
        return `<article class="system-card sketch-panel"><div><span class="system-status" data-status="${system.status}">${status}</span>${active ? ` <span class="mode-badge">${escapeHtml(system.currentMode)} Mode</span>` : ""}<h3>${escapeHtml(system.name)}</h3><p class="system-goal">${escapeHtml(system.goal)}</p><div class="system-facts"><div class="fact"><span>Target date</span><strong>${formatDate(system.targetDate)}</strong></div><div class="fact"><span>Current milestone</span><strong>${escapeHtml(system.currentMilestone)}</strong></div><div class="fact"><span>Action bank</span><strong>${actionProgress} of ${system.weeklyActions.length} actions completed</strong></div><div class="fact"><span>Consistency</span><strong>${consistency}%</strong></div><div class="fact"><span>Last or next action</span><strong>${escapeHtml(last)}</strong></div></div></div><div class="system-actions">${active ? `<button class="sketch-btn primary-btn" data-continue="${systemId}" type="button">Continue System</button>` : ""}<button class="sketch-btn quiet-btn" data-review="${systemId}" type="button">Review System</button>${active ? `<button class="sketch-btn" data-edit="${systemId}" type="button">Edit System</button>` : ""}<button class="text-btn" data-delete="${systemId}" type="button">Delete System</button></div></article>`;
    }).join("");
}
async function handleSystemCardClick(event) {
    const cont = event.target.closest("[data-continue]"); const review = event.target.closest("[data-review]"); const edit = event.target.closest("[data-edit]"); const remove = event.target.closest("[data-delete]");
    if (cont) openDaily(cont.dataset.continue);
    if (review) {
        dismissCompletion();
        openReview(review.dataset.review);
    }
    if (edit) openBuilder(edit.dataset.edit);
    if (remove && window.confirm("Delete this system, its status history, and its check-ins?")) {
        const saved = await updateStore(() => { store.systems = store.systems.filter(system => system.id !== remove.dataset.delete); });
        renderDashboard();
        showToast(saved ? "System deleted." : "System removed from this tab only.");
    }
}
function findSystem(id) { return store.systems.find(system => system.id === id); }
function openDaily(id) {
    const system = findSystem(id); if (system?.status !== "in-progress") return; activeSystemId = id; normalizeSystem(system);
    dismissCompletion();
    $("#systemsDashboard").hidden = true; const view = $("#dailySystemView"); view.hidden = false; $("#reviewSystemView").hidden = true;
    view.innerHTML = `
        <div class="daily-head">
            <div><p class="scribble-label">Today's System</p><h2>${escapeHtml(system.name)}</h2></div>
            <button class="text-btn" data-back-dashboard type="button">Back to systems</button>
        </div>
        <div class="daily-grid">
            <div class="energy-controls">
                <article class="recommendation-card">
                    <h3>How much do you have today?</h3>
                    <div class="energy-buttons"><button class="sketch-btn" data-mode="Full">Normal</button><button class="sketch-btn" data-mode="Reduced">Low</button><button class="sketch-btn" data-mode="Survival">Barely any</button></div>
                    <p id="modeReason">Choose honestly. The system will adjust the action, not judge the answer.</p>
                </article>
                <article class="recommendation-card">
                    <strong>Current milestone</strong>
                    <p data-current-milestone>${escapeHtml(system.currentMilestone)}</p>
                    <button class="sketch-btn quiet-btn" data-advance-milestone type="button">Advance Milestone</button>
                    <strong>Why it matters</strong>
                    <p>${escapeHtml(system.why || system.goal)}</p>
                    <strong>Progress signal</strong>
                    <p>${escapeHtml(system.measure || "Use completed actions and check-ins as the progress signal.")}</p>
                </article>
                <details class="recommendation-card">
                    <summary>Backup and restart plan</summary>
                    ${listHtml(buildRecoveryPlan(system))}
                </details>
            </div>
            <article class="today-action">
                <p class="scribble-label" id="todayMode">${escapeHtml(system.currentMode)} Mode</p>
                <h3 id="todayAction">${escapeHtml(actionForMode(system, system.currentMode))}</h3>
                <p>Start ${escapeHtml(formatTrigger(system.trigger) || "at your chosen time")} at ${escapeHtml(system.place || "your work space")}.</p>
                ${system.preparation ? `<p><strong>Prepare:</strong> ${escapeHtml(system.preparation)}</p>` : ""}
                <div class="action-checklist">${renderActionChecklist(system)}</div>
                <div class="environment-list">${system.environmentRules.map(rule => `<label><input type="checkbox">${escapeHtml(rule)}</label>`).join("") || "No environment rules added."}</div>
                <label class="field-block">
                    <span>Focus session action</span>
                    <select data-focus-action>${renderFocusActionOptions(system)}</select>
                </label>
                <p>Keep a completed session to check off the selected core action.</p>
                <button class="sketch-btn primary-btn" data-start-focus type="button">Start System Focus Session</button>
            </article>
        </div>
        <article class="checkin-card">
            <h3>30-second check-in</h3>
            <form class="checkin-form" id="checkinForm">
                <label class="field-block"><span>Did you complete it?</span><select name="completed"><option value="yes">Yes</option><option value="no">No</option></select></label>
                <label class="field-block"><span>Mode used</span><select name="mode"><option>Full</option><option>Reduced</option><option>Survival</option></select></label>
                <label class="field-block"><span>Difficulty</span><select name="difficulty"><option>Easy</option><option selected>Okay</option><option>Hard</option></select></label>
                <label class="field-block"><span>Main friction</span><select name="friction"><option>None</option>${obstacles.map(o => `<option>${escapeHtml(o)}</option>`).join("")}</select></label>
                <label class="field-block wide"><span>Next action</span><input name="nextAction" value="${escapeHtml(system.logs[0]?.nextAction || system.nextStep)}"></label>
                <button class="sketch-btn green-btn wide" type="submit">Save Check-In</button>
            </form>
        </article>`;
    view.querySelector("[data-back-dashboard]").addEventListener("click", showDashboard);
    view.querySelector("#checkinForm [name=mode]").value = system.currentMode;
    view.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", () => chooseMode(id, btn.dataset.mode)));
    view.querySelector("[data-start-focus]").addEventListener("click", async event => {
        const button = event.currentTarget;
        button.disabled = true;
        const selected = view.querySelector("[data-focus-action]").selectedOptions[0];
        const core = selected.value === "core";
        const action = core ? selected.textContent : view.querySelector("#todayAction").textContent;
        try {
            const result = await startSystemSession(() => {
                const latest = loadStore()?.systems.find(item => item.id === id);
                if (latest?.status !== "in-progress") return null;
                const available = core
                    ? latest.weeklyActions.includes(action) && !latest.completedActions.includes(action)
                    : action === actionForMode(latest, latest.currentMode);
                if (!available) return null;
                return {
                    id, name: latest.name, action,
                    cycle: latest.statusHistory[0]?.at ?? 0,
                    core: latest.weeklyActions.includes(action) && !latest.completedActions.includes(action)
                };
            });
            if (result === "started") {
                showDashboard();
                openFocusSession();
            } else if (result === "busy") {
                showToast("Finish or delete the current Focus session before starting a system session.");
            } else if (result === "unavailable") {
                store = loadStore() ?? store;
                if (findSystem(id)?.status === "in-progress") openDaily(id);
                else showDashboard();
                showToast("This system changed. Choose an available action and try again.");
            } else {
                showToast("The system session could not start because browser storage is unavailable.");
            }
        } finally {
            button.disabled = false;
        }
    });
    view.querySelector("[data-advance-milestone]").addEventListener("click", () => advanceMilestone(id));
    view.querySelector(".action-checklist").addEventListener("change", event => {
        const input = event.target.closest("input[data-core-action]");
        if (input) toggleSystemAction(id, input.dataset.coreAction, input.checked);
    });
    view.querySelector("#checkinForm").addEventListener("submit", saveCheckin);
}
function normalizeSystem(system) {
    system.milestones = Array.isArray(system.milestones) ? system.milestones : lines(system.milestones);
    system.weeklyActions = Array.isArray(system.weeklyActions) ? system.weeklyActions : lines(system.weeklyActions);
    system.environmentRules = Array.isArray(system.environmentRules) ? system.environmentRules : lines(system.environmentRules);
    system.backupPlans = Array.isArray(system.backupPlans) ? system.backupPlans : lines(system.backupPlans);
    system.completedActions = Array.isArray(system.completedActions) ? system.completedActions.filter(action => system.weeklyActions.includes(action)) : [];
}
function getCompletedActionCount(system) {
    normalizeSystem(system);
    return Math.min(system.completedActions.length, system.weeklyActions.length);
}
function renderActionChecklist(system) {
    normalizeSystem(system);
    if (!system.weeklyActions.length) return "<p>No core actions added.</p>";
    return `<strong>Core actions</strong>${system.weeklyActions.map(action => `<label><input type="checkbox" data-core-action="${escapeHtml(action)}" ${system.completedActions.includes(action) ? "checked" : ""}>${escapeHtml(action)}</label>`).join("")}`;
}
function renderFocusActionOptions(system) {
    const open = system.weeklyActions.filter(action => !system.completedActions.includes(action));
    return open.map(action => `<option value="core">${escapeHtml(action)}</option>`).join("")
        + `<option value="mode">Today's mode action</option>`;
}
function updateActiveSystem(id, change) {
    return updateStore(() => {
        const system = findSystem(id);
        if (system?.status !== "in-progress") {
            showDashboard();
            showToast("This system changed in another tab. Open it again from the list.");
            return false;
        }
        if (change(system) === false) return false;
        system.updatedAt = Date.now();
    });
}

async function toggleSystemAction(id, action, isDone) {
    const saved = await updateActiveSystem(id, system => {
        if (!system.weeklyActions.includes(action)) {
            showToast("The checklist changed. Open the system again for the latest actions.");
            return false;
        }
        system.completedActions = isDone
            ? [...new Set([...system.completedActions, action])]
            : system.completedActions.filter(item => item !== action);
    });
    if (saved === null) return;
    if (findSystem(id)?.status === "completed") {
        openReview(id);
        focusSystemStatus();
        showToast(saved ? "System completed." : "System completed for this tab only.");
        return;
    }
    if (activeSystemId === id && !$("#dailySystemView").hidden) {
        $("[data-focus-action]").innerHTML = renderFocusActionOptions(findSystem(id));
    }
    renderDashboard();
    showToast(saved ? (isDone ? "Action marked complete." : "Action marked open again.") : "Checklist changed for this tab only.");
}
async function advanceMilestone(id) {
    const saved = await updateActiveSystem(id, system => {
        const currentIndex = system.milestones.indexOf(system.currentMilestone);
        const nextMilestone = system.milestones[currentIndex + 1];
        if (!nextMilestone) {
            showToast("No next milestone yet. Edit the system to add more.");
            return false;
        }
        system.currentMilestone = nextMilestone;
    });
    if (saved === null) return;
    $("[data-current-milestone]").textContent = findSystem(id).currentMilestone;
    showToast(saved ? "Milestone advanced." : "Milestone advanced for this tab only.");
}
async function chooseMode(id, mode) {
    const saved = await updateActiveSystem(id, system => { system.currentMode = mode; });
    if (saved === null) return;
    $("#todayMode").textContent = `${mode} Mode`;
    $("#todayAction").textContent = actionForMode(findSystem(id), mode);
    $("#checkinForm [name=mode]").value = mode;
    $("#modeReason").textContent = mode === "Full" ? "You have enough capacity for meaningful progress." : mode === "Reduced" ? "Keep momentum without exhausting yourself." : "Keep the system alive with the smallest real action.";
}
function actionForMode(system, mode) { return mode === "Reduced" ? system.reducedAction : mode === "Survival" ? system.survivalAction : system.fullAction; }
async function saveCheckin(event) {
    event.preventDefault();
    const id = activeSystemId;
    const data = Object.fromEntries(new FormData(event.target));
    const completed = data.completed === "yes";
    const button = event.submitter;
    if (button?.disabled) return;
    if (button) button.disabled = true;
    try {
        const saved = await updateActiveSystem(id, system => {
            system.logs.unshift({ ...data, completed, at: Date.now() });
            if (!completed) system.currentMode = /large|begin|unclear/i.test(data.friction) ? "Survival" : "Reduced";
        });
        if (saved === null) return;
        renderDashboard();
        showToast(saved ? (completed ? "Check-in saved." : missedRecommendation(data.friction)) : "Check-in recorded for this tab only.");
        openDaily(id);
    } finally {
        if (button) button.disabled = false;
    }
}
function missedRecommendation(reason) { if (/phone|distract/i.test(reason)) return "Adjustment: move the phone away before the next Reduced session."; if (/large|begin|unclear/i.test(reason)) return "Adjustment: use Survival Mode and write one exact first action."; return "Adjustment: use Reduced Mode next. Do not stack the missed task."; }
function openReview(id) {
    const system = findSystem(id); if (!system) return; $("#systemsDashboard").hidden = true; $("#dailySystemView").hidden = true;
    $("#builderForm").hidden = true;
    reviewSystemId = id;
    const view = $("#reviewSystemView"); view.hidden = false; const logs = system.logs; const done = logs.filter(l => l.completed); const full = done.filter(l => l.mode === "Full").length; const fallback = done.filter(l => l.mode !== "Full").length; const consistency = logs.length ? Math.round(done.length / logs.length * 100) : 0; const common = mostCommon(logs.map(l => l.friction).filter(x => x && x !== "None")) || "No repeated obstacle yet";
    const inProgress = system.status === "in-progress";
    const needsAction = !inProgress && getSystemChecklist(system).allDone;
    const statusHistory = system.statusHistory.length ? system.statusHistory
        : [{ status: system.status, at: system.createdAt }];
    const statusPanel = `<article class="review-block system-history">
        <h3>System Status</h3>
        <p class="system-status" data-status="${system.status}">${SYSTEM_STATUSES[system.status]}</p>
        <div class="system-status-actions">
            ${inProgress ? `<button class="sketch-btn green-btn" type="button" data-set-status="completed">Mark Completed</button>
                <button class="sketch-btn quiet-btn" type="button" data-set-status="failed">Mark Failed</button>`
                : '<button class="sketch-btn primary-btn" type="button" data-set-status="in-progress">Reopen System</button>'}
        </div>
        ${needsAction ? `<form data-reopen-form hidden>
            <label class="field-block"><span>Action to reopen</span><select name="reopenAction" required>
                <option value="">Choose a checked action</option>${system.weeklyActions.map(action =>
                    `<option value="${escapeHtml(action)}">${escapeHtml(action)}</option>`).join("")}
            </select></label>
            <div class="system-status-actions">
                <button class="sketch-btn primary-btn" type="submit">Confirm Reopen</button>
                <button class="sketch-btn quiet-btn" type="button" data-cancel-reopen>Cancel</button>
            </div>
        </form>` : ""}
        <details>
            <summary>Status history</summary>
            <ol>${statusHistory.map(({ at, status }) => `<li>${SYSTEM_STATUSES[status]} · ${escapeHtml(new Date(at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }))}</li>`).join("")}</ol>
        </details>
    </article>`;
    view.innerHTML = `<div class="review-head"><div><p class="scribble-label">System Review</p><h2>${escapeHtml(system.name)}</h2></div><button class="text-btn" data-back-dashboard type="button">Back to systems</button></div>${statusPanel}<div class="review-grid"><article class="review-block"><span class="metric-number">${consistency}%</span><strong>Action consistency</strong><p>${done.length} completed from ${logs.length} check-ins.</p></article><article class="review-block"><span class="metric-number">${full}</span><strong>Full Mode sessions</strong><p>${fallback} fallback sessions prevented a complete skip.</p></article><article class="review-block"><span class="metric-number">${system.milestones.length}</span><strong>Milestones in the system</strong><p>Current: ${escapeHtml(system.currentMilestone)}</p></article><article class="review-block"><span class="metric-number">${escapeHtml(common)}</span><strong>Most common friction</strong><p>${escapeHtml(reviewAdvice(common, consistency))}</p></article></div><article class="review-block recovery-note"><h3>Recommended adjustment</h3><p>${escapeHtml(reviewAdvice(common, consistency))}</p>${inProgress ? `<button class="sketch-btn primary-btn" data-continue="${escapeHtml(system.id)}" type="button">Return to Today's Action</button>` : ""}</article>`;
    view.querySelector("[data-back-dashboard]").addEventListener("click", showDashboard);
    view.querySelector("[data-continue]")?.addEventListener("click", () => openDaily(id));
    const checklist = document.createElement("article");
    checklist.className = "review-block";
    checklist.innerHTML = `<h3>Core actions</h3>${system.weeklyActions.length ? `<ul>${system.weeklyActions.map(action =>
        `<li>${escapeHtml(action)} · ${system.completedActions.includes(action) ? "Done" : "Open"}</li>`).join("")}</ul>`
        : "<p>No core actions added.</p>"}`;
    if (logs.length) {
        checklist.insertAdjacentHTML("beforeend", `<details><summary>Check-ins</summary><ul>${logs.map(log =>
            `<li>${escapeHtml(new Date(log.at).toLocaleDateString())} · ${log.completed ? "Done" : "Missed"} · ${log.mode} Mode${log.nextAction ? ` · ${escapeHtml(log.nextAction)}` : ""}</li>`
        ).join("")}</ul></details>`);
    }
    view.querySelector(".system-history").after(checklist);
    const reopenForm = view.querySelector("[data-reopen-form]");
    const reopenButton = view.querySelector('[data-set-status="in-progress"]');
    reopenForm?.addEventListener("submit", event => {
        event.preventDefault();
        saveReviewStatus(system, "in-progress", new FormData(reopenForm).get("reopenAction"));
    });
    reopenForm?.querySelector("[data-cancel-reopen]").addEventListener("click", () => {
        reopenForm.hidden = true;
        reopenButton.focus();
    });
    view.querySelectorAll("[data-set-status]").forEach(button => {
        button.addEventListener("click", () => {
            if (button === reopenButton && reopenForm) {
                reopenForm.hidden = false;
                reopenForm.elements.reopenAction.focus();
                return;
            }
            saveReviewStatus(system, button.dataset.setStatus);
        });
    });
}

async function saveReviewStatus(system, status, reopenAction) {
    const { id } = system;
    const saved = await updateStore(() => {
        const current = findSystem(id);
        if (!current || current.status !== system.status
            || current.statusHistory[0]?.at !== system.statusHistory[0]?.at) return false;
        if (status === "in-progress" && getSystemChecklist(current).allDone) {
            if (!current.completedActions.includes(reopenAction)) return false;
            current.completedActions = current.completedActions.filter(action => action !== reopenAction);
        }
        return setSystemStatus(current, status);
    });
    if (!findSystem(id)) {
        showDashboard();
        showToast("This system was deleted in another tab.");
        return;
    }
    openReview(id);
    focusSystemStatus();
    if (saved !== null) showToast(saved ? "System status saved." : "Status changed for this tab only.");
    else showToast("This system changed in another tab. Review its latest status.");
}

function focusSystemStatus() {
    const heading = $(".system-history h3");
    heading.tabIndex = -1;
    heading.focus();
}
function reviewAdvice(common, consistency) { if (consistency < 60) return "Reduce the next planning cycle and begin with Reduced Mode. Keep overdue tasks out of the restart."; if (/phone|distract/i.test(common)) return "Add a phone-away trigger before every session."; return "Keep the current workload. Change only the part that repeatedly created friction."; }
function mostCommon(items) { return items.sort((a,b) => items.filter(x => x === b).length - items.filter(x => x === a).length)[0]; }
function showDashboard() {
    dismissCompletion();
    if (location.hash.startsWith("#review-") || location.hash.startsWith("#task-")) history.replaceState(null, "", "#systems");
    $("#systemsDashboard").hidden = false;
    $("#builderForm").hidden = true;
    $("#dailySystemView").hidden = true;
    $("#reviewSystemView").hidden = true;
    renderDashboard();
}
function formatDate(value) { if (!value) return "Flexible"; const date = new Date(`${value}T12:00:00`); return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "'":"&#39;", '"':"&quot;" })[char]); }
function showToast(message) { const toast = $("#toast"); toast.textContent = message; toast.hidden = false; clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.hidden = true, 3400); }
