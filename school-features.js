<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#f4f6fb" />
  <meta name="description" content="A simple school and home planner for September through December 2026." />
  <title>StudyLife — School & Home Planner</title>
  <link rel="stylesheet" href="styles.css" />
  <script src="script.js" defer></script>
  <script src="school-features.js" defer></script>
</head>
<body>
  <main class="app-shell">
    <aside class="sidebar" aria-label="Main navigation">
      <div>
        <a class="brand" href="#dashboard" aria-label="StudyLife dashboard">
          <span class="brand-mark" aria-hidden="true">S</span>
          <span>StudyLife</span>
        </a>
        <nav class="nav">
          <button class="nav-button active" data-page="dashboard" type="button" aria-current="page"><span aria-hidden="true">▦</span> Dashboard</button>
          <button class="nav-button" data-page="school" type="button"><span aria-hidden="true">🎓</span> School</button>
          <button class="nav-button" data-page="home" type="button"><span aria-hidden="true">⌂</span> Home</button>
        </nav>
      </div>
      <div class="sidebar-footer">
        <button id="themeToggle" class="theme-toggle" type="button" aria-label="Switch to dark mode">
          <span id="themeIcon" aria-hidden="true">☾</span>
          <span id="themeLabel">Dark mode</span>
        </button>
        <p class="range-note">Planner range<br /><strong>Sep 22 – Dec 31, 2026</strong></p>
      </div>
    </aside>

    <section class="main-content">
      <header class="topbar">
        <div>
          <p class="eyebrow" id="todayLabel">Your planner</p>
          <h1 id="pageTitle">Dashboard</h1>
        </div>
        <button id="todayButton" class="secondary-button" type="button">Back to today</button>
      </header>

      <div class="controls">
        <div class="segmented" role="group" aria-label="Calendar view">
          <button class="view-button active" data-view="week" type="button" aria-pressed="true">Week</button>
          <button class="view-button" data-view="month" type="button" aria-pressed="false">Month</button>
          <button class="view-button" data-view="quarter" type="button" aria-pressed="false">3 Months</button>
        </div>
        <div class="date-controls" aria-label="Change date range">
          <button id="previousPeriod" class="icon-button" type="button" aria-label="Previous period">←</button>
          <span id="periodLabel" class="period-label" aria-live="polite"></span>
          <button id="nextPeriod" class="icon-button" type="button" aria-label="Next period">→</button>
        </div>
      </div>

      <section id="stats" class="stats-grid" aria-label="Planner summary"></section>

      <section id="calendarSection" class="card calendar-card" aria-labelledby="calendarTitle">
        <div class="card-header">
          <div>
            <p class="eyebrow">Schedule</p>
            <h2 id="calendarTitle">Weekly schedule</h2>
          </div>
          <div class="legend" aria-label="Calendar key">
            <span><i class="dot exam-dot" aria-hidden="true"></i> Exam</span>
            <span><i class="dot chore-dot" aria-hidden="true"></i> Chore</span>
          </div>
        </div>
        <div id="calendar" aria-live="polite"></div>
      </section>

      <section class="bottom-grid">
        <article id="examPanel" class="card" aria-labelledby="examHeading">
          <div class="card-header">
            <div>
              <p class="eyebrow">School</p>
              <h2 id="examHeading">Upcoming exams</h2>
            </div>
          </div>
          <div id="examList" class="exam-list"></div>
        </article>

        <article id="checklistPanel" class="card" aria-labelledby="checklistHeading">
          <div class="card-header">
            <div>
              <p class="eyebrow">Home</p>
              <h2 id="checklistHeading">Chore checklist</h2>
            </div>
          </div>
          <div id="progressList" class="progress-list"></div>
        </article>
      </section>
      <p class="footer-note">Your checked chores, assignments, and theme are saved in this browser.</p>
    </section>
  </main>
</body>
</html>
