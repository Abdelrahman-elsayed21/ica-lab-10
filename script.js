const universities = {
  "Cairo University": {
    code: "CU",
    program: "BSc Computer Science",
    weather: { latitude: 30.0444, longitude: 31.2357 },
    tasks: [
      { id: 1, category: "Deadlines", title: "Submit online application", detail: "Final submission through the university portal", due: "Dec 4", dueSoon: true, done: false },
      { id: 2, category: "Required documents", title: "Upload academic transcript", detail: "Certified secondary school transcript", done: true },
      { id: 3, category: "Required documents", title: "Complete personal statement", detail: "Maximum 650 words", due: "Dec 8", done: false },
      { id: 4, category: "Required documents", title: "Request recommendation letter", detail: "One academic reference required", done: true },
      { id: 5, category: "Campus visits", title: "Attend virtual campus tour", detail: "Computer Science faculty session", due: "Dec 12", done: false },
      { id: 6, category: "Decision tasks", title: "Review tuition and living costs", detail: "Compare against your annual budget", done: true },
      { id: 7, category: "Decision tasks", title: "Confirm course fit", detail: "Review modules and career outcomes", done: true }
    ]
  },
  "Ain Shams University": {
    code: "ASU",
    program: "BSc Computer Science",
    weather: { latitude: 30.0875, longitude: 31.3244 },
    tasks: [
      { id: 8, category: "Deadlines", title: "Submit application fee", detail: "Payment through applicant portal", due: "Dec 6", dueSoon: true, done: false },
      { id: 9, category: "Required documents", title: "Upload academic transcript", detail: "PDF or certified scan", done: true },
      { id: 10, category: "Required documents", title: "Upload language certificate", detail: "IELTS or TOEFL certificate", done: false },
      { id: 11, category: "Campus visits", title: "Book campus open day", detail: "Select an available tour date", done: false },
      { id: 12, category: "Decision tasks", title: "Compare course structure", detail: "Review required and elective modules", done: true }
    ]
  },
  "Alexandria University": {
    code: "AU",
    program: "BSc Software Engineering",
    weather: { latitude: 31.2001, longitude: 29.9187 },
    tasks: [
      { id: 13, category: "Deadlines", title: "Confirm application deadline", detail: "Verify international applicant date", done: false },
      { id: 14, category: "Required documents", title: "Prepare transcript", detail: "Certified academic records", done: false },
      { id: 15, category: "Required documents", title: "Draft personal statement", detail: "Explain your program motivation", done: false },
      { id: 16, category: "Decision tasks", title: "Review accommodation", detail: "Compare campus housing options", done: true }
    ]
  }
};

const STORAGE_KEY = "unicontrast-readiness-v1";
let selectedUniversity = "Cairo University";
let activeFilter = "All";

