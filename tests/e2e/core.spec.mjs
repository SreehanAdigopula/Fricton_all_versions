import { expect, expireRegularTimer, keepReviewedSession, getState, openFocus, openFresh, seedState, test } from "./helpers.mjs";

test.describe("Friction core focus workflow", () => {
    test("fresh startup and primary navigation", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);

        await expect(page).toHaveTitle("Friction: Adaptor");
        await expect(page.getByRole("heading", { name: "Friction" })).toBeVisible();
        await expect(page.locator("#tabHome")).toHaveClass(/is-active/);
        await expect(page.getByRole("button", { name: "System Builder", exact: true })).toBeEnabled();

        await openFocus(page);
        await expect(page.locator("#timerDisplay")).toHaveText("30:00");
        await page.getByRole("button", { name: "Pet", exact: true }).click();
        await expect(page.locator("#panel-pet")).toBeVisible();
        await page.getByRole("button", { name: "Settings", exact: true }).click();
        await expect(page.locator("#panel-settings")).toBeVisible();
        await page.reload();
        await expect(page.locator("#panel-settings")).toBeVisible();
    });

    test("the 50-minute cap applies to saved durations and clean streak rewards", async ({ appPage: { page } }) => {
        await openFresh(page, { activeTab: "focus", sessionDuration: 60, successStreak: 2 });
        await expect(page.locator("#timerDisplay")).toHaveText("50:00");
        await page.locator("#startBtn").click();
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        const state = await getState(page);
        expect(state.sessionDuration).toBe(50);
        expect(state.cleanStreakBonusSessionsLeft).toBe(0);
        expect(state.sessionHistory[0].minutes).toBe(50);
    });

    test("a device notification failure still leaves the expired session ready for review", async ({ appPage: { page } }) => {
        await page.addInitScript(() => {
            window.timerAlertAttempts = 0;
            window.Notification = class {
                static permission = "granted";
                constructor() {
                    window.timerAlertAttempts += 1;
                    throw new TypeError("Device notifications are unavailable.");
                }
            };
        });
        await openFresh(page, { activeTab: "focus" });
        await page.clock.install();
        await page.locator("#startBtn").click();
        await expect(page.locator("#sessionStatus")).toHaveText("Running");
        await page.clock.fastForward(30 * 60_000);
        await expect(page.locator("#sessionStatus")).toHaveText("Awaiting Result");
        expect(await page.evaluate(() => window.timerAlertAttempts)).toBe(1);
        expect((await getState(page)).sessionState).toBe("awaiting-result");
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        await expect(page.locator(".session-success")).toContainText("Nice work, session completed!");
    });

    test("weekly reset requires exact confirmation and keeps lifetime and pet growth", async ({ appPage: { page } }) => {
        await openFresh(page, {
            weeklyCompleted: 5, weeklySessionCount: 6, weeklyDistractionTotal: 9, weeklyBreakTotal: 4,
            totalCompletedSessions: 14, totalFailedSessions: 4, totalDistractionCount: 19, totalBreakCount: 8,
            petLevel: 2, petStressed: true, petStressDistractions: 2, petStressFailures: 1,
            nextPetRewardThreshold: 10, parkingLot: ["Read chapter two"],
            sessionHistory: [{ endedAt: Date.now(), result: "completed", minutes: 25 }]
        });
        const reset = page.locator("#resetWeekBtn");
        const dialog = page.getByRole("dialog", { name: "Reset this week?" });
        const confirm = dialog.getByRole("button", { name: "Confirm Weekly Reset" });
        const input = dialog.getByRole("textbox");
        await reset.click();
        await expect(input).toBeFocused();
        await expect(confirm).toBeDisabled();
        for (const value of ["reset", "RESET "]) {
            await input.fill(value);
            await expect(confirm).toBeDisabled();
        }
        await input.press("Escape");
        await expect(dialog).toBeHidden();
        expect((await getState(page)).weeklyCompleted).toBe(5);

        await page.locator("#tabFocus").click();
        await page.locator("#startBtn").click();
        await page.locator("#distractedBtn").click();
        await page.locator("#breakBtn").click();
        await page.locator("#tabHome").click();
        await reset.click();
        await expect(input).toHaveValue("");
        await input.fill("RESET");
        await confirm.click();
        await expect.poll(() => getState(page)).toMatchObject({
            weeklyCompleted: 0, weeklySessionCount: 0, weeklyDistractionTotal: 0, weeklyBreakTotal: 0,
            totalCompletedSessions: 14, totalFailedSessions: 4, totalDistractionCount: 19, totalBreakCount: 8,
            petLevel: 2, petStressed: false, petGrowthCredit: 5, nextPetRewardThreshold: 10,
            petStressDistractions: 0, petStressFailures: 0, parkingLot: ["Read chapter two"], sessionState: "idle"
        });
        expect((await getState(page)).sessionHistory).toHaveLength(1);
        await page.reload({ waitUntil: "domcontentloaded" });
        await expect(page.locator("#homePetSummary")).toContainText("Teen");
    });

    test("adaptive coach displays all seven modes with bounded recommendations", async ({ appPage: { page } }) => {
        test.setTimeout(60_000);
        await openFresh(page);
        await expect(page.locator("#adaptiveHomeSummary")).toContainText("Learning Mode");
        const scenarios = [
            ["Recovery Mode", { failStreak: 2, totalFailedSessions: 2 }],
            ["Distraction Reset", { totalCompletedSessions: 3, totalDistractionCount: 6 }],
            ["Energy Saver", { totalCompletedSessions: 3, totalBreakCount: 6 }],
            ["Deep Work Stretch", { totalCompletedSessions: 4, successStreak: 3 }],
            ["Steady Builder", { totalCompletedSessions: 4 }],
            ["Gentle Restart", { totalCompletedSessions: 1, totalFailedSessions: 2 }]
        ];
        for (const [label, seed] of scenarios) {
            await seedState(page, { activeTab: "focus", ...seed });
            await page.locator("#startBtn").click();
            await page.locator("#breakBtn").click();
            await expect(page.locator("#adaptiveFocusTip")).toContainText(label);
            const { adaptiveProfile } = await getState(page);
            expect(adaptiveProfile.focusStyle).toBe(label);
            expect(adaptiveProfile.recommendedMinutes).toBeGreaterThanOrEqual(10);
            expect(adaptiveProfile.recommendedMinutes).toBeLessThanOrEqual(50);
        }
    });

    test("timer starts, counts down, survives reload, and expires", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);
        await openFocus(page);

        await page.locator("#startBtn").click();
        await expect(page.locator("#startBtn")).toBeDisabled();
        await expect(page.locator("#sessionStatus")).toHaveText("Running");
        await expect(page.locator("#timerDisplay")).not.toHaveText("30:00");
        const running = await getState(page);
        expect(running.timerEndsAt - running.timerStartedAt).toBe(1_800_000);
        expect(running.sessionState).toBe("running");

        await page.reload();
        await expect(page.locator("#sessionStatus")).toHaveText("Running");

        const expired = {
            ...await getState(page),
            activeTab: "focus",
            sessionState: "running",
            timerStartedAt: Date.now() - 31 * 60_000,
            timerEndsAt: Date.now() - 1_000,
            timeLeft: 1
        };
        await seedState(page, expired);
        await expect(page.locator("#sessionStatus")).toHaveText("Awaiting Result");
        await expect(page.locator("#timerDisplay")).toHaveText("0:00");
        await expect(page.locator("#completeBtn")).toBeEnabled();
    });

    test("session controls reject idle actions and record a mixed completion", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);
        await openFocus(page);

        for (const id of ["#completeBtn", "#distractedBtn", "#breakBtn", "#failBtn"]) {
            await expect(page.locator(id)).toBeDisabled();
        }

        await page.locator("#startBtn").click();
        await page.locator("#distractedBtn").click();
        await page.locator("#breakBtn").click();
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);

        const state = await getState(page);
        expect(state.sessionState).toBe("idle");
        expect(state.weeklyCompleted).toBe(1);
        expect(state.totalCompletedSessions).toBe(1);
        expect(state.totalDistractionCount).toBe(1);
        expect(state.totalBreakCount).toBe(1);
        expect(state.weeklyDistractionTotal).toBe(1);
        expect(state.weeklyBreakTotal).toBe(1);
        expect(state.successStreak).toBe(0);
        await expect(page.locator("#weeklyDistractions")).toHaveText("1.00");
        await expect(page.locator("#distractionInfo")).toHaveText("1");
        await expect(page.locator("#breakInfo")).toHaveText("1");
    });

    test("break pauses and resumes the timer and previously playing study audio", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);
        await openFocus(page);
        await page.locator("#startBtn").click();
        await page.locator("#environmentPlayBtn").click();
        await page.waitForTimeout(1_100);

        await page.locator("#breakBtn").click();
        let state = await getState(page);
        const pausedAt = state.timeLeft;
        expect(state.sessionState).toBe("paused");
        expect(state.currentBreakCount).toBe(1);
        expect(state.totalBreakCount).toBe(1);
        expect(state.focusEnvironment.isPlaying).toBe(false);
        expect(state.resumeEnvironmentAfterBreak).toBe(true);
        await expect(page.locator("#breakBtn")).toHaveText("Resume");
        await expect(page.locator("#sessionStatus")).toHaveText("Paused");
        await expect(page.locator("#distractedBtn")).toBeDisabled();
        await expect(page.locator("#environmentPlayBtn")).toBeDisabled();

        await page.waitForTimeout(1_100);
        state = await getState(page);
        expect(state.timeLeft).toBe(pausedAt);

        await page.reload();
        await expect(page.locator("#sessionStatus")).toHaveText("Paused");
        await expect(page.locator("#timerDisplay")).toHaveText(`${Math.floor(pausedAt / 60)}:${String(pausedAt % 60).padStart(2, "0")}`);
        await page.locator("#breakBtn").click();
        state = await getState(page);
        expect(state.sessionState).toBe("running");
        expect(state.currentBreakCount).toBe(1);
        expect(state.totalBreakCount).toBe(1);
        expect(state.focusEnvironment.isPlaying).toBe(true);
        expect(state.resumeEnvironmentAfterBreak).toBe(false);
        await expect(page.locator("#breakBtn")).toHaveText("Break");
        await expect(page.locator("#timerDisplay")).not.toHaveText(
            `${Math.floor(pausedAt / 60)}:${String(pausedAt % 60).padStart(2, "0")}`
        );
    });

    test("weekly distraction and break cards include active events and survive completion", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);
        await openFocus(page);
        await page.locator("#startBtn").click();
        await page.locator("#distractedBtn").click();
        await page.locator("#distractedBtn").click();
        await page.locator("#distractedBtn").click();
        await page.locator("#breakBtn").click();

        await page.locator("#tabHome").click();
        await expect(page.locator("#distractionInfo")).toHaveText("3");
        await expect(page.locator("#breakInfo")).toHaveText("1");

        await page.locator("#tabFocus").click();
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        await page.locator("#tabHome").click();
        await expect(page.locator("#distractionInfo")).toHaveText("3");
        await expect(page.locator("#breakInfo")).toHaveText("1");

        const state = await getState(page);
        expect(state.weeklyDistractionTotal).toBe(3);
        expect(state.weeklyBreakTotal).toBe(1);
        expect(state.currentDistractionCount).toBe(0);
        expect(state.currentBreakCount).toBe(0);
    });

    test("distraction and break thresholds apply one bounded penalty", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);
        await openFocus(page);
        await page.locator("#startBtn").click();
        for (let index = 0; index < 3; index += 1) await page.locator("#distractedBtn").click();
        let state = await getState(page);
        expect(state.sessionDuration).toBe(10);
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        state = await getState(page);
        expect(state.sessionDuration).toBe(10);

        await openFresh(page);
        await openFocus(page);
        await page.locator("#startBtn").click();
        for (let index = 0; index < 3; index += 1) {
            await page.locator("#breakBtn").click();
            if (index < 2) await page.locator("#breakBtn").click();
        }
        state = await getState(page);
        expect(state.sessionDuration).toBe(25);
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        state = await getState(page);
        expect(state.sessionDuration).toBe(25);
    });

    test("failures never reduce a session by more than one step per result", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);
        await openFocus(page);

        await page.locator("#startBtn").click();
        await page.locator("#failBtn").click();
        await keepReviewedSession(page);
        let state = await getState(page);
        expect(state.sessionDuration).toBe(30);
        expect(state.failStreak).toBe(1);

        await page.locator("#startBtn").click();
        await page.locator("#failBtn").click();
        await keepReviewedSession(page);
        state = await getState(page);
        expect(state.sessionDuration).toBe(25);
        expect(state.failStreak).toBe(2);
        expect(state.totalFailedSessions).toBe(2);
    });

    test("clean streak bonus lasts exactly two following sessions", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);
        await openFocus(page);

        for (let index = 0; index < 3; index += 1) {
            await page.locator("#startBtn").click();
            await expireRegularTimer(page);
            await page.locator("#completeBtn").click();
            await keepReviewedSession(page);
        }
        let state = await getState(page);
        expect(state.sessionDuration).toBe(35);
        expect(state.cleanStreakBonusSessionsLeft).toBe(2);
        expect(state.adaptiveProfile.recommendedMinutes).toBe(35);

        await page.locator("#startBtn").click();
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        state = await getState(page);
        expect(state.sessionDuration).toBe(35);
        expect(state.cleanStreakBonusSessionsLeft).toBe(1);

        await page.locator("#startBtn").click();
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        state = await getState(page);
        expect(state.sessionDuration).toBe(30);
        expect(state.cleanStreakBonusSessionsLeft).toBe(0);
        expect(state.adaptiveProfile.recommendedMinutes).toBe(30);
    });

    test("pet grows, becomes stressed from kept distractions, and recovers", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page, {
            weeklyCompleted: 4,
            weeklySessionCount: 4,
            weeklyDistractionTotal: 0,
            totalCompletedSessions: 4,
            nextPetRewardThreshold: 5,
            petLevel: 1,
            activeTab: "focus"
        });
        await page.locator("#startBtn").click();
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        let state = await getState(page);
        expect(state.petLevel).toBe(2);
        expect(state.nextPetRewardThreshold).toBe(10);
        await seedState(page, { ...state, weeklyCompleted: 9, weeklySessionCount: 9, totalCompletedSessions: 9 });
        await page.locator("#startBtn").click();
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        state = await getState(page);
        expect(state.petLevel).toBe(3);

        await seedState(page, { ...state, activeTab: "focus", petStressDistractions: 8 });
        await page.locator("#startBtn").click();
        await page.locator("#distractedBtn").click();
        expect((await getState(page)).petStressed).toBe(false);
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        expect(await getState(page)).toMatchObject({ petLevel: 3, petStressed: true, petStressDistractions: 0 });
        await page.locator("#tabPet").click();
        await expect(page.locator("#petLevelDisplay")).toContainText("Stressed Dragon Adult");

        await page.locator("#tabFocus").click();
        await page.locator("#startBtn").click();
        await expireRegularTimer(page);
        await page.locator("#completeBtn").click();
        await keepReviewedSession(page);
        expect(await getState(page)).toMatchObject({ petLevel: 3, petStressed: false, petStressFailures: 0 });
    });

    test("all pet appearances render in the stressed Baby form", async ({ appPage }) => {
        test.setTimeout(60_000);
        const { page } = appPage;
        await openFresh(page, { petLevel: 1, petStressed: true });
        await page.getByRole("button", { name: "Settings", exact: true }).click();
        const pets = await page.locator("#petAppearanceSelect option").evaluateAll(options => options.map(option => option.value));

        for (const pet of pets) {
            await page.locator("#petAppearanceSelect").selectOption(pet);
            await page.getByRole("button", { name: "Pet", exact: true }).click();
            await expect(page.locator(".pet-sketch img.pet-art")).toBeVisible();
            await expect.poll(() => page.locator(".pet-sketch img.pet-art").evaluate(image => image.naturalWidth)).toBe(320);
            await expect(page.locator(".pet-portrait")).toHaveAttribute("data-mood", "sad");
            await expect(page.locator(".pet-portrait")).toHaveAttribute("data-pet", pet);
            if (pet === "loki") {
                await expect(page.locator(".level-card strong")).toHaveText([
                    "Baby Loki", "Evil Loki", "Good Loki (TVA)", "Time-Slip Master Loki",
                    "God of Stories Loki", "Stressed Baby Loki"
                ]);
            }
            await page.getByRole("button", { name: "Settings", exact: true }).click();
        }
    });

    for (const retiredPet of ["unicorn", "cow"]) {
        test(`a saved ${retiredPet} switches to Horsy and keeps its level`, async ({ appPage: { page } }) => {
            await openFresh(page, { petLevel: 3, settings: { petAppearance: retiredPet } });
            await page.getByRole("button", { name: "Pet", exact: true }).click();
            await expect(page.locator(".pet-portrait")).toHaveAttribute("data-pet", "horse");
            await expect(page.locator("#petLevelDisplay")).toContainText("Level 3");
            await page.getByRole("button", { name: "Settings", exact: true }).click();
            await expect(page.locator("#petAppearanceSelect")).toHaveValue("horse");
            await expect(page.locator(`#petAppearanceSelect option[value="${retiredPet}"]`)).toHaveCount(0);
        });
    }

    test("all 200 pet illustrations decode", async ({ appPage: { page } }) => {
        await openFresh(page);
        const definitions = await page.evaluate(async () => {
            const { petArtwork } = await import("/pet-art.js");
            const urls = [];
            for (const { value: pet } of document.querySelectorAll("#petAppearanceSelect option")) {
                for (const stage of ["baby", "teen", "adult", "evolved", "full"]) {
                    const moods = ["evolved", "full"].includes(stage) ? ["steady"] : ["steady", "sad"];
                    for (const mood of moods) {
                        const template = document.createElement("template");
                        template.innerHTML = petArtwork(pet, stage, mood);
                        urls.push(template.content.firstElementChild.getAttribute("src"));
                    }
                }
            }
            return Promise.all(urls.map(async url => {
                const image = new Image();
                image.src = url;
                await image.decode();
                return { url, width: image.naturalWidth, height: image.naturalHeight };
            }));
        });
        expect(definitions).toHaveLength(200);
        expect(new Set(definitions.map(image => image.url)).size).toBe(definitions.length);
        expect(definitions.every(({ width, height }) => width === 320 && height === 320)).toBe(true);
    });

    test("parking lot caps, deduplicates, persists, dismisses, and clears", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);
        await openFocus(page);
        const input = page.locator("#parkingLotInput");

        await input.fill("   ");
        await page.locator("#parkThoughtBtn").click();
        expect((await getState(page)).parkingLot).toEqual([]);

        for (const thought of ["one", "two", "three", "four", "five", "six"]) {
            await input.fill(thought);
            await page.locator("#parkThoughtBtn").click();
        }
        let state = await getState(page);
        expect(state.parkingLot).toEqual(["six", "five", "four", "three", "two"]);
        await input.fill("four");
        await page.locator("#parkThoughtBtn").click();
        state = await getState(page);
        expect(state.parkingLot).toEqual(["four", "six", "five", "three", "two"]);

        await page.reload();
        await page.locator("#parkingLotList li").first().getByRole("button", { name: "Dismiss" }).click();
        expect((await getState(page)).parkingLot).toEqual(["six", "five", "three", "two"]);
        page.once("dialog", dialog => dialog.dismiss());
        await page.locator("#clearParkingLotBtn").click();
        expect((await getState(page)).parkingLot).toEqual(["six", "five", "three", "two"]);
        page.once("dialog", dialog => dialog.accept());
        await page.locator("#clearParkingLotBtn").click();
        expect((await getState(page)).parkingLot).toEqual([]);
    });

    test("settings persist and local reset requires exact CLEAR", async ({ appPage }) => {
        const { page } = appPage;
        await openFresh(page);
        await page.getByRole("button", { name: "Settings", exact: true }).click();
        await page.locator("#themeSelect").selectOption("forest");
        await page.locator("#shapeSelect").selectOption("orbit");
        await page.locator("#motionBackgroundToggle").check();
        await page.locator("#hintsToggle").uncheck();
        await page.locator("#petAppearanceSelect").selectOption("owl");
        await page.reload();
        let state = await getState(page);
        expect(state.settings).toMatchObject({ theme: "forest", backgroundShape: "orbit", motionBackground: true, showHints: false, petAppearance: "owl" });

        await page.evaluate(() => {
            localStorage.setItem("unrelated-test-key", "keep");
            localStorage.setItem("friction-system-builder-v1", JSON.stringify({ systems: [{ name: "Fictional study plan" }] }));
        });
        await page.locator("#signOutBtn").click();
        await page.locator("#resetDataInput").fill("clear");
        await expect(page.locator("#confirmResetDataBtn")).toBeDisabled();
        await page.locator("#resetDataInput").fill("CLEAR");
        await expect(page.locator("#confirmResetDataBtn")).toBeEnabled();
        await Promise.all([
            page.waitForNavigation(),
            page.locator("#confirmResetDataBtn").click()
        ]);
        state = await getState(page);
        expect(state).toBeNull();
        await expect(page.locator("#themeSelect")).toHaveValue("classic");
        await expect(page.locator("body")).not.toHaveClass(/theme-forest/);
        await expect(page.locator("#timerDisplay")).toHaveText("30:00");
        expect(await page.evaluate(() => localStorage.getItem("unrelated-test-key"))).toBe("keep");
        expect(await page.evaluate(() => localStorage.getItem("friction-system-builder-v1"))).toBeNull();
    });
});
