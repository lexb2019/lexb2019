const restDurationInput = document.getElementById("restDuration");
const restDurationValue = document.getElementById("restDurationValue");
const startSessionButton = document.getElementById("startSession");
const resetSessionButton = document.getElementById("resetSession");
const sessionStatus = document.getElementById("sessionStatus");
const timerDisplay = document.getElementById("timerDisplay");
const timerLabel = document.getElementById("timerLabel");
const readingForm = document.getElementById("readingForm");
const readingProgress = document.getElementById("readingProgress");
const summary = document.getElementById("summary");
const logbook = document.getElementById("logbook");
const systolicInput = document.getElementById("systolic");
const diastolicInput = document.getElementById("diastolic");
const addMedButton = document.getElementById("addMed");
const medInput = document.getElementById("medInput");
const medTags = document.getElementById("medTags");

let restSeconds = Number(restDurationInput.value);
let timerId = null;
let currentPhase = "idle";
let readings = [];
let medTagList = [];

const formatTime = (seconds) => {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainder = String(seconds % 60).padStart(2, "0");
  return `${minutes}:${remainder}`;
};

const updateRestDisplay = () => {
  restDurationValue.textContent = `${restSeconds}s`;
};

const updateProgressText = () => {
  const step = Math.min(readings.length + 1, 3);
  readingProgress.textContent = `Reading ${step} of 3.`;
};

const setStatus = (text) => {
  sessionStatus.textContent = text;
};

const resetTimer = () => {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
};

const startCountdown = (seconds, label, onComplete) => {
  resetTimer();
  timerLabel.textContent = label;
  let remaining = seconds;
  timerDisplay.textContent = formatTime(remaining);
  timerId = setInterval(() => {
    remaining -= 1;
    timerDisplay.textContent = formatTime(remaining);
    if (remaining <= 0) {
      resetTimer();
      onComplete();
    }
  }, 1000);
};

const enableReadingForm = (enabled) => {
  readingForm.querySelectorAll("input, button").forEach((element) => {
    element.disabled = !enabled;
  });
};

const startRestTimer = () => {
  currentPhase = "rest";
  setStatus("Rest quietly before the first reading.");
  enableReadingForm(false);
  startCountdown(restSeconds, "Rest countdown", () => {
    currentPhase = "reading";
    setStatus("Take your first reading now.");
    enableReadingForm(true);
  });
};

const startIntervalTimer = () => {
  currentPhase = "interval";
  setStatus("Wait one minute before the next reading.");
  enableReadingForm(false);
  startCountdown(60, "Interval countdown", () => {
    currentPhase = "reading";
    setStatus("Take the next reading now.");
    enableReadingForm(true);
  });
};

const collectSessionDetails = () => {
  const errors = [];
  if (document.getElementById("errorTalking").checked) {
    errors.push("Talking");
  }
  if (document.getElementById("errorLegs").checked) {
    errors.push("Legs crossed");
  }
  if (document.getElementById("errorCaffeine").checked) {
    errors.push("Caffeine/exercise within 30 min");
  }

  return {
    posture: document.getElementById("posture").value,
    arm: document.getElementById("arm").value,
    cuffFit: document.getElementById("cuffFit").value,
    timeOfDay: document.getElementById("timeOfDay").value,
    errors,
    meds: [...medTagList],
  };
};

const renderSummary = (average, details) => {
  const errorText = details.errors.length
    ? `<p class="error-flag">Flags: ${details.errors.join(", ")}</p>`
    : "";
  summary.classList.remove("muted");
  summary.innerHTML = `
    <p><strong>Average blood pressure</strong>: ${average.systolic}/${average.diastolic}</p>
    <p>Posture: ${details.posture}. Arm: ${details.arm}. Cuff fit: ${details.cuffFit}. Time: ${details.timeOfDay}.</p>
    ${errorText}
    <p>Medication tags: ${details.meds.length ? details.meds.join(", ") : "None"}</p>
  `;
};

const renderLogbookEntry = (average, details) => {
  const entry = document.createElement("div");
  entry.className = "log-card";
  const timestamp = new Date().toLocaleString();
  const errors = details.errors.length
    ? `<span class="error-flag">${details.errors.join(", ")}</span>`
    : "None";
  entry.innerHTML = `
    <div class="log-card__header">
      <span>${average.systolic}/${average.diastolic} avg</span>
      <span>${timestamp}</span>
    </div>
    <div>Posture: ${details.posture} · Arm: ${details.arm} · Cuff fit: ${details.cuffFit}</div>
    <div>Time: ${details.timeOfDay} · Errors: ${errors}</div>
    <div>Medication tags: ${details.meds.length ? details.meds.join(", ") : "None"}</div>
  `;

  if (logbook.querySelector(".muted")) {
    logbook.innerHTML = "";
  }
  logbook.prepend(entry);
};

const finishSession = () => {
  const average = {
    systolic: Math.round((readings[1].systolic + readings[2].systolic) / 2),
    diastolic: Math.round((readings[1].diastolic + readings[2].diastolic) / 2),
  };
  const details = collectSessionDetails();
  setStatus("Session complete.");
  timerLabel.textContent = "Session complete";
  timerDisplay.textContent = "00:00";
  enableReadingForm(false);
  renderSummary(average, details);
  renderLogbookEntry(average, details);
  currentPhase = "complete";
};

const handleReadingSubmit = (event) => {
  event.preventDefault();
  if (currentPhase !== "reading") {
    return;
  }
  const systolic = Number(systolicInput.value);
  const diastolic = Number(diastolicInput.value);
  readings.push({ systolic, diastolic });
  systolicInput.value = "";
  diastolicInput.value = "";
  updateProgressText();

  if (readings.length < 3) {
    startIntervalTimer();
  } else {
    finishSession();
  }
};

const resetSession = () => {
  readings = [];
  currentPhase = "idle";
  resetTimer();
  timerLabel.textContent = "Rest countdown";
  timerDisplay.textContent = "00:00";
  enableReadingForm(false);
  setStatus("Session not started.");
  summary.textContent = "Complete the session to see your average.";
  summary.classList.add("muted");
  updateProgressText();
};

const renderMedTags = () => {
  medTags.innerHTML = "";
  medTagList.forEach((tag, index) => {
    const chip = document.createElement("span");
    chip.className = "tag";
    chip.innerHTML = `${tag} <button type="button" data-index="${index}">×</button>`;
    medTags.appendChild(chip);
  });
};

const addMedTag = () => {
  const value = medInput.value.trim();
  if (!value) {
    return;
  }
  medTagList.push(value);
  medInput.value = "";
  renderMedTags();
};

restDurationInput.addEventListener("input", (event) => {
  restSeconds = Number(event.target.value);
  updateRestDisplay();
});

startSessionButton.addEventListener("click", () => {
  if (currentPhase !== "idle" && currentPhase !== "complete") {
    return;
  }
  readings = [];
  updateProgressText();
  startRestTimer();
});

resetSessionButton.addEventListener("click", resetSession);
readingForm.addEventListener("submit", handleReadingSubmit);
addMedButton.addEventListener("click", addMedTag);
medInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    addMedTag();
  }
});

medTags.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) {
    return;
  }
  const index = Number(button.dataset.index);
  medTagList.splice(index, 1);
  renderMedTags();
});

updateRestDisplay();
resetSession();