function loadSavedState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return;
    Object.keys(universities).forEach((name) => {
      if (Array.isArray(saved[name])) universities[name].tasks = saved[name];
    });
  } catch (_) {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function saveState() {
  const state = {};
  Object.entries(universities).forEach(([name, university]) => {
    state[name] = university.tasks;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getFilteredTasks() {
  const tasks = universities[selectedUniversity].tasks;
  if (activeFilter === "Completed") return tasks.filter((task) => task.done);
  if (activeFilter === "Pending") return tasks.filter((task) => !task.done);
  return tasks;
}

function renderTasks() {
  const tasks = universities[selectedUniversity].tasks;
  const filtered = getFilteredTasks();
  const taskList = document.getElementById("task-list");

  if (!filtered.length) {
    taskList.innerHTML = '<div class="empty-state">No tasks match this filter.</div>';
  } else {
    const groups = filtered.reduce((result, task) => {
      (result[task.category] ||= []).push(task);
      return result;
    }, {});

    taskList.innerHTML = Object.entries(groups).map(([category, items]) => `
      <div class="task-group">
        <div class="task-group-title">
          <h3>${escapeHtml(category)}</h3>
          <span>${items.filter((task) => task.done).length}/${items.length}</span>
        </div>
        ${items.map((task) => `
          <button class="task-row ${task.done ? "done" : ""}" type="button" data-task-id="${task.id}" aria-pressed="${task.done}">
            <span class="task-check" aria-hidden="true">✓</span>
            <span class="task-copy">
              <strong>${escapeHtml(task.title)}</strong>
              <small>${escapeHtml(task.detail)}</small>
            </span>
            ${task.dueSoon && !task.done ? '<em class="due-soon">Due soon</em>' : ""}
            ${task.due ? `<time>${escapeHtml(task.due)}</time>` : ""}
            <span class="row-arrow" aria-hidden="true">›</span>
          </button>
        `).join("")}
      </div>
    `).join("");
  }

  taskList.querySelectorAll(".task-row").forEach((button) => {
    button.addEventListener("click", () => toggleTask(Number(button.dataset.taskId)));
  });

  updateSummary();
  renderUniversityList();
  updateNextTask();
}

function toggleTask(id) {
  const task = universities[selectedUniversity].tasks.find((item) => item.id === id);
  if (!task) return;
  task.done = !task.done;
  saveState();
  renderTasks();
  showToast(task.done ? "Task marked complete." : "Task moved back to pending.");
}

function updateSummary() {
  const selectedTasks = universities[selectedUniversity].tasks;
  const selectedDone = selectedTasks.filter((task) => task.done).length;
  const percentage = selectedTasks.length ? Math.round((selectedDone / selectedTasks.length) * 100) : 0;

  const allTasks = Object.values(universities).flatMap((university) => university.tasks);
  const allDone = allTasks.filter((task) => task.done).length;
  const remaining = selectedTasks.length - selectedDone;
  const completed = selectedTasks.filter((task) => task.done).length;

  document.getElementById("percentage").textContent = `${percentage}%`;
  document.getElementById("progress-bar").style.width = `${percentage}%`;
  document.querySelector(".progress-track").setAttribute("aria-valuenow", percentage);
  document.getElementById("total-progress-text").textContent = `${allDone} of ${allTasks.length}`;
  document.getElementById("remaining-text").textContent = `${remaining} task${remaining === 1 ? "" : "s"} remaining`;
  document.getElementById("all-count").textContent = selectedTasks.length;
  document.getElementById("pending-count").textContent = remaining;
  document.getElementById("completed-count").textContent = completed;
  document.getElementById("progress-message").textContent =
    allDone === allTasks.length ? "All saved tasks are complete" : "Finish the essentials before you submit";
}

function renderUniversityList() {
  const list = document.getElementById("university-list");
  list.innerHTML = Object.entries(universities).map(([name, university]) => {
    const done = university.tasks.filter((task) => task.done).length;
    const status = done === university.tasks.length ? "Ready" : "In progress";
    return `
      <button class="university-option ${selectedUniversity === name ? "selected" : ""}" type="button" data-university="${name}">
        <span class="university-code">${university.code}</span>
        <span>
          <strong>${escapeHtml(name)}</strong>
          <small>${escapeHtml(university.program)}</small>
          <i>${done} of ${university.tasks.length} tasks complete</i>
        </span>
        <span class="university-status">${status}</span>
      </button>
    `;
  }).join("");

  list.querySelectorAll(".university-option").forEach((button) => {
    button.addEventListener("click", () => selectUniversity(button.dataset.university));
  });
}

function selectUniversity(name) {
  selectedUniversity = name;
  activeFilter = "All";
  document.querySelectorAll(".filter-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === "All");
  });

  const university = universities[name];
  document.getElementById("selected-code").textContent = university.code;
  document.getElementById("university-select").value = name;
  document.getElementById("checklist-subtitle").textContent = `${university.program} · Undergraduate`;
  document.getElementById("modal-university").textContent = `Create a task for ${name}.`;
  renderTasks();
  fetchWeather(university);
}

function updateNextTask() {
  const nextTask = universities[selectedUniversity].tasks.find((task) => !task.done);
  document.getElementById("next-task-university").textContent = selectedUniversity;
  document.getElementById("next-task-title").textContent = nextTask ? nextTask.title : "Application ready";
  document.getElementById("next-task-detail").textContent = nextTask ? nextTask.detail : "You completed every task.";
  const button = document.getElementById("mark-next-task");
  button.disabled = !nextTask;
  button.style.opacity = nextTask ? "1" : ".55";
  button.firstChild.textContent = nextTask ? "Mark as complete " : "Review application ";
}

async function fetchWeather(university) {
  const container = document.getElementById("weather-content");
  container.innerHTML = "<p>Loading live data...</p>";

  try {
    const { latitude, longitude } = university.weather;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Weather service unavailable");
    const data = await response.json();
    const temperature = Math.round(data.current.temperature_2m);
    const condition = weatherDescription(data.current.weather_code);
    container.innerHTML = `
      <strong>${temperature}°C</strong>
      <div><strong style="font-size:8px">${selectedUniversity}</strong><p>${condition}</p></div>
    `;
  } catch (_) {
    container.innerHTML = "<p>Live weather is temporarily unavailable.</p>";
  }
}

function weatherDescription(code) {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Foggy";
  if (code <= 57) return "Light rain";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain showers";
  if (code <= 99) return "Thunderstorm";
  return "Variable conditions";
}

function openModal() {
  const modal = document.getElementById("task-modal");
  modal.hidden = false;
  document.getElementById("modal-university").textContent = `Create a task for ${selectedUniversity}.`;
  document.getElementById("task-name").focus();
}

function closeModal() {
  document.getElementById("task-modal").hidden = true;
  document.getElementById("task-form").reset();
  document.getElementById("form-error").textContent = "";
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => { toast.hidden = true; }, 2600);
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

loadSavedState();

document.getElementById("university-select").addEventListener("change", (event) => selectUniversity(event.target.value));
document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll(".filter-button").forEach((item) => item.classList.toggle("active", item === button));
    renderTasks();
  });
});

