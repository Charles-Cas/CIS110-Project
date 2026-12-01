// StudyLife planner core data and helpers.

const RANGE_START = new Date(2026, 8, 22);
const RANGE_END = new Date(2026, 11, 31);

const exams = [];

const assignments = [
  {
    id: "cis110-research-project",
    type: "assignment",
    title: "CIS 110 - Research Project",
    shortTitle: "CIS 110 Research Project",
    date: "2026-12-04",
    course: "CIS 110",
    time: "23:59",
  },
];

const state = {
  page: "dashboard",
  view: "week",
  anchorDate: new Date(),
};

const completedItems = {};

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function startOfDay(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function isInRange(date) {
  return startOfDay(date) >= startOfDay(RANGE_START) && startOfDay(date) <= startOfDay(RANGE_END);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(date, options = {}) {
  return new Intl.DateTimeFormat("en-US", options).format(date);
}

function toggleItem(key) {
  completedItems[key] = !completedItems[key];
  try {
    localStorage.setItem("studyLifeCompletedItems", JSON.stringify(completedItems));
  } catch {}
}

function getItemsForDate(date) {
  if (!isInRange(date)) return [];
  const key = dateKey(date);
  return [
    ...exams.filter((item) => item.date === key),
    ...assignments.filter((item) => item.date === key),
  ].map((item) => ({
    ...item,
    itemKey: `${item.id}-${item.date}`,
  }));
}

function calendarItemHtml(item) {
  const done = Boolean(completedItems[item.itemKey]);
  if (item.type === "assignment") {
    return `<button class="calendar-item assignment ${done ? "completed" : ""}" type="button" data-item-key="${escapeHtml(item.itemKey)}">
      <span class="item-check" aria-hidden="true"></span>
      <span>${escapeHtml(item.shortTitle || item.title)}</span>
    </button>`;
  }
  return `<div class="calendar-item exam">
    <span class="item-symbol" aria-hidden="true">◆</span>
    <span>${escapeHtml(item.shortTitle || item.title)}</span>
  </div>`;
}

function renderExams() {
  const list = document.getElementById("examList");
  if (!list) return;
  const today = dateKey(startOfDay(new Date()));
  const items = [...exams, ...assignments]
    .filter((item) => item.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (!items.length) {
    list.innerHTML = '<p class="empty-state">No upcoming assignments or exams.</p>';
    return;
  }

  list.innerHTML = items.map((item) => {
    const date = formatDate(parseDate(item.date), { month: "short", day: "numeric", year: "numeric" });
    const time = item.time === "23:59" ? "11:59 PM" : item.time;
    const label = item.type === "exam" ? "Exam" : "Assignment";
    return `<div class="exam-row">
      <div class="exam-name"><span class="exam-icon" aria-hidden="true">◆</span>
        <span>${escapeHtml(item.title)}<span class="exam-time">${label} · ${escapeHtml(date)} · ${escapeHtml(time)}</span></span>
      </div>
    </div>`;
  }).join("");
}

function renderCalendar() {
  const calendar = document.getElementById("calendar");
  if (!calendar) return;
  const start = addDays(startOfDay(state.anchorDate), -state.anchorDate.getDay());
  const today = dateKey(startOfDay(new Date()));
  let html = '<div class="week-grid">';

  for (let index = 0; index < 7; index++) {
    const date = addDays(start, index);
    const key = dateKey(date);
    const items = getItemsForDate(date);
    const outsideRange = !isInRange(date);
    html += `<div class="day-column ${key === today ? "is-today" : ""}">
      <div class="day-column-header"><span>${formatDate(date, { weekday: "short" })}</span><span class="day-number ${key === today ? "today" : ""}">${date.getDate()}</span></div>
      <div class="day-items">${outsideRange ? '<span class="no-items">Out of range</span>' : items.length ? items.map(calendarItemHtml).join("") : '<span class="no-items">No items</span>'}</div>
    </div>`;
  }

  calendar.innerHTML = html + '</div>';
}

function render() {
  const pageTitle = document.getElementById("pageTitle");
  if (pageTitle) pageTitle.textContent = state.page.charAt(0).toUpperCase() + state.page.slice(1);
  renderCalendar();
  renderExams();

  document.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === state.page);
  });
}

try {
  const saved = JSON.parse(localStorage.getItem("studyLifeCompletedItems"));
  if (saved && typeof saved === "object") Object.assign(completedItems, saved);
} catch {}

document.querySelectorAll(".nav-button").forEach((button) => {
  button.addEventListener("click", () => {
    state.page = button.dataset.page;
    render();
  });
});

document.addEventListener("click", (event) => {
  const assignment = event.target.closest(".calendar-item.assignment[data-item-key]");
  if (!assignment) return;
  toggleItem(assignment.dataset.itemKey);
  render();
});

const todayButton = document.getElementById("todayButton");
if (todayButton) {
  todayButton.addEventListener("click", () => {
    state.anchorDate = new Date();
    render();
  });
}

const previousPeriod = document.getElementById("previousPeriod");
if (previousPeriod) previousPeriod.addEventListener("click", () => {
  state.anchorDate = addDays(state.anchorDate, -7);
  render();
});

const nextPeriod = document.getElementById("nextPeriod");
if (nextPeriod) nextPeriod.addEventListener("click", () => {
  state.anchorDate = addDays(state.anchorDate, 7);
  render();
});

state.anchorDate = parseDate("2026-12-04");
render();
