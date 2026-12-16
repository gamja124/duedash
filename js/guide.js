/* DueDash — Guide page: FAQ accordion + data reset. */
(() => {
  document.querySelectorAll(".faq-item").forEach((item) => {
    const q = item.querySelector(".faq-q");
    const a = item.querySelector(".faq-a");
    q.addEventListener("click", () => {
      const open = item.classList.toggle("open");
      q.setAttribute("aria-expanded", String(open));
      a.style.maxHeight = open ? a.scrollHeight + "px" : 0;
    });
  });

  document.getElementById("reset-data").addEventListener("click", () => {
    if (confirm("This deletes all assignments and focus sessions saved in this browser. Continue?")) {
      Store.saveTasks([]);
      localStorage.removeItem("duedash.sessions.v1");
      showToast("All data cleared");
    }
  });
})();
