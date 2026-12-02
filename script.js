const RANGE_START = new Date(2026, 8, 22);
const RANGE_END = new Date(2026, 11, 31);
const QUARTER_START = new Date(2026, 8, 1);
const STORAGE_KEYS = { completed: "balanceCompletedItems", theme: "balanceTheme" };

function initialAnchor() {
  const today = startOfDay(new Date());
  return isInRange(today) ? today : new Date(RANGE_START);
}

const state = { view: "week", anchorDate: initialAnchor(), page: "dashboard" };

const exams = [
  { id: "exam-cis110", type: "exam", title: "CIS 110 Exam", shortTitle: "CIS 110", date: "2026-12-04", time: "10:00 AM" },
  { id: "exam-cis111", type: "exam", title: "CIS 111 Exam", shortTitle: "CIS 111", date: "2026-12-04", time: "12:00 PM" },
  { id: "exam-psych101", type: "exam", title: "Psych 101 Exam", shortTitle: "Psych 101", date: "2026-12-04", time: "3:00 PM" },
];

const assignments = [
  { id: "psych-writing-1", type: "assignment", title: "Psych 101 · Writing Assignment #1", shortTitle: "Writing #1", date: "2026-10-23", course: "Psych 101", time: "Due" },
  { id: "psych-writing-2", type: "assignment", title: "Psych 101 · Writing Assignment #2", shortTitle: "Writing #2", date: "2026-11-06", course: "Psych 101", time: "Due" },
  { id: "psych-writing-3", type: "assignment", title: "Psych 101 · Writing Assignment #3", shortTitle: "Writing #3", date: "2026-11-20", course: "Psych 101", time: "Due" },
];

// US federal holidays observed in 2026 that fall within the planner's Sep-Dec range.
const holidays = [
  { id: "labor-day", type: "holiday", title: "Labor Day", shortTitle: "Labor Day", date: "2026-09-07" },
  { id: "columbus-day", type: "holiday", title: "Columbus Day / Indigenous Peoples’ Day", shortTitle: "Columbus Day", date: "2026-10-12" },
  { id: "veterans-day", type: "holiday", title: "Veterans Day", shortTitle: "Veterans Day", date: "2026-11-11" },
  { id: "thanksgiving", type: "holiday", title: "Thanksgiving Day", shortTitle: "Thanksgiving", date: "2026-11-26" },
  { id: "christmas-day", type: "holiday", title: "Christmas Day", shortTitle: "Christmas", date: "2026-12-25" },
];

// Recycling is every other Tuesday, anchored to the first Tuesday in the planner range (Sep 22, 2026).
const choreDefinitions = [
  { id: "garbage", title: "Garbage", type: "chore", frequency: "weekly", weekday: 2 },
  { id: "recycling", title: "Recycling", type: "chore", frequency: "biweekly", weekday: 2, anchor: "2026-09-22" },
  { id: "dishes", title: "Dishes", type: "chore", frequency: "daily" },
  { id: "laundry", title: "Laundry", type: "chore", frequency: "weekly", weekday: 6 },
];

let completedItems = readStorage(STORAGE_KEYS.completed, {});

function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === "object" ? value : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage may be disabled; the app remains usable for this visit. */ }
}

