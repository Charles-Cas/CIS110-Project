// School-specific additions: recurring CIS 111 quizzes and a persistent assignment checklist.
const schoolAssignmentPanel = document.createElement("article");
schoolAssignmentPanel.id = "schoolAssignmentPanel";
schoolAssignmentPanel.className = "card hidden";
schoolAssignmentPanel.setAttribute("aria-labelledby", "schoolAssignmentHeading");
schoolAssignmentPanel.innerHTML = `
  <div class="card-header">
    <div>
      <p class="eyebrow">School</p>
      <h2 id="schoolAssignmentHeading">Assignments & quizzes</h2>
    </div>
  </div>
  <div id="schoolAssignmentList" class="progress-list"></div>`;
document.querySelector(".bottom-grid").append(schoolAssignmentPanel);

// Add each Friday quiz in the active planner period. The normal calendar renderer
// treats these as assignments, so they can be checked off from any calendar view.
for (let date = new Date(RANGE_START); date <= RANGE_END; date = addDays(date, 1)) {
  if (date.getDay() !== 5) continue;
  const key = dateKey(date);
  assignments.push({
    id: "cis111-weekly-quiz",
    type: "assignment",
    title: "CIS 111 · Weekly Quiz",
    shortTitle: "CIS 111 Quiz",
    date: key,
    course: "CIS 111",
    time: "Due",
  });
}

function renderSchoolAssignmentHistory() {
  const visible = state.page === "school";
  schoolAssignmentPanel.classList.toggle("hidden", !visible);
  if (!visible) return;

  const list = document.getElementById("schoolAssignmentList");
  const schoolAssignments = assignments
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));

  if (!schoolAssignments.length) {
    list.innerHTML = '<p class="empty-state">No school assignments yet.</p>';
    return;
  }

  const today = dateKey(startOfDay(new Date()));
  list.innerHTML = schoolAssignments.map((assignment) => {
    const itemKey = `${assignment.id}-${assignment.date}`;
    const done = Boolean(completedItems[itemKey]);
    const past = assignment.date < today;
    const dateLabel = formatDate(parseDate(assignment.date), { month: "short", day: "numeric", year: "numeric" });
    const stateLabel = done ? "Completed" : past ? "Past due · not completed" : "Upcoming";
    return `<button class="checklist-item ${done ? "completed" : ""}" data-school-item-key="${escapeHtml(itemKey)}" type="button" aria-pressed="${done}" aria-label="${done ? "Mark incomplete" : "Mark complete"}: ${escapeHtml(assignment.title)}">
      <span class="item-check" aria-hidden="true"></span>
      <span>${escapeHtml(assignment.title)}<span class="exam-time">${escapeHtml(dateLabel)} · ${escapeHtml(stateLabel)}</span></span>
      <span class="checklist-action">${done ? "Done" : "Mark done"}</span>
    </button>`;
  }).join("");

  list.querySelectorAll("[data-school-item-key]").forEach((button) => {
    button.addEventListener("click", () => {
      toggleItem(button.dataset.schoolItemKey);
      renderSchoolAssignmentHistory();
    });
  });
}

// The original app's render runs before this deferred file. Render once more so
// the newly added Friday quizzes appear immediately, and sync history on navigation.
render();
document.querySelectorAll(".nav-button").forEach((button) => {
  button.addEventListener("click", () => requestAnimationFrame(renderSchoolAssignmentHistory));
});
renderSchoolAssignmentHistory();

// Calendar check-offs trigger the existing renderer; refresh the history after it
// has updated the saved completion state.
document.addEventListener("click", (event) => {
  if (event.target.closest(".calendar-item.assignment[data-item-key]")) {
    requestAnimationFrame(renderSchoolAssignmentHistory);
  }
});
