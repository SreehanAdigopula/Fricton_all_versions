export const SYSTEM_KEY = "friction-system-builder-v1";
export const APP_KEY = "friction-v1-state";
export const SYSTEM_STATUSES = {
    "in-progress": "In progress",
    completed: "Completed",
    failed: "Failed"
};

export function isTodoId(value) {
    return typeof value === "string" && /^(?:[a-f\d-]{36}|legacy-\d{1,2})$/.test(value);
}

export function readTodoTasks(source) {
    const existing = Array.isArray(source.todoTasks);
    const records = existing ? source.todoTasks : Array.isArray(source.taskParking) ? source.taskParking : [];
    const result = [];
    for (const [index, record] of records.slice(0, 50).entries()) {
        const id = existing ? record?.id : `legacy-${index}`;
        const value = existing ? record?.text : record;
        const text = typeof value === "string" ? value.trim().slice(0, 160) : "";
        if (!isTodoId(id) || !text || result.some(task => task.id === id || task.text === text)) continue;
        const done = existing ? record.done === true : Array.isArray(source.completedParkingTasks) && source.completedParkingTasks.includes(text);
        result.push({ id, text, done, ...(Number.isFinite(record?.systemCompletedAt)
            && record.systemCompletedAt > 0 ? { systemCompletedAt: record.systemCompletedAt } : {}) });
    }
    return result;
}

export function applyFinishedTodoSystems(tasks, systems) {
    let changed = false;
    for (const system of systems) {
        const task = tasks.find(item => item.id === system?.sourceTaskId);
        if (!task) continue;
        const completion = readSystemStatusHistory(system).find(entry => entry.status === "completed");
        if (!completion || completion.at <= (task.systemCompletedAt ?? 0)) continue;
        task.systemCompletedAt = completion.at;
        task.done = true;
        changed = true;
    }
    return changed;
}

export function systemLines(value, limit = 12) {
    const text = Array.isArray(value) ? value.join("\n") : String(value || "");
    return [...new Set(text.split("\n").map(item => item.trim().slice(0, 220)).filter(Boolean))].slice(0, limit);
}

export function readSystemStatusHistory(system) {
    if (!Array.isArray(system.statusHistory)) return [];
    return system.statusHistory.filter(entry =>
        entry && Object.hasOwn(SYSTEM_STATUSES, entry.status)
        && Number.isFinite(entry.at) && entry.at > 0 && entry.at <= 8.64e15
    ).slice(0, 50).map(({ status, at }) => ({ status, at }));
}

export function getSystemStatus(system, history = readSystemStatusHistory(system)) {
    if (history.length) return history[0].status;
    return Object.hasOwn(SYSTEM_STATUSES, system.status) ? system.status : "in-progress";
}

export function getSystemChecklist(system) {
    const actions = systemLines(system.weeklyActions);
    const checked = new Set(Array.isArray(system.completedActions) ? system.completedActions
        .filter(item => typeof item === "string").map(item => item.trim().slice(0, 220)) : []);
    const completed = actions.filter(action => checked.has(action));
    return { actions, completed, allDone: actions.length > 0 && completed.length === actions.length };
}

export function setSystemStatus(system, status) {
    const history = readSystemStatusHistory(system);
    const previous = getSystemStatus(system, history);
    if (previous === status) return false;
    const at = Math.max(Date.now(), (history[0]?.at ?? 0) + 1);
    if (!history.length) {
        const startedAt = system.createdAt > 0 && system.createdAt <= at ? Number(system.createdAt) : at;
        history.push({ status: previous, at: startedAt });
    }
    system.statusHistory = [{ status, at }, ...history].slice(0, 50);
    system.status = status;
    system.updatedAt = at;
    return true;
}

export function finishSystemIfReady(system) {
    return getSystemStatus(system) === "in-progress"
        && getSystemChecklist(system).allDone && setSystemStatus(system, "completed");
}

export function isCreditId(value) {
    return typeof value === "string" && /^(?:[a-f\d-]{36}|legacy-\d+(?:\.\d+)?)$/.test(value);
}

export function readCreditReceipts(system) {
    if (!system.creditReceipts || typeof system.creditReceipts !== "object") return {};
    return Object.fromEntries(Object.entries(system.creditReceipts).filter(([id, finished]) =>
        isCreditId(id) && typeof finished === "boolean"));
}

export const MAX_SYSTEMS = 20;
export const obstacles = [
    "The task feels too large", "I do not know where to begin", "My phone distracts me",
    "I procrastinate until it is too late", "I lose motivation after a few days", "Schoolwork makes me too tired",
    "My schedule changes frequently", "I create unrealistic plans", "Missing one day makes me give up",
    "I forget what I planned", "I do not see progress quickly", "My work environment is not helpful"
];

export function sanitizeSystemStore(rawStore) {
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
