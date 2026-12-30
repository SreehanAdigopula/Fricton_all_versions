import test from "node:test";
import assert from "node:assert/strict";
import { completeStreakDay, localDay, readSharedStart, replaceBackupRecords, streakForToday, studyRecap } from "../focus-progress.js";

test("each local day counts once, freezes cover missed dates, and the seventh workday refills", () => {
    const day = localDay(new Date(2027, 2, 13, 11).getTime());
    let streak = completeStreakDay(null, day);
    assert.equal(completeStreakDay(streak, day), streak);
    assert.equal(localDay(new Date(2027, 2, 14, 11).getTime()), day + 1);
    assert.deepEqual(streakForToday(streak, day + 2), { ...streak, checkedThrough: day + 1, freezes: 1, frozen: true });
    assert.equal(streakForToday(streak, day + 3).freezes, 0);
    assert.equal(streakForToday(streak, day + 4).count, 0);
    streak = completeStreakDay(streak, day + 2);
    for (let offset = 3; offset <= 7; offset += 1) streak = completeStreakDay(streak, day + offset);
    assert.equal(streak.count, 7);
    assert.equal(streak.freezes, 2);
    assert.equal(streak.credit, 0);
    assert.equal(completeStreakDay(streak, day + 1), streak);
});

test("recap denominator uses only kept outcomes this week and reports missing metadata", () => {
    const monday = localDay(new Date(2027, 1, 1, 12).getTime());
    const entries = [
        { endedDay: monday, minutes: 30, startHour: 9, startTool: "quiet", result: "completed" },
        { endedDay: monday + 1, minutes: 30, startHour: 10, result: "failed" },
        { endedDay: monday - 1, minutes: 30, result: "completed" },
        { endedDay: monday, result: "deleted" }
    ];
    assert.deepEqual(studyRecap(entries, monday + 1), {
        total: 2, completed: 1, groups: [
            [{ label: "30 min", total: 2, completed: 1 }],
            [{ label: "Morning", total: 2, completed: 1 }],
            [{ label: "Take ten quiet minutes", total: 1, completed: 1 }, { label: "Tool unavailable", total: 1, completed: 0 }]
        ]
    });
});

test("shared starts validate duration and use the same absolute start on both devices", () => {
    assert.deepEqual(readSharedStart("#together?start=1801602000000&minutes=25&task=Read+one+page"), { start: 1801602000000, minutes: 25, task: "Read one page" });
    assert.equal(readSharedStart("#together?start=1801602000000&minutes=200"), null);
    assert.equal(readSharedStart("#together?minutes=25"), null);
});

test("a failed backup write restores earlier records and leaves unrelated data intact", () => {
    const entries = new Map([["app", "old"], ["notes", "note"], ["other", "untouched"]]);
    const storage = {
        getItem: key => entries.get(key) ?? null,
        setItem(key, value) {
            if (key === "app" && value === "bad") throw new Error("Quota exceeded");
            entries.set(key, value);
        },
        removeItem: key => entries.delete(key)
    };
    assert.throws(() => replaceBackupRecords(storage, [["notes", null], ["systems", "new"], ["app", "bad"]]), /previous data was kept/);
    assert.deepEqual(Object.fromEntries(entries), { app: "old", notes: "note", other: "untouched" });
    replaceBackupRecords(storage, [["notes", null], ["systems", "new"], ["app", "restored"]]);
    assert.deepEqual(Object.fromEntries(entries), { app: "restored", systems: "new", other: "untouched" });
});
