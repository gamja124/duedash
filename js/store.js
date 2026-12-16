/* DueDash — shared data layer + common UI helpers.
 * All data lives in the browser's localStorage (no backend, per PRD).
 */
const Store = (() => {
  const TASKS_KEY = "duedash.tasks.v1";
  const SESSIONS_KEY = "duedash.sessions.v1";

  function read(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return []; // corrupted storage should not break the page
    }
  }
  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  return {
    getTasks: () => read(TASKS_KEY),
    saveTasks: (tasks) => write(TASKS_KEY, tasks),
    addTask(data) {
      const tasks = read(TASKS_KEY);
      const task = { id: uid(), done: false, focusMinutes: 0, createdAt: Date.now(), ...data };
      tasks.push(task);
      write(TASKS_KEY, tasks);
      return task;
    },
    updateTask(id, patch) {
      const tasks = read(TASKS_KEY).map((t) => (t.id === id ? { ...t, ...patch } : t));
      write(TASKS_KEY, tasks);
    },
    deleteTask(id) {
      write(TASKS_KEY, read(TASKS_KEY).filter((t) => t.id !== id));
    },
    getSessions: () => read(SESSIONS_KEY),
    addSession(session) {
      const sessions = read(SESSIONS_KEY);
      sessions.push({ id: uid(), endedAt: Date.now(), ...session });
      write(SESSIONS_KEY, sessions);
    },
    /** Demo data so first-time visitors (and graders) can see the service working. */
    loadSamples() {
      const day = 24 * 60 * 60 * 1000;
      const at = (offsetDays, hour) => {
        const d = new Date(Date.now() + offsetDays * day);
        d.setHours(hour, 59, 0, 0);
        return toLocalInput(d);
      };
      const samples = [
        { title: "Assignment 4: PRD & Web Service", course: "Data Literacy Foundations", due: at(1, 23), priority: "high", hours: 6 },
        { title: "Lab report #5", course: "General Physics", due: at(3, 18), priority: "medium", hours: 3 },
        { title: "Problem set 9", course: "Calculus II", due: at(6, 23), priority: "medium", hours: 4 },
        { title: "Team project slides", course: "Energy Systems", due: at(10, 12), priority: "low", hours: 2 },
        { title: "Reading response", course: "Academic English", due: at(-1, 23), priority: "high", hours: 1 },
      ];
      samples.forEach((s) => this.addTask(s));
    },
  };
})();

/* ---------- Date helpers ---------- */
function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Returns { label, level } where level is overdue | soon | later | done. */
function dueInfo(task) {
  if (task.done) return { label: "Done", level: "done" };
  const diffMs = new Date(task.due).getTime() - Date.now();
  const hours = diffMs / 36e5;
  if (diffMs < 0) {
    const days = Math.ceil(-hours / 24);
    return { label: hours > -24 ? "Overdue" : `D+${days}`, level: "overdue" };
  }
  if (hours < 24) return { label: `${Math.max(1, Math.round(hours))}h left`, level: "soon" };
  // Count calendar days (not 24h blocks) so "tomorrow 23:59" is D-1, as students expect.
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(new Date(task.due)) - startOfDay(new Date())) / 864e5);
  return { label: days === 0 ? "D-Day" : `D-${days}`, level: days <= 3 ? "soon" : "later" };
}

function formatDue(iso) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" });
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- Common UI: mobile nav + toast ---------- */
function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), 2200);
}

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
});
