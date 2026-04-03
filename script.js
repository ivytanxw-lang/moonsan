const STORAGE_KEY = "kitty-cycle-tracker";
const STARTER_PERIOD = {
  id: "starter-period-2026-03-12",
  startDate: "2026-03-12",
  endDate: "2026-03-19",
  createdAt: "2026-04-03T09:00:00.000Z",
};

const state = loadState();

const periodForm = document.querySelector("#periodForm");
const dailyForm = document.querySelector("#dailyForm");
const breakoutForm = document.querySelector("#breakoutForm");
const barrysForm = document.querySelector("#barrysForm");
const faceMapButtons = [...document.querySelectorAll(".zone")];
const tabButtons = [...document.querySelectorAll(".tab-button")];
const tabPanels = [...document.querySelectorAll(".tab-panel")];

const periodList = document.querySelector("#periodList");
const dailyList = document.querySelector("#dailyList");
const breakoutList = document.querySelector("#breakoutList");
const barrysList = document.querySelector("#barrysList");
const barrysStats = document.querySelector("#barrysStats");
const insightsContainer = document.querySelector("#insights");
const syncStatus = document.querySelector("#syncStatus");
const exportButton = document.querySelector("#exportButton");
const exportCsvButton = document.querySelector("#exportCsvButton");
const importButton = document.querySelector("#importButton");
const importFile = document.querySelector("#importFile");

const todayPhase = document.querySelector("#todayPhase");
const todaySummary = document.querySelector("#todaySummary");
const cycleDayValue = document.querySelector("#cycleDayValue");
const milesValue = document.querySelector("#milesValue");
const moodValue = document.querySelector("#moodValue");

initializeDefaults();
wireEvents();
render();
registerServiceWorker();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      periods: saved?.periods ?? [],
      dailyLogs: saved?.dailyLogs ?? [],
      breakoutLogs: saved?.breakoutLogs ?? [],
      barrysLogs: saved?.barrysLogs ?? [],
      selectedZones: [],
    };
  } catch {
    return {
      periods: [],
      dailyLogs: [],
      breakoutLogs: [],
      barrysLogs: [],
      selectedZones: [],
    };
  }
}

function initializeDefaults() {
  if (!state.periods.length) {
    state.periods = [STARTER_PERIOD];
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        periods: state.periods,
        dailyLogs: state.dailyLogs,
        breakoutLogs: state.breakoutLogs,
        barrysLogs: state.barrysLogs,
      }),
    );
  }

  const today = toDateInputValue(new Date());
  dailyForm.entryDate.value = today;
  breakoutForm.breakoutDate.value = today;
  barrysForm.trainingDate.value = today;
}

