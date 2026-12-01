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
