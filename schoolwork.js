// Extend the event form to also create persistent school assignments and exams.
const schoolworkType = document.createElement("div");
schoolworkType.className = "schoolwork-type-field";
schoolworkType.innerHTML = '<label for="schoolworkType">Type</label><select id="schoolworkType" name="kind"><option value="event">Event</option><option value="assignment">Assignment</option><option value="exam">Exam</option></select>';
eventForm.querySelector(".event-dialog-heading").insertAdjacentElement("afterend", schoolworkType);

const schoolworkTypeInput = document.getElementById("schoolworkType");
const eventCategoryField = document.getElementById("eventCategory").closest("div");
const eventTitleLabel = eventForm.querySelector('label[for="eventTitle"]');
const eventSubmitButton = eventForm.querySelector('[type="submit"]');

function updateSchoolworkForm() {
  const kind = schoolworkTypeInput.value;
  const isEvent = kind === "event";
  eventTitleLabel.textContent = kind === "assignment" ? "Assignment name" : kind === "exam" ? "Exam name" : "Event name";
  eventCategoryField.hidden = !isEvent;
  if (!isEvent) document.getElementById("eventCategory").value = "school";
  eventSubmitButton.textContent = `Save ${kind}`;
  document.getElementById("eventDialogTitle").textContent = `Add ${kind === "event" ? "an event" : `a ${kind}`}`;
}

schoolworkTypeInput.addEventListener("change", updateSchoolworkForm);
const openAddEventDialog = document.getElementById("addEventButton");
openAddEventDialog.addEventListener("click", () => {
  schoolworkTypeInput.value = "event";
  updateSchoolworkForm();
});

// Capture submission before events.js's event-only handler so all item kinds share validation/storage.
eventForm.addEventListener("submit", (event) => {
  event.preventDefault();
  event.stopImmediatePropagation();

  const title = document.getElementById("eventTitle").value.trim();
  const date = eventDateInput.value;
  const kind = schoolworkTypeInput.value;
  const category = kind === "event" ? document.getElementById("eventCategory").value : "school";
  const time = document.getElementById("eventTime").value;
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? parseDate(date) : new Date(NaN);

  if (!title) {
    document.getElementById("eventTitle").setCustomValidity("Enter a name for this item.");
    document.getElementById("eventTitle").reportValidity();
    document.getElementById("eventTitle").setCustomValidity("");
    return;
  }
  if (!isInRange(parsedDate) || dateKey(parsedDate) !== date || !["event", "assignment", "exam"].includes(kind) || !["school", "home"].includes(category)) {
    eventDateInput.setCustomValidity("Choose a date in the planner range.");
    eventDateInput.reportValidity();
    eventDateInput.setCustomValidity("");
    return;
  }

  personalEvents.push({
    id: `personal-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    date,
    category,
    time,
    kind,
  });
  savePersonalEvents();
  state.anchorDate = parsedDate;
  render();
  eventDialog.close();
  eventForm.reset();
  schoolworkTypeInput.value = "event";
  updateSchoolworkForm();
}, true);

const getItemsWithEvents = getItemsForDate;
getItemsForDate = function (date) {
  const items = getItemsWithEvents(date);
  const schoolworkIds = new Set(personalEvents.filter((item) => item.kind === "assignment" || item.kind === "exam").map((item) => item.id));
  const retained = items.filter((item) => !schoolworkIds.has(item.itemKey));
  if (!isInRange(date) || (state.page !== "dashboard" && state.page !== "school")) return retained;
  const key = dateKey(date);
  const customSchoolwork = personalEvents
    .filter((item) => item.date === key && item.category === "school" && (item.kind === "assignment" || item.kind === "exam"))
    .map((item) => ({ ...item, type: item.kind, shortTitle: item.title, itemKey: item.id, personal: true }));
  return [...retained, ...customSchoolwork];
};

const renderBuiltInSchoolwork = renderExams;
renderExams = function () {
  renderBuiltInSchoolwork();
  const today = dateKey(startOfDay(new Date()));
  const schoolWork = [
    ...exams.map((item) => ({ ...item, categoryLabel: "Exam" })),
    ...assignments.map((item) => ({ ...item, categoryLabel: "Assignment" })),
    ...personalEvents.filter((item) => item.category === "school").map((item) => ({
      ...item,
      categoryLabel: item.kind === "exam" ? "Exam" : item.kind === "assignment" ? "Assignment" : "School event",
    })),
  ].sort((a, b) => a.date.localeCompare(b.date) || (a.time || "").localeCompare(b.time || "") || a.title.localeCompare(b.title));

  document.getElementById("examList").innerHTML = schoolWork.length ? schoolWork.map((item) => {
    const date = formatDate(parseDate(item.date), { month: "short", day: "numeric", year: "numeric" });
    const timeLabel = item.time ? ` · ${escapeHtml(item.time)}` : "";
    const status = item.date < today ? "Past" : item.date === today ? "Today" : "Upcoming";
    const removeButton = item.personal || item.kind ? `<button class="event-delete" type="button" data-delete-event="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(item.title)}">×</button>` : "";
    return `<div class="exam-row"><div class="exam-name"><span class="exam-icon" aria-hidden="true">◆</span><span>${escapeHtml(item.title)}<span class="exam-time">${escapeHtml(item.categoryLabel)} · ${escapeHtml(date)}${timeLabel} · ${status}</span></span></div><span class="countdown">${status}</span>${removeButton}</div>`;
  }).join("") : '<p class="empty-state">No school assignments or exams.</p>';
};

const calendarItemWithEvents = calendarItemHtml;
calendarItemHtml = function (item) {
  if (!item.personal) return calendarItemWithEvents(item);
  const label = item.type === "exam" ? "Exam" : "Assignment";
  const timeLabel = item.time ? ` · ${escapeHtml(item.time)}` : "";
  return `<div class="calendar-item personal-schoolwork ${item.type}" title="${escapeHtml(`${label}: ${item.title}`)}"><span class="item-symbol" aria-hidden="true">◆</span><span>${escapeHtml(item.shortTitle)}${timeLabel}</span><button class="event-delete" type="button" data-delete-event="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(item.title)}">×</button></div>`;
};

updateSchoolworkForm();
render();
