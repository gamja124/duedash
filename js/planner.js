/* DueDash — Planner page: add / filter / complete / delete assignments. */
(() => {
  const form = document.getElementById("task-form");
  const list = document.getElementById("task-list");
  const emptyState = document.getElementById("empty-state");
  const searchInput = document.getElementById("search");
  const courseSelect = document.getElementById("course-filter");
  const sortSelect = document.getElementById("sort");
  const statusButtons = document.querySelectorAll("#status-filter button");
  const courseOptions = document.getElementById("course-options");

  const state = { status: "active", search: "", course: "all", sort: "due" };
  const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

  // Default due date: tomorrow 23:59 (most assignments close at midnight).
  function resetDueDefault() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(23, 59, 0, 0);
    form.due.value = toLocalInput(d);
  }

  function validate(data) {
    const errors = {};
    if (!data.title.trim()) errors.title = "Please enter an assignment title.";
    if (!data.due) errors.due = "Please choose a due date.";
    if (data.hours !== "" && (isNaN(data.hours) || Number(data.hours) < 0 || Number(data.hours) > 100)) {
      errors.hours = "Estimated hours must be between 0 and 100.";
    }
    return errors;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = {
      title: form.title.value,
      course: form.course.value.trim() || "General",
      due: form.due.value,
      priority: form.priority.value,
      hours: form.hours.value,
    };
    const errors = validate(data);
    form.querySelectorAll(".error-text").forEach((el) => (el.textContent = errors[el.dataset.for] || ""));
    if (Object.keys(errors).length) return;

    Store.addTask({ ...data, title: data.title.trim(), hours: data.hours === "" ? 0 : Number(data.hours) });
    form.reset();
    resetDueDefault();
    form.title.focus();
    showToast("Assignment added ✓");
    render();
  });

  statusButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      statusButtons.forEach((b) => b.classList.toggle("active", b === btn));
      state.status = btn.dataset.status;
      render();
    })
  );
  searchInput.addEventListener("input", () => { state.search = searchInput.value.toLowerCase(); render(); });
  courseSelect.addEventListener("change", () => { state.course = courseSelect.value; render(); });
  sortSelect.addEventListener("change", () => { state.sort = sortSelect.value; render(); });

  // Event delegation for per-task buttons.
  list.addEventListener("click", (e) => {
    const item = e.target.closest(".task");
    if (!item) return;
    const id = item.dataset.id;
    if (e.target.matches('input[type="checkbox"]')) {
      Store.updateTask(id, { done: e.target.checked });
      showToast(e.target.checked ? "Nice work! Marked as done 🎉" : "Moved back to active");
      render();
    } else if (e.target.closest("[data-action='delete']")) {
      const task = Store.getTasks().find((t) => t.id === id);
      if (task && confirm(`Delete "${task.title}"?`)) {
        Store.deleteTask(id);
        showToast("Assignment deleted");
        render();
      }
    }
  });

  document.getElementById("load-samples").addEventListener("click", () => {
    Store.loadSamples();
    showToast("Sample assignments loaded");
    render();
  });

  function renderCourseFilter(tasks) {
    const courses = [...new Set(tasks.map((t) => t.course))].sort();
    if (!courses.includes(state.course)) state.course = "all";
    courseSelect.innerHTML =
      `<option value="all">All courses</option>` +
      courses.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
    courseSelect.value = state.course;
    courseOptions.innerHTML = courses.map((c) => `<option value="${escapeHTML(c)}"></option>`).join("");
  }

  function renderStats(tasks) {
    const now = Date.now();
    const weekEnd = now + 7 * 864e5;
    const active = tasks.filter((t) => !t.done);
    const done = tasks.length - active.length;
    const overdue = active.filter((t) => new Date(t.due).getTime() < now).length;
    const thisWeek = active.filter((t) => { const d = new Date(t.due).getTime(); return d >= now && d <= weekEnd; }).length;
    document.getElementById("stat-active").textContent = active.length;
    document.getElementById("stat-week").textContent = thisWeek;
    document.getElementById("stat-overdue").textContent = overdue;
    document.getElementById("stat-hours").textContent = active.reduce((s, t) => s + (Number(t.hours) || 0), 0);
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    document.getElementById("progress-text").textContent = `${done} / ${tasks.length} completed (${pct}%)`;
    document.getElementById("progress-bar").style.width = pct + "%";
  }

  function render() {
    const tasks = Store.getTasks();
    renderCourseFilter(tasks);
    renderStats(tasks);

    let view = tasks.filter((t) => {
      if (state.status === "active" && t.done) return false;
      if (state.status === "done" && !t.done) return false;
      if (state.course !== "all" && t.course !== state.course) return false;
      if (state.search && !`${t.title} ${t.course}`.toLowerCase().includes(state.search)) return false;
      return true;
    });

    view.sort((a, b) => {
      if (state.sort === "priority") {
        const diff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (diff) return diff;
      }
      return new Date(a.due) - new Date(b.due);
    });

    list.innerHTML = view
      .map((t) => {
        const info = dueInfo(t);
        const focus = t.focusMinutes ? ` · ⏱ ${t.focusMinutes} min focused` : "";
        return `
        <li class="task urgency-${info.level} ${t.done ? "done" : ""}" data-id="${t.id}">
          <input type="checkbox" ${t.done ? "checked" : ""} aria-label="Mark ${escapeHTML(t.title)} as done" />
          <div>
            <div class="task-title">${escapeHTML(t.title)}</div>
            <div class="task-meta">
              <span>📚 ${escapeHTML(t.course)}</span>
              <span>🗓 ${formatDue(t.due)}</span>
              <span>~${t.hours || 0}h${focus}</span>
            </div>
          </div>
          <div class="task-actions">
            <span class="badge badge-${t.priority}">${t.priority}</span>
            <span class="dday ${info.level}">${info.label}</span>
            <a class="btn btn-ghost btn-sm" href="focus.html?task=${t.id}" title="Start a focus session">Focus</a>
            <button class="btn btn-danger btn-sm" data-action="delete" aria-label="Delete">✕</button>
          </div>
        </li>`;
      })
      .join("");

    const messages = {
      none: "No assignments yet. Add your first one on the left, or load sample data.",
      filtered: "No assignments match the current filters.",
    };
    emptyState.hidden = view.length > 0;
    emptyState.querySelector("p").textContent = tasks.length ? messages.filtered : messages.none;
    document.getElementById("load-samples").hidden = tasks.length > 0;
  }

  resetDueDefault();
  render();
  // Re-render every minute so D-day / "hours left" labels stay accurate.
  setInterval(render, 60 * 1000);
})();
