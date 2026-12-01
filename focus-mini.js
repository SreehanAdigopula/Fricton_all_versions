export function createFocusMini({ timer, openFocus, actions }) {
    const panel = document.createElement("aside");
    panel.className = "focus-mini";
    panel.setAttribute("aria-label", "Floating focus session");
    panel.hidden = true;
    panel.innerHTML = `
        <div class="focus-mini-heading">
            <span data-session-type>Focus session</span>
            <button class="focus-mini-grip" type="button" aria-label="Move floating timer with arrow keys" title="Drag or use arrow keys">⠿</button>
        </div>
        <p class="focus-mini-context" hidden></p>
        <div class="focus-mini-clock">
            <span data-time aria-label="Time left"></span>
            <span data-status role="status"></span>
        </div>
        <p class="focus-mini-counts"></p>
        <div class="focus-mini-actions">
            <button type="button" data-action="complete">Completed</button>
            <button type="button" data-action="distract">Distracted</button>
            <button type="button" data-action="break">Break</button>
            <button type="button" data-action="fail">Failed</button>
        </div>
        <button class="focus-mini-link" type="button">Open Focus</button>`;
    document.body.append(panel);

    const time = panel.querySelector("[data-time]");
    const type = panel.querySelector("[data-session-type]");
    const context = panel.querySelector(".focus-mini-context");
    const status = panel.querySelector("[data-status]");
    const counts = panel.querySelector(".focus-mini-counts");
    const grip = panel.querySelector(".focus-mini-grip");
    const controls = Object.fromEntries(
        [...panel.querySelectorAll("[data-action]")].map(button => [button.dataset.action, button])
    );
    for (const [name, button] of Object.entries(controls)) {
        button.addEventListener("click", actions[name]);
    }
    panel.querySelector(".focus-mini-link").addEventListener("click", openFocus);

    let timerVisible = false;
    let sessionActive = false;
    let position;
    let drag;

    function move(x, y) {
        const edge = 12;
        position = {
            x: Math.max(edge, Math.min(x, window.innerWidth - panel.offsetWidth - edge)),
            y: Math.max(edge, Math.min(y, window.innerHeight - panel.offsetHeight - edge))
        };
        panel.style.left = `${position.x}px`;
        panel.style.top = `${position.y}px`;
        panel.style.right = "auto";
    }

    function updateVisibility() {
        panel.hidden = !sessionActive || timerVisible;
        if (!panel.hidden && position) move(position.x, position.y);
    }

    if (timer) {
        const observer = new IntersectionObserver(([entry]) => {
            timerVisible = entry.isIntersecting;
            updateVisibility();
        });
        observer.observe(timer);
    }

    grip.addEventListener("pointerdown", event => {
        if (event.button !== 0 || !event.isPrimary) return;
        const bounds = panel.getBoundingClientRect();
        drag = { id: event.pointerId, x: event.clientX - bounds.left, y: event.clientY - bounds.top };
        grip.setPointerCapture(event.pointerId);
    });
    grip.addEventListener("pointermove", event => {
        if (drag?.id === event.pointerId) move(event.clientX - drag.x, event.clientY - drag.y);
    });
    grip.addEventListener("lostpointercapture", () => { drag = null; });
    for (const [key, x, y] of [["ArrowLeft", -16, 0], ["ArrowRight", 16, 0], ["ArrowUp", 0, -16], ["ArrowDown", 0, 16]]) {
        grip.addEventListener("keydown", event => {
            if (event.key !== key) return;
            event.preventDefault();
            const bounds = panel.getBoundingClientRect();
            move(bounds.left + x, bounds.top + y);
        });
    }
    window.addEventListener("resize", updateVisibility);

    return {
        updateTime(value) { time.textContent = value; },
        updateSession(session, label, distractions, breaks, system, task) {
            sessionActive = session !== "idle";
            type.textContent = system ? "System session" : task ? "To-Do session" : "Focus session";
            context.textContent = system ? `${system.name} · ${system.action}` : task?.text ?? "";
            context.hidden = !system && !task;
            if (status.textContent !== label) status.textContent = label;
            counts.textContent = `Distractions ${distractions} · Breaks ${breaks}`;
            controls.distract.disabled = session !== "running";
            controls.break.disabled = session === "awaiting-result";
            controls.break.textContent = session === "paused" ? "Resume" : "Break";
            updateVisibility();
        }
    };
}
