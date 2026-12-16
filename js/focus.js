/* DueDash — Focus page: Pomodoro timer linked to a planner assignment. */
(() => {
  const MODES = { focus: 25, short: 5, long: 15 }; // minutes
  const CIRCUMFERENCE = 2 * Math.PI * 115;

  const display = document.getElementById("time");
  const modeLabel = document.getElementById("mode-label");
  const ring = document.querySelector(".timer-ring");
  const ringFg = document.querySelector(".ring-fg");
  const startBtn = document.getElementById("start");
  const resetBtn = document.getElementById("reset");
  const skipBtn = document.getElementById("skip");
  const taskSelect = document.getElementById("task-select");
  const modeButtons = document.querySelectorAll("#mode-tabs button");

  let mode = "focus";
  let total = MODES.focus * 60;
  let remaining = total;
  let endAt = null; // timestamp; using wall-clock avoids drift when the tab is in the background
  let ticker = null;
  let completedFocus = 0;

  ringFg.style.strokeDasharray = CIRCUMFERENCE;

  function fmt(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function paint() {
    display.firstChild.textContent = fmt(remaining);
    ringFg.style.strokeDashoffset = CIRCUMFERENCE * (1 - remaining / total);
    document.title = ticker ? `${fmt(remaining)} · DueDash Focus` : "Focus · DueDash";
  }

  function setMode(next) {
    stop();
    mode = next;
    total = MODES[mode] * 60;
    remaining = total;
    modeButtons.forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    modeLabel.textContent = mode === "focus" ? "Focus" : mode === "short" ? "Short break" : "Long break";
    ring.classList.toggle("break", mode !== "focus");
    paint();
  }

  function start() {
    endAt = Date.now() + remaining * 1000;
    ticker = setInterval(tick, 250);
    startBtn.textContent = "Pause";
    paint();
  }
  function stop() {
    clearInterval(ticker);
    ticker = null;
    startBtn.textContent = "Start";
    document.title = "Focus · DueDash"; // drop the countdown from the tab title when paused
  }
  function tick() {
    remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    paint();
    if (remaining === 0) complete();
  }

  function complete(skipped = false) {
    stop();
    if (mode === "focus") {
      // A skipped session only credits the minutes actually elapsed.
      const minutes = skipped ? Math.floor((total - remaining) / 60) : MODES.focus;
      if (minutes < 1) {
        showToast("Session skipped (less than 1 min, not logged)");
        setMode("short");
        return;
      }
      const taskId = taskSelect.value;
      const task = Store.getTasks().find((t) => t.id === taskId);
      Store.addSession({ taskId: taskId || null, title: task ? task.title : "Free focus", minutes });
      if (task) Store.updateTask(task.id, { focusMinutes: (task.focusMinutes || 0) + minutes });
      completedFocus++;
      showToast(`Focus session complete! +${minutes} min`);
      renderLog();
      setMode(completedFocus % 4 === 0 ? "long" : "short");
    } else {
      showToast("Break over — ready for the next session?");
      setMode("focus");
    }
    beep();
  }

  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.frequency.value = 880;
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch { /* audio not available — ignore */ }
  }

  startBtn.addEventListener("click", () => (ticker ? stop() : start()));
  resetBtn.addEventListener("click", () => setMode(mode));
  skipBtn.addEventListener("click", () => complete(true));
  modeButtons.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));

  function renderTasks() {
    const params = new URLSearchParams(location.search);
    const preselect = params.get("task");
    const active = Store.getTasks().filter((t) => !t.done).sort((a, b) => new Date(a.due) - new Date(b.due));
    taskSelect.innerHTML =
      `<option value="">— Free focus (no assignment) —</option>` +
      active.map((t) => `<option value="${t.id}">${escapeHTML(t.title)} (${escapeHTML(dueInfo(t).label)})</option>`).join("");
    if (preselect && active.some((t) => t.id === preselect)) taskSelect.value = preselect;
    document.getElementById("no-tasks-hint").hidden = active.length > 0;
  }

  function renderLog() {
    const today = new Date().toDateString();
    const sessions = Store.getSessions().filter((s) => new Date(s.endedAt).toDateString() === today);
    const totalMin = sessions.reduce((sum, s) => sum + s.minutes, 0);
    document.getElementById("today-total").textContent = `${totalMin} min`;
    document.getElementById("today-count").textContent = `${sessions.length} session${sessions.length === 1 ? "" : "s"} today`;
    const log = document.getElementById("log");
    log.innerHTML = sessions.length
      ? sessions
          .slice()
          .reverse()
          .map((s) => `<li><span>${escapeHTML(s.title)}</span><span>${new Date(s.endedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })} · ${s.minutes}m</span></li>`)
          .join("")
      : `<li class="empty" style="justify-content:center">No sessions yet today.</li>`;
  }

  // Keyboard shortcut: Space toggles the timer (unless typing in a field).
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(document.activeElement.tagName)) {
      e.preventDefault();
      ticker ? stop() : start();
    }
  });

  renderTasks();
  renderLog();
  setMode("focus");
})();