function pad(value) { return String(value).padStart(2, "0"); }
function dateKey(date) { return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`; }
function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}
function startOfDay(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
function addDays(date, amount) { const result = new Date(date); result.setDate(result.getDate() + amount); return result; }
function isInRange(date) { return dateKey(date) >= dateKey(RANGE_START) && dateKey(date) <= dateKey(RANGE_END); }
function isSameDay(a, b) { return dateKey(a) === dateKey(b); }
function formatDate(date, options) { return new Intl.DateTimeFormat("en-US", options).format(date); }

function startOfWeek(date) {
  const result = startOfDay(date);
  const offset = result.getDay() === 0 ? -6 : 1 - result.getDay();
  result.setDate(result.getDate() + offset);
  return result;
}

function endOfWeek(date) { return addDays(startOfWeek(date), 6); }

function getPeriod() {
  if (state.view === "week") {
    const monday = startOfWeek(state.anchorDate);
    const start = monday < RANGE_START ? new Date(RANGE_START) : monday;
    const end = addDays(monday, 6) > RANGE_END ? new Date(RANGE_END) : addDays(monday, 6);
    return { start, end };
  }
  if (state.view === "month") {
    const monthStart = new Date(state.anchorDate.getFullYear(), state.anchorDate.getMonth(), 1);
    const monthEnd = new Date(state.anchorDate.getFullYear(), state.anchorDate.getMonth() + 1, 0);
    return { start: monthStart < RANGE_START ? new Date(RANGE_START) : monthStart, end: monthEnd > RANGE_END ? new Date(RANGE_END) : monthEnd };
  }
  return { start: new Date(QUARTER_START), end: new Date(RANGE_END) };
}

function isBiweeklyOccurrence(date, chore) {
  if (date.getDay() !== chore.weekday) return false;
  const anchor = parseDate(chore.anchor);
  const elapsedDays = Math.round((startOfDay(date) - startOfDay(anchor)) / 86400000);
  return elapsedDays >= 0 && elapsedDays % 14 === 0;
}

function getItemsForDate(date) {
  if (!isInRange(date)) return [];
  const key = dateKey(date);
  const items = [
    ...holidays.filter((holiday) => holiday.date === key).map((holiday) => ({ ...holiday, itemKey: `${holiday.id}-${key}` })),
    ...exams.filter((exam) => exam.date === key).map((exam) => ({ ...exam, itemKey: `${exam.id}-${key}` })),
    ...assignments.filter((assignment) => assignment.date === key).map((assignment) => ({ ...assignment, itemKey: `${assignment.id}-${key}` })),
  ];

  for (const chore of choreDefinitions) {
    const occurs = chore.frequency === "daily"
      || (chore.frequency === "weekly" && date.getDay() === chore.weekday)
      || (chore.frequency === "biweekly" && isBiweeklyOccurrence(date, chore));
    if (occurs) items.push({ ...chore, date: key, itemKey: `${chore.id}-${key}` });
  }

  if (state.page === "school") return items.filter((item) => item.type === "exam" || item.type === "assignment");
  if (state.page === "home") return items.filter((item) => item.type === "chore");
  return items;
}

function getUnfilteredItemsForDate(date) {
  const page = state.page;
  state.page = "dashboard";
  const items = getItemsForDate(date);
  state.page = page;
  return items;
}

function getChoresForDate(date) {
  return getUnfilteredItemsForDate(date).filter((item) => item.type === "chore");
}

function getUpcomingExams() {
  const today = startOfDay(new Date());
  return exams.filter((exam) => startOfDay(parseDate(exam.date)) >= today);
}

function countdownFor(exam) {
  const days = Math.round((startOfDay(parseDate(exam.date)) - startOfDay(new Date())) / 86400000);
  if (days < 0) return "Passed";
  if (days === 0) return "Today";
  return `${days} day${days === 1 ? "" : "s"}`;
}

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function movePeriod(direction) {
  if (state.view === "quarter") return;
  if (state.view === "week") state.anchorDate = addDays(state.anchorDate, direction * 7);
  else {
    const first = new Date(state.anchorDate.getFullYear(), state.anchorDate.getMonth() + direction, 1);
    const earliest = new Date(RANGE_START.getFullYear(), RANGE_START.getMonth(), 1);
    state.anchorDate = first < earliest ? earliest : first;
  }
  if (state.anchorDate < RANGE_START) state.anchorDate = new Date(RANGE_START);
  if (state.anchorDate > RANGE_END) state.anchorDate = new Date(RANGE_END);
  render();
}

function toggleItem(itemKey) {
  completedItems[itemKey] = !completedItems[itemKey];
  if (!completedItems[itemKey]) delete completedItems[itemKey];
  writeStorage(STORAGE_KEYS.completed, completedItems);
  render();
}

function renderStats() {
  const selectedDate = state.anchorDate;
  const chores = getChoresForDate(selectedDate);
  const completed = chores.filter((item) => completedItems[item.itemKey]).length;
  const upcoming = getUpcomingExams();
  const nextExam = upcoming[0];
  const visibleItems = getItemsForDate(selectedDate);
  const stats = [
    { label: "Next exam", value: nextExam ? countdownFor(nextExam) : "All done", detail: nextExam ? `${nextExam.shortTitle} · Dec 4, ${nextExam.time}` : "No upcoming exams" },
    { label: "Selected day", value: `${visibleItems.length} task${visibleItems.length === 1 ? "" : "s"}`, detail: formatDate(selectedDate, { weekday: "long", month: "short", day: "numeric" }) },
    { label: "Chore progress", value: `${completed}/${chores.length}`, detail: chores.length ? "Completed for selected day" : "No chores scheduled" },
    { label: "Upcoming exams", value: String(upcoming.length), detail: upcoming.length ? "Across your 3 classes" : "All exams have passed" },
  ];
  document.getElementById("stats").innerHTML = stats.map((stat) => `
    <article class="stat-card"><span class="stat-label">${escapeHtml(stat.label)}</span>
      <strong class="stat-value">${escapeHtml(stat.value)}</strong><span class="stat-detail">${escapeHtml(stat.detail)}</span>
    </article>`).join("");
}

function calendarItemHtml(item) {
  if (item.type === "holiday") {
    return `<div class="calendar-item holiday" title="${escapeHtml(item.title)}"><span class="item-symbol" aria-hidden="true">★</span><span>${escapeHtml(item.shortTitle)}</span></div>`;
  }
  if (item.type === "exam") {
    return `<div class="calendar-item exam" title="${escapeHtml(`${item.title} at ${item.time}`)}"><span class="item-symbol" aria-hidden="true">◆</span><span>${escapeHtml(item.shortTitle)} · ${escapeHtml(item.time)}</span></div>`;
  }
  if (item.type === "assignment") {
    const completed = Boolean(completedItems[item.itemKey]);
    return `<button class="calendar-item assignment ${completed ? "completed" : ""}" data-item-key="${escapeHtml(item.itemKey)}" type="button" aria-pressed="${completed}" aria-label="${completed ? "Mark incomplete" : "Mark complete"}: ${escapeHtml(item.title)}"><span class="item-check" aria-hidden="true"></span><span>${escapeHtml(item.shortTitle)}</span></button>`;
  }
  const completed = Boolean(completedItems[item.itemKey]);
  return `<button class="calendar-item chore ${completed ? "completed" : ""}" data-item-key="${escapeHtml(item.itemKey)}" type="button" aria-pressed="${completed}" aria-label="${completed ? "Mark incomplete" : "Mark complete"}: ${escapeHtml(item.title)}"><span class="item-check" aria-hidden="true"></span><span>${escapeHtml(item.title)}</span></button>`;
}

function renderWeek() {
  document.getElementById("calendarTitle").textContent = state.page === "dashboard" ? "Weekly schedule" : `${state.page === "school" ? "School" : "Home"} · weekly schedule`;
  const { start } = getPeriod();
  let html = '<div class="week-grid">';
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i);
    if (date > RANGE_END) break;
    const items = getItemsForDate(date);
    const today = isSameDay(date, new Date());
    html += `<article class="day-column ${today ? "is-today" : ""}">
      <header class="day-column-header"><span>${formatDate(date, { weekday: "short" })}</span><span class="day-number ${today ? "today" : ""}">${date.getDate()}</span></header>
      <div class="day-items">${items.length ? items.map(calendarItemHtml).join("") : '<span class="no-items">No tasks</span>'}</div>
    </article>`;
  }
  document.getElementById("calendar").innerHTML = `${html}</div>`;
  bindItemButtons();
}

function renderMonth() {
  document.getElementById("calendarTitle").textContent = state.page === "dashboard" ? "Monthly schedule" : `${state.page === "school" ? "School" : "Home"} · monthly schedule`;
  const monthStart = new Date(state.anchorDate.getFullYear(), state.anchorDate.getMonth(), 1);
  const gridStart = startOfWeek(monthStart);
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  let html = '<div class="month-grid">' + weekdays.map((day) => `<div class="weekday-label">${day}</div>`).join("");
  for (let i = 0; i < 42; i++) {
    const date = addDays(gridStart, i);
    const inMonth = date.getMonth() === monthStart.getMonth();
    const inPlanner = isInRange(date);
    const items = inPlanner ? getItemsForDate(date) : [];
    const today = isSameDay(date, new Date());
    const classes = ["month-day", !inMonth ? "outside-month" : "", !inPlanner ? "outside-range" : "", today ? "is-today" : ""].filter(Boolean).join(" ");
    html += `<article class="${classes}" ${inPlanner ? "" : "aria-disabled=\"true\""}>
      <span class="day-number ${today ? "today" : ""}">${date.getDate()}</span>
      <div class="month-items">${items.slice(0, 3).map(calendarItemHtml).join("")}${items.length > 3 ? `<span class="more-items">+${items.length - 3} more</span>` : ""}</div>
    </article>`;
  }
  document.getElementById("calendar").innerHTML = `${html}</div>`;
  bindItemButtons();
}

function renderQuarter() {
  document.getElementById("calendarTitle").textContent = state.page === "dashboard" ? "Three-month outlook" : `${state.page === "school" ? "School" : "Home"} · three-month outlook`;
  const weekdays = ["M", "T", "W", "T", "F", "S", "S"];
  let html = '<div class="quarter-grid">';
  for (let monthOffset = 0; monthOffset < 4; monthOffset++) {
    const first = new Date(2026, 8 + monthOffset, 1);
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const mondayOffset = (first.getDay() + 6) % 7;
    let cells = weekdays.map((day) => `<span class="quarter-weekday">${day}</span>`).join("");
    for (let i = 0; i < mondayOffset; i++) cells += '<span class="quarter-blank" aria-hidden="true"></span>';
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(first.getFullYear(), first.getMonth(), day);
      const items = isInRange(date) ? getItemsForDate(date) : [];
      const types = [...new Set(items.map((item) => item.type))];
      const marks = types.map((type) => `<i class="mini-dot ${type}-dot" aria-hidden="true"></i>`).join("");
      const title = items.length ? `${formatDate(date, { month: "long", day: "numeric" })}: ${items.map((item) => item.title).join(", ")}` : formatDate(date, { month: "long", day: "numeric" });
      const outsideRange = isInRange(date) ? "" : " outside-range";
      cells += `<span class="quarter-day${outsideRange} ${types.map((type) => `has-${type}`).join(" ")}" title="${escapeHtml(title)}"><span>${day}</span><span class="quarter-marks">${marks}</span></span>`;
    }
    html += `<article class="quarter-month"><h3>${formatDate(first, { month: "long", year: "numeric" })}</h3><div class="quarter-month-grid">${cells}</div></article>`;
  }
  html += '</div><p class="quarter-note">September–December 2026. Dates before September 22 are outside the planning range.</p>';
  document.getElementById("calendar").innerHTML = html;
}

function bindItemButtons() {
  document.querySelectorAll(".calendar-item.chore[data-item-key], .calendar-item.assignment[data-item-key]").forEach((button) => {
    button.addEventListener("click", () => toggleItem(button.dataset.itemKey));
  });
}

function renderExams() {
  const list = document.getElementById("examList");
  const upcoming = getUpcomingExams();
  if (!upcoming.length) {
    list.innerHTML = '<p class="empty-state">All scheduled exams have passed.</p>';
    return;
  }
  list.innerHTML = upcoming.map((exam) => `<div class="exam-row"><div class="exam-name"><span class="exam-icon" aria-hidden="true">◆</span><span>${escapeHtml(exam.title)}<span class="exam-time">Dec 4, 2026 · ${escapeHtml(exam.time)}</span></span></div><span class="countdown">${escapeHtml(countdownFor(exam))}</span></div>`).join("");
}

function renderChoreChecklist() {
  const date = state.anchorDate;
  const chores = getChoresForDate(date);
  const list = document.getElementById("progressList");
  if (!chores.length) {
    list.innerHTML = `<p class="empty-state">No chores scheduled for ${escapeHtml(formatDate(date, { month: "short", day: "numeric" }))}.</p>`;
    return;
  }
  const completed = chores.filter((item) => completedItems[item.itemKey]).length;
  list.innerHTML = `<p class="checklist-date">${escapeHtml(formatDate(date, { weekday: "long", month: "long", day: "numeric" }))} · ${completed} of ${chores.length} done</p>` + chores.map((item) => {
    const done = Boolean(completedItems[item.itemKey]);
    return `<button class="checklist-item ${done ? "completed" : ""}" data-item-key="${escapeHtml(item.itemKey)}" type="button" aria-pressed="${done}"><span class="item-check" aria-hidden="true"></span><span>${escapeHtml(item.title)}</span><span class="checklist-action">${done ? "Done" : "Mark done"}</span></button>`;
  }).join("");
  list.querySelectorAll(".checklist-item").forEach((button) => button.addEventListener("click", () => toggleItem(button.dataset.itemKey)));
}

function updatePeriodLabel() {
  const label = document.getElementById("periodLabel");
  const { start, end } = getPeriod();
  if (state.view === "quarter") label.textContent = "Sep – Dec 2026";
  else if (state.view === "month") label.textContent = formatDate(state.anchorDate, { month: "long", year: "numeric" });
  else label.textContent = `${formatDate(start, { month: "short", day: "numeric" })} – ${formatDate(end, { month: "short", day: "numeric", year: "numeric" })}`;
}

function updateNavigation() {
  const { start, end } = getPeriod();
  const earliestVisibleMonth = new Date(RANGE_START.getFullYear(), RANGE_START.getMonth(), 1);
  const earliestVisible = state.view === "month" ? earliestVisibleMonth : RANGE_START;
  document.getElementById("previousPeriod").disabled = state.view === "quarter" || start <= earliestVisible;
  document.getElementById("nextPeriod").disabled = state.view === "quarter" || end >= RANGE_END;
}

function render() {
  const today = new Date();
  document.getElementById("todayLabel").textContent = formatDate(today, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  document.getElementById("pageTitle").textContent = state.page === "dashboard" ? "Dashboard" : state.page === "school" ? "School" : "Home";
  document.querySelectorAll(".nav-button").forEach((button) => {
    const active = button.dataset.page === state.page;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");
  });
  document.querySelectorAll(".view-button").forEach((button) => {
    const active = button.dataset.view === state.view;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  document.getElementById("examPanel").classList.toggle("hidden", state.page === "home");
  document.getElementById("checklistPanel").classList.toggle("hidden", state.page === "school");
  updatePeriodLabel();
  updateNavigation();
  renderStats();
  if (state.view === "week") renderWeek();
  else if (state.view === "month") renderMonth();
  else renderQuarter();
  renderExams();
  renderChoreChecklist();
}

function setTheme(theme) {
  if (theme === "dark") document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  writeStorage(STORAGE_KEYS.theme, theme);
  const dark = theme === "dark";
  document.getElementById("themeIcon").textContent = dark ? "☀" : "☾";
  document.getElementById("themeLabel").textContent = dark ? "Light mode" : "Dark mode";
  document.getElementById("themeToggle").setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} mode`);
  document.querySelector('meta[name="theme-color"]').content = dark ? "#201d2a" : "#f8f4ff";
}

const savedTheme = readStorage(STORAGE_KEYS.theme, "light");
setTheme(savedTheme === "dark" ? "dark" : "light");

document.getElementById("themeToggle").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
document.querySelectorAll(".view-button").forEach((button) => button.addEventListener("click", () => {
  state.view = button.dataset.view;
  if (state.view === "quarter") state.anchorDate = new Date(QUARTER_START);
  render();
}));
document.querySelectorAll(".nav-button").forEach((button) => button.addEventListener("click", () => {
  state.page = button.dataset.page;
  render();
}));
document.getElementById("previousPeriod").addEventListener("click", () => movePeriod(-1));
document.getElementById("nextPeriod").addEventListener("click", () => movePeriod(1));
document.getElementById("todayButton").addEventListener("click", () => {
  state.anchorDate = initialAnchor();
  render();
});

render();