document.getElementById("open-task-modal").addEventListener("click", openModal);
document.getElementById("close-task-modal").addEventListener("click", closeModal);
document.getElementById("cancel-task").addEventListener("click", closeModal);
document.getElementById("task-modal").addEventListener("mousedown", (event) => {
  if (event.target === event.currentTarget) closeModal();
});

document.getElementById("task-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.getElementById("task-name").value.trim();
  const date = document.getElementById("task-date").value;
  const error = document.getElementById("form-error");

  if (!name) {
    error.textContent = "Please enter a task name.";
    return;
  }
  if (!date) {
    error.textContent = "Please choose a deadline.";
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = new Date(`${date}T12:00:00`);
  if (deadline < today) {
    error.textContent = "Please choose today or a future deadline.";
    return;
  }

  const due = deadline.toLocaleDateTimeString ? deadline.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : deadline.toLocaleDateString();
  universities[selectedUniversity].tasks.push({
    id: Date.now(),
    category: "Custom tasks",
    title: name,
    detail: "Personal application task",
    due,
    done: false
  });
  saveState();
  closeModal();
  renderTasks();
  showToast("Custom task added.");
});

document.getElementById("mark-next-task").addEventListener("click", () => {
  const task = universities[selectedUniversity].tasks.find((item) => !item.done);
  if (task) toggleTask(task.id);
});

document.getElementById("menu-button").addEventListener("click", (event) => {
  const sidebar = document.getElementById("sidebar");
  const open = sidebar.classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(open));
});

document.getElementById("profile-button").addEventListener("click", () => {
  showToast("Feature owner: Abdelrahman Elsayed");
});

renderTasks();
fetchWeather(universities[selectedUniversity]);
