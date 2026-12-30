const DAY_MS = 86_400_000;
const FREEZE_LIMIT = 2;
const REFILL_DAYS = 7;

export const TOOL_LABELS = {
    messy: "Start messy", friend: "Talk to yourself like a friend", quiet: "Take ten quiet minutes",
    five: "Try five minutes", plan: "Make an if–then plan", distraction: "Clear one distraction"
};

export function localDay(time = Date.now()) {
    const date = new Date(time);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

export function validDay(day) {
    return Number.isInteger(day) && day >= 0 && day <= 100_000_000;
}

export function readDailyStreak(value) {
    if (!validDay(value?.lastDay)) return null;
    const bounded = (number, max, fallback) => Number.isInteger(number) && number >= 0 ? Math.min(number, max) : fallback;
    return {
        lastDay: value.lastDay,
        checkedThrough: validDay(value.checkedThrough) ? Math.max(value.lastDay, value.checkedThrough) : value.lastDay,
        count: bounded(value.count, 100_000_000, 0),
        freezes: bounded(value.freezes, FREEZE_LIMIT, FREEZE_LIMIT),
        credit: bounded(value.credit, REFILL_DAYS - 1, 0),
        frozen: value.count > 0 && value.frozen === true
    };
}

export function streakForToday(previous, today) {
    if (!previous || today - 1 <= previous.checkedThrough) return previous;
    if (!previous.count) return previous;
    const missed = today - 1 - previous.checkedThrough;
    const protectedDays = Math.min(missed, previous.freezes);
    return {
        ...previous,
        checkedThrough: today - 1,
        count: protectedDays === missed ? previous.count : 0,
        freezes: previous.freezes - protectedDays,
        frozen: protectedDays === missed
    };
}

export function completeStreakDay(previous, today) {
    const streak = streakForToday(previous, today);
    if (streak && today <= streak.checkedThrough) return streak;
    const credit = (streak?.credit ?? 0) + 1;
    const earned = credit === REFILL_DAYS ? 1 : 0;
    return {
        lastDay: today, checkedThrough: today, count: (streak?.count ?? 0) + 1,
        freezes: Math.min(FREEZE_LIMIT, (streak?.freezes ?? FREEZE_LIMIT) + earned),
        credit: earned ? 0 : credit, frozen: false
    };
}

export function studyRecap(history, today) {
    const weekStart = today - ((today + 3) % 7);
    const groups = [new Map(), new Map(), new Map()];
    let total = 0;
    let completed = 0;
    for (const entry of history) {
        if (entry.result !== "completed" && entry.result !== "failed") continue;
        const day = entry.endedDay ?? localDay(entry.endedAt);
        if (day < weekStart || day > today) continue;
        total += 1;
        const success = entry.result === "completed" ? 1 : 0;
        completed += success;
        const hour = entry.startHour;
        const time = hour === undefined ? "Start time unavailable"
            : hour < 5 ? "Overnight" : hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening";
        const labels = [`${entry.minutes} min`, time, TOOL_LABELS[entry.startTool] ?? (entry.startTool === "direct" ? "Direct start" : "Tool unavailable")];
        labels.forEach((label, index) => {
            const group = groups[index].get(label) ?? { label, total: 0, completed: 0 };
            group.total += 1;
            group.completed += success;
            groups[index].set(label, group);
        });
    }
    return { total, completed, groups: groups.map(group => [...group.values()].sort((a, b) => b.total - a.total)) };
}

export function readSharedStart(hash) {
    if (!hash.startsWith("#together?")) return null;
    const fields = new URLSearchParams(hash.slice(10));
    const start = Number(fields.get("start"));
    const minutes = Number(fields.get("minutes"));
    if (!Number.isSafeInteger(start) || start <= 0 || start > 8.64e15 - 3_000_000
        || !Number.isInteger(minutes) || minutes < 5 || minutes > 50) return null;
    return { start, minutes, task: (fields.get("task") ?? "").trim().slice(0, 120) };
}

export function replaceBackupRecords(storage, records) {
    const previous = records.map(([key]) => storage.getItem(key));
    let written = 0;
    const write = ([key, value]) => value === null ? storage.removeItem(key) : storage.setItem(key, value);
    try {
        for (const record of records) {
            write(record);
            written += 1;
        }
    } catch (error) {
        let recoveryFailed = false;
        for (const [key] of records.slice(0, written)) {
            try { storage.removeItem(key); }
            catch { recoveryFailed = true; }
        }
        for (let i = written - 1; i >= 0; i -= 1) {
            try { write([records[i][0], previous[i]]); }
            catch { recoveryFailed = true; }
        }
        if (recoveryFailed) throw new Error("Restore was interrupted and recovery could not finish. Use your downloaded backup to restore again.");
        throw new Error("Couldn’t restore the backup. Your previous data was kept.", { cause: error });
    }
}