function wireEvents() {
  periodForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(periodForm);
    const startDate = formData.get("startDate");
    const endDate = formData.get("endDate");

    if (!startDate || !endDate || startDate > endDate) {
      window.alert("Please choose a valid period start and end date.");
      return;
    }

    state.periods.unshift({
      id: crypto.randomUUID(),
      startDate,
      endDate,
      createdAt: new Date().toISOString(),
    });

    state.periods.sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
    periodForm.reset();
    saveAndRender();
  });

  dailyForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(dailyForm);
    const entry = {
      id: crypto.randomUUID(),
      entryDate: formData.get("entryDate"),
      mood: formData.get("mood"),
      feelings: formData.get("feelings").trim(),
      sick: formData.get("sick"),
      miles: Number(formData.get("miles") || 0),
      createdAt: new Date().toISOString(),
    };

    if (!entry.entryDate || !entry.mood) {
      window.alert("Please add a date and mood for your daily check-in.");
      return;
    }

    state.dailyLogs.unshift(entry);
    state.dailyLogs.sort((a, b) => new Date(b.entryDate) - new Date(a.entryDate));
    dailyForm.reset();
    dailyForm.entryDate.value = toDateInputValue(new Date());
    saveAndRender();
  });

  breakoutForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(breakoutForm);
    const zones = [...state.selectedZones];
    const entry = {
      id: crypto.randomUUID(),
      breakoutDate: formData.get("breakoutDate"),
      severity: formData.get("severity"),
      zones,
      notes: formData.get("notes").trim(),
      createdAt: new Date().toISOString(),
    };

    if (!entry.breakoutDate || !entry.severity) {
      window.alert("Please add a breakout date and severity.");
      return;
    }

    if (!zones.length) {
      window.alert("Pick at least one face area for the breakout.");
      return;
    }

    state.breakoutLogs.unshift(entry);
    state.breakoutLogs.sort(
      (a, b) => new Date(b.breakoutDate) - new Date(a.breakoutDate),
    );
    state.selectedZones = [];
    updateFaceMap();
    breakoutForm.reset();
    breakoutForm.breakoutDate.value = toDateInputValue(new Date());
    saveAndRender();
  });

  barrysForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(barrysForm);
    const entry = {
      id: crypto.randomUUID(),
      trainingDate: formData.get("trainingDate"),
      distance: Number(formData.get("distance") || 0),
      instructor: formData.get("instructor").trim(),
      feeling: formData.get("feeling"),
      notes: formData.get("notes").trim(),
      createdAt: new Date().toISOString(),
    };

    if (!entry.trainingDate || !entry.feeling || entry.distance <= 0) {
      window.alert("Please add a Barry's date, miles, and how class felt.");
      return;
    }

    state.barrysLogs.unshift(entry);
    state.barrysLogs.sort(
      (a, b) => new Date(b.trainingDate) - new Date(a.trainingDate),
    );
    barrysForm.reset();
    barrysForm.trainingDate.value = toDateInputValue(new Date());
    saveAndRender();
  });

  faceMapButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const zone = button.dataset.zone;
      if (state.selectedZones.includes(zone)) {
        state.selectedZones = state.selectedZones.filter((item) => item !== zone);
      } else {
        state.selectedZones.push(zone);
      }
      breakoutForm.zones.value = state.selectedZones.join(", ");
      updateFaceMap();
    });
  });

  exportButton.addEventListener("click", exportBackup);
  exportCsvButton.addEventListener("click", exportCsv);
  importButton.addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", importBackup);
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => setActiveTab(button.dataset.tab));
  });
}

function saveAndRender() {
  const { periods, dailyLogs, breakoutLogs, barrysLogs } = state;
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ periods, dailyLogs, breakoutLogs, barrysLogs }),
  );
  render();
}

function render() {
  updateSummary();
  renderPeriods();
  renderDailyLogs();
  renderBreakoutLogs();
  renderBarrysLogs();
  renderInsights();
  renderSyncStatus();
}

function updateSummary() {
  const today = startOfDay(new Date());
  const cycle = calculateCycle(today);
  const latestDaily = state.dailyLogs[0];
  const totalMiles = state.barrysLogs.reduce(
    (sum, log) => sum + Number(log.distance || 0),
    0,
  );

  if (!cycle) {
    todayPhase.textContent = "No cycle data yet";
    todaySummary.textContent =
      "Save one period entry and your tracker will estimate where you are in your cycle.";
    cycleDayValue.textContent = "-";
  } else {
    todayPhase.textContent = cycle.phase;
    todaySummary.textContent = `${cycle.summary} ${cycle.care}`;
    cycleDayValue.textContent = cycle.day;
  }

  moodValue.textContent = latestDaily?.mood ?? "-";
  milesValue.textContent = totalMiles.toFixed(2);
}

function renderPeriods() {
  renderList(
    periodList,
    state.periods.slice(0, 4).map((period) => {
      const duration = dayDiff(period.startDate, period.endDate) + 1;
      return `
        <strong>${formatDate(period.startDate)} to ${formatDate(period.endDate)}</strong>
        <div class="muted">${duration} day period</div>
      `;
    }),
  );
}

function renderDailyLogs() {
  renderList(
    dailyList,
    state.dailyLogs.slice(0, 5).map((log) => {
      const moodLine = `${log.mood} • ${log.sick === "Yes" ? "Sick day" : "Not sick"}`;
      const feelings = log.feelings || "No extra notes";
      const cycle = calculateCycle(startOfDay(new Date(log.entryDate)));
      return `
        <strong>${formatDate(log.entryDate)}</strong>
        <div>${moodLine}</div>
        <div class="muted">${cycle ? cycle.phase : "No cycle estimate"}</div>
        <div class="muted">${feelings}</div>
      `;
    }),
  );
}

