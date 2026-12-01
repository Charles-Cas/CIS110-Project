// Personal calendar events are stored locally, alongside the planner's other preferences.
const PERSONAL_EVENTS_KEY = "studyLifePersonalEvents";
let personalEvents = readPersonalEvents();

function readPersonalEvents() {
  try {
    const saved = JSON.parse(localStorage.getItem(PERSONAL_EVENTS_KEY));
    return Array.isArray(saved) ? saved.filter((event) =>
      event && typeof event.id === "string" && typeof event.title === "string"
      && (event.category === "school" || event.category === "home")
      && typeof event.date === "string" && isInRange(parseDate(event.date))
    ) : [];
  } catch {
    return [];
  }
}

function savePersonalEvents() {
  try {
    localStorage.setItem(PERSONAL_EVENTS_KEY, JSON.stringify(personalEvents));
  } catch {
    // The calendar remains usable for this visit if browser storage is unavailable.
  }
}

const originalGetItemsForDate = getItemsForDate;
getItemsForDate = function (date) {
  const items = originalGetItemsForDate(date);
  if (!isInRange(date)) return items;
  const key = dateKey(date);
  const visibleEvents = personalEvents
    .filter((event) => event.date === key && (state.page === "dashboard" || event.category === state.page))
    .map((event) => ({
      ...event,
      type: `${event.category}-event`,
      shortTitle: event.title,
      itemKey: event.id,
    }));
  return [...items, ...visibleEvents];
};

const originalCalendarItemHtml = calendarItemHtml;
calendarItemHtml = function (item) {
  if (item.type !== "school-event" && item.type !== "home-event") {
    return originalCalendarItemHtml(item);
  }
  const categoryLabel = item.type === "school-event" ? "School event" : "Home event";
  const timeLabel = item.time ? ` · ${escapeHtml(item.time)}` : "";
  return `<div class="calendar-item personal-event ${item.type}" title="${escapeHtml(`${categoryLabel}: ${item.title}`)}">
    <span class="item-symbol" aria-hidden="true">●</span>
    <span class="personal-event-title">${escapeHtml(item.title)}${timeLabel}</span>
    <button class="event-delete" type="button" data-delete-event="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(item.title)}">×</button>
  </div>`;
};

// Include built-in and user-added school work in the dashboard's upcoming list.
const originalRenderExams = renderExams;
renderExams = function () {
  const list = document.getElementById("examList");
  const today = dateKey(startOfDay(new Date()));
  const upcoming = [
    ...exams.map((item) => ({ ...item, categoryLabel: "Exam" })),
    ...assignments.map((item) => ({ ...item, categoryLabel: "Assignment" })),
    ...personalEvents
      .filter((event) => event.category === "school")
      .map((event) => ({ ...event, type: "school-event", categoryLabel: "School event" })),
  ]
    .filter((item) => item.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || "").localeCompare(b.time || "") || a.title.localeCompare(b.title));

  if (!upcoming.length) {
    list.innerHTML = '<p class="empty-state">No upcoming assignments or exams.</p>';
    return;
  }

  list.innerHTML = upcoming.map((item) => {
    const date = formatDate(parseDate(item.date), { month: "short", day: "numeric", year: "numeric" });
    const timeLabel = item.time ? ` · ${escapeHtml(item.time)}` : "";
    const days = Math.round((startOfDay(parseDate(item.date)) - startOfDay(new Date())) / 86400000);
    const countdown = days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"}`;
    return `<div class="exam-row"><div class="exam-name"><span class="exam-icon" aria-hidden="true">◆</span><span>${escapeHtml(item.title)}<span class="exam-time">${escapeHtml(item.categoryLabel)} · ${escapeHtml(date)}${timeLabel}</span></span></div><span class="countdown">${escapeHtml(countdown)}</span></div>`;
  }).join("");
};

const eventToolbar = document.createElement("div");
eventToolbar.className = "event-toolbar";
eventToolbar.innerHTML = '<button class="secondary-button add-event-button" id="addEventButton" type="button">＋ Add event</button>';
document.querySelector(".calendar-card .card-header").append(eventToolbar);

document.body.insertAdjacentHTML("beforeend", `
  <dialog class="event-dialog" id="eventDialog" aria-labelledby="eventDialogTitle">
    <form id="eventForm" class="event-form">
      <div class="event-dialog-heading">
        <div><p class="eyebrow">Calendar</p><h2 id="eventDialogTitle">Add an event</h2></div>
        <button class="icon-button" type="button" id="closeEventDialog" aria-label="Close">×</button>
      </div>
      <label for="eventTitle">Event name</label>
      <input id="eventTitle" name="title" type="text" maxlength="80" required autocomplete="off" placeholder="e.g. Study group" />
      <div class="event-fields">
        <div><label for="eventCategory">Add to</label><select id="eventCategory" name="category"><option value="school">School</option><option value="home">Home</option></select></div>
        <div><label for="eventDate">Date</label><input id="eventDate" name="date" type="date" required /></div>
      </div>
      <label for="eventTime">Time <span class="optional-label">(optional)</span></label>
      <input id="eventTime" name="time" type="time" />
      <p class="event-range-note">Events can be added from September 22 through December 31, 2026.</p>
      <div class="event-form-actions">
        <button class="secondary-button" type="button" id="cancelEventButton">Cancel</button>
        <button class="primary-button" type="submit">Save event</button>
      </div>
    </form>
  </dialog>`);

const eventDialog = document.getElementById("eventDialog");
const eventForm = document.getElementById("eventForm");
const eventDateInput = document.getElementById("eventDate");
eventDateInput.min = dateKey(RANGE_START);
eventDateInput.max = dateKey(RANGE_END);

document.getElementById("addEventButton").addEventListener("click", () => {
  eventForm.reset();
  eventDateInput.value = dateKey(state.anchorDate);
  document.getElementById("eventCategory").value = state.page === "home" ? "home" : "school";
  eventDialog.showModal();
  document.getElementById("eventTitle").focus();
});

document.getElementById("closeEventDialog").addEventListener("click", () => eventDialog.close());
document.getElementById("cancelEventButton").addEventListener("click", () => eventDialog.close());

eventForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(eventForm);
  const title = String(formData.get("title") || "").trim();
  const date = String(formData.get("date") || "");
  const category = String(formData.get("category") || "");
  const time = String(formData.get("time") || "");
  if (!title || !isInRange(parseDate(date)) || !["school", "home"].includes(category)) {
    eventDateInput.setCustomValidity("Choose a date in the planner range.");
    eventDateInput.reportValidity();
    eventDateInput.setCustomValidity("");
    return;
  }

  personalEvents.push({
    id: `personal-event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    date,
    category,
    time,
  });
  savePersonalEvents();
  state.anchorDate = parseDate(date);
  render();
  eventDialog.close();
});

document.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-event]");
  if (!deleteButton) return;
  const eventId = deleteButton.dataset.deleteEvent;
  personalEvents = personalEvents.filter((item) => item.id !== eventId);
  savePersonalEvents();
  render();
});

// Re-render once the add-event controls and custom event hooks are ready.
render();
