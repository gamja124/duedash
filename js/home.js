/* DueDash — Home page: "Up next" preview of the nearest deadlines. */
(() => {
  const list = document.getElementById("upcoming");
  const tasks = Store.getTasks()
    .filter((t) => !t.done)
    .sort((a, b) => new Date(a.due) - new Date(b.due))
    .slice(0, 4);

  if (!tasks.length) {
    list.innerHTML = `<li class="empty" style="display:block">No upcoming deadlines yet.<br /><a href="planner.html">Add your first assignment →</a></li>`;
    return;
  }
  list.innerHTML = tasks
    .map((t) => {
      const info = dueInfo(t);
      return `<li>
        <div><div class="upcoming-title">${escapeHTML(t.title)}</div><div class="upcoming-course">${escapeHTML(t.course)}</div></div>
        <span class="dday ${info.level}">${info.label}</span>
      </li>`;
    })
    .join("");
})();