function renderBreakoutLogs() {
  renderList(
    breakoutList,
    state.breakoutLogs.slice(0, 5).map((log) => {
      const zones = log.zones.join(", ");
      return `
        <strong>${formatDate(log.breakoutDate)} • ${log.severity}</strong>
        <div>${zones}</div>
        <div class="muted">${log.notes || "No extra skin notes"}</div>
      `;
    }),
  );
}

function renderBarrysLogs() {
  renderList(
    barrysList,
    state.barrysLogs.slice(0, 5).map((log) => `
      <strong>${formatDate(log.trainingDate)} • ${log.distance.toFixed(2)} miles</strong>
      <div>${log.feeling}${log.instructor ? ` • ${log.instructor}` : ""}</div>
      <div class="muted">${log.notes || "No extra Barry's notes"}</div>
    `),
  );

  if (!state.barrysLogs.length) {
    barrysStats.innerHTML = `
      <div class="insight">No Barry's sessions yet. Your totals will show up here.</div>
    `;
    return;
  }

  const totalMiles = state.barrysLogs.reduce(
    (sum, log) => sum + Number(log.distance || 0),
    0,
  );
  const averageMiles = totalMiles / state.barrysLogs.length;
  const latestFeeling = state.barrysLogs[0]?.feeling ?? "-";

  barrysStats.innerHTML = `
    <div class="insight"><strong>${totalMiles.toFixed(2)} miles</strong> logged at Barry's.</div>
    <div class="insight"><strong>${averageMiles.toFixed(2)} miles</strong> average per session.</div>
    <div class="insight">Most recent class felt <strong>${latestFeeling}</strong>.</div>
  `;
}

function renderInsights() {
  const insights = [];

  if (state.periods.length) {
    const avgCycleLength = estimateCycleLength();
    if (avgCycleLength) {
      insights.push(
        `Your average cycle estimate is about <strong>${avgCycleLength} days</strong>.`,
      );
    }
  }

  if (state.dailyLogs.length) {
    const sickDays = state.dailyLogs.filter((log) => log.sick === "Yes").length;
    insights.push(`You marked yourself sick on <strong>${sickDays}</strong> day(s).`);
  }

  if (state.barrysLogs.length) {
    const totalMiles = state.barrysLogs.reduce(
      (sum, log) => sum + Number(log.distance || 0),
      0,
    );
    insights.push(
      `You have logged <strong>${totalMiles.toFixed(2)} Barry miles</strong> across <strong>${state.barrysLogs.length}</strong> Barry's sessions.`,
    );
  }

  if (state.breakoutLogs.length) {
    const zoneCounts = new Map();
    state.breakoutLogs.forEach((log) => {
      log.zones.forEach((zone) => {
        zoneCounts.set(zone, (zoneCounts.get(zone) || 0) + 1);
      });
    });
    const [topZone] = [...zoneCounts.entries()].sort((a, b) => b[1] - a[1]);
    if (topZone) {
      insights.push(
        `Your most logged breakout area is <strong>${topZone[0]}</strong> with <strong>${topZone[1]}</strong> entries.`,
      );
    }
  }

  if (!insights.length) {
    insightsContainer.innerHTML = `
      <div class="insight">
        Start adding entries and this area will show cycle and wellness trends.
      </div>
    `;
    return;
  }

  insightsContainer.innerHTML = insights
    .map((text) => `<div class="insight">${text}</div>`)
    .join("");
}

function renderList(container, items) {
  if (!items.length) {
    container.innerHTML = document.querySelector("#emptyStateTemplate").innerHTML;
    return;
  }

  container.innerHTML = items.map((item) => `<li>${item}</li>`).join("");
}

function updateFaceMap() {
  faceMapButtons.forEach((button) => {
    const active = state.selectedZones.includes(button.dataset.zone);
    button.classList.toggle("active", active);
  });
}

function renderSyncStatus() {
  const lastUpdated = latestUpdatedAt();
  if (!lastUpdated) {
    syncStatus.textContent =
      "Your tracker works on iPhone as a home-screen app. Export a backup to Files and save it in iCloud Drive to keep a copy in iCloud.";
    return;
  }

  syncStatus.textContent =
    `Last updated ${formatDateTime(lastUpdated)}. Export a backup to iCloud Drive anytime to keep a cloud copy.`;
}

function exportBackup() {
  const payload = {
    exportedAt: new Date().toISOString(),
    periods: state.periods,
    dailyLogs: state.dailyLogs,
    breakoutLogs: state.breakoutLogs,
    barrysLogs: state.barrysLogs,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `kitty-cycle-backup-${toDateInputValue(new Date())}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function exportCsv() {
  const rows = [];

  rows.push(["sheet", "date", "start_date", "end_date", "cycle_day", "phase", "mood", "feelings", "sick", "breakout_severity", "breakout_zones", "breakout_notes", "barrys_distance_miles", "barrys_instructor", "barrys_feeling", "barrys_notes"]);

  state.periods.forEach((entry) => {
    rows.push([
      "periods",
      "",
      entry.startDate,
      entry.endDate,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
    ]);
  });

  state.dailyLogs.forEach((entry) => {
    const cycle = calculateCycle(startOfDay(new Date(entry.entryDate)));
    rows.push([
      "daily_logs",
      entry.entryDate,
      "",
      "",
      cycle?.day ?? "",
      cycle?.phase ?? "",
      entry.mood,
      entry.feelings ?? "",
      entry.sick,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
    ]);
  });

  state.breakoutLogs.forEach((entry) => {
    rows.push([
      "breakout_logs",
      entry.breakoutDate,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      entry.severity,
      entry.zones.join(" | "),
      entry.notes ?? "",
      "",
      "",
      "",
      "",
    ]);
  });

  state.barrysLogs.forEach((entry) => {
    rows.push([
      "barrys_logs",
      entry.trainingDate,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      entry.distance.toFixed(2),
      entry.instructor ?? "",
      entry.feeling,
      entry.notes ?? "",
    ]);
  });

  const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `moonsan-export-${toDateInputValue(new Date())}.csv`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function importBackup(event) {
  const [file] = event.target.files;
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      state.periods = Array.isArray(parsed.periods) ? parsed.periods : [];
      state.dailyLogs = Array.isArray(parsed.dailyLogs) ? parsed.dailyLogs : [];
      state.breakoutLogs = Array.isArray(parsed.breakoutLogs)
        ? parsed.breakoutLogs
        : [];
      state.barrysLogs = Array.isArray(parsed.barrysLogs) ? parsed.barrysLogs : [];
      state.selectedZones = [];
      saveAndRender();
      updateFaceMap();
      window.alert("Backup imported.");
    } catch {
      window.alert("That backup file could not be read.");
    } finally {
      importFile.value = "";
    }
  };
  reader.readAsText(file);
}

function latestUpdatedAt() {
  const allDates = [
    ...state.periods.map((entry) => entry.createdAt),
    ...state.dailyLogs.map((entry) => entry.createdAt),
    ...state.breakoutLogs.map((entry) => entry.createdAt),
    ...state.barrysLogs.map((entry) => entry.createdAt),
  ].filter(Boolean);

  if (!allDates.length) return null;
  return allDates.sort().at(-1);
}

function csvEscape(value) {
  const text = String(value ?? "");
  if (text.includes(",") || text.includes("\"") || text.includes("\n")) {
    return `"${text.replaceAll("\"", "\"\"")}"`;
  }
  return text;
}

function formatDateTime(value) {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Ignore service worker failures in local file mode.
    });
  });
}

function setActiveTab(tabName) {
  tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabName);
  });
  tabPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === tabName);
  });
}

function calculateCycle(targetDate) {
  if (!state.periods.length) return null;

  const sorted = [...state.periods].sort(
    (a, b) => new Date(a.startDate) - new Date(b.startDate),
  );
  const targetTime = targetDate.getTime();

  let activePeriod = null;
  let lastPeriod = null;
  let nextPeriod = null;

  sorted.forEach((period) => {
    const start = startOfDay(new Date(period.startDate));
    const end = startOfDay(new Date(period.endDate));
    if (targetTime >= start.getTime() && targetTime <= end.getTime()) {
      activePeriod = period;
    }
    if (start.getTime() <= targetTime) {
      lastPeriod = period;
    }
    if (!nextPeriod && start.getTime() > targetTime) {
      nextPeriod = period;
    }
  });

  if (activePeriod) {
    const day = dayDiff(activePeriod.startDate, toDateInputValue(targetDate)) + 1;
    return {
      day,
      phase: "Menstrual phase",
      summary: `You're on day ${day} of your period, so this is your soft-girl reset moment.`,
      care: "Go extra gentle on yourself today: cozy rest, good hydration, warm meals, and comfort-first plans.",
    };
  }

  if (!lastPeriod) {
    return {
      day: "-",
      phase: "Pre-cycle",
      summary: "Your selected date is before your first logged period.",
      care: "Keep tracking, gorgeous. The more dates you log, the more personal and accurate your cycle view gets.",
    };
  }

  const cycleLength = estimateCycleLength() || 28;
  const cycleDay = dayDiff(lastPeriod.startDate, toDateInputValue(targetDate)) + 1;
  const periodLength = dayDiff(lastPeriod.startDate, lastPeriod.endDate) + 1;
  let phase = "Follicular phase";
  let summary = `You are around cycle day ${cycleDay}.`;

  if (cycleDay <= periodLength) {
    phase = "Menstrual phase";
    summary = `You are on day ${cycleDay} of your recorded period.`;
  } else if (cycleDay < cycleLength - 14) {
    phase = "Follicular phase";
    summary = `This is usually the build-up phase before ovulation.`;
  } else if (cycleDay <= cycleLength - 12) {
    phase = "Ovulation window";
    summary = `This looks close to your likely ovulation window.`;
  } else {
    phase = "Luteal phase";
    summary = `This is the stretch after ovulation and before the next period.`;
  }

  if (nextPeriod) {
    const daysUntilNext = dayDiff(toDateInputValue(targetDate), nextPeriod.startDate);
    summary += ` ${daysUntilNext} day(s) until your next recorded period starts.`;
  }

  return { day: cycleDay, phase, summary, care: getCareTip(phase, cycleDay) };
}

function getCareTip(phase, cycleDay) {
  if (phase === "Menstrual phase") {
    return "Go extra gentle on yourself today: cozy rest, good hydration, warm meals, and comfort-first plans.";
  }
  if (phase === "Follicular phase") {
    return "Your energy may be picking up, so this is a gorgeous time for fresh plans, movement, and getting things done.";
  }
  if (phase === "Ovulation window") {
    return "You may be feeling extra magnetic and energized, so lean into confidence, movement, and main-character energy.";
  }
  if (phase === "Luteal phase") {
    if (cycleDay >= 23) {
      return "Your body might want a little more softness right now, so protect your energy, eat well, rest up, and treat yourself with extra love.";
    }
    return "Your energy may start dipping a little here, so pace yourself, stay nourished, and keep things calm and cute.";
  }
  return "Stay tuned in to your body and keep choosing what helps you feel your best.";
}

function estimateCycleLength() {
  if (state.periods.length < 2) return 28;
  const sorted = [...state.periods].sort(
    (a, b) => new Date(a.startDate) - new Date(b.startDate),
  );
  const gaps = [];
  for (let index = 1; index < sorted.length; index += 1) {
    gaps.push(dayDiff(sorted[index - 1].startDate, sorted[index].startDate));
  }
  const average = gaps.reduce((sum, value) => sum + value, 0) / gaps.length;
  return Math.round(average);
}

function dayDiff(start, end) {
  const startDate = startOfDay(new Date(start));
  const endDate = startOfDay(new Date(end));
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((endDate - startDate) / msPerDay);
}

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
