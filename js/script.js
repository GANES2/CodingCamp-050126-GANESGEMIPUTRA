// Simple To-Do App (single file)
// Features: add + filter + delete + validate + localStorage

const LS_KEY = "todo_items_v1";

const form = document.getElementById("todoForm");
const taskInput = document.getElementById("taskInput");
const dateInput = document.getElementById("dateInput");
const tbody = document.getElementById("todoBody");
const emptyState = document.getElementById("emptyState");
const statsEl = document.getElementById("stats");
const deleteAllBtn = document.getElementById("deleteAllBtn");
const clearDoneBtn = document.getElementById("clearDoneBtn");
const searchInput = document.getElementById("searchInput");
const toastEl = document.getElementById("toast");

let items = loadItems();
let activeFilter = "all";
let searchText = "";

// ---------- Utilities ----------
function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function todayISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function formatDate(iso) {
  if (!iso) return "-";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function isOverdue(item) {
  if (item.done) return false;
  if (!item.due) return false;
  return item.due < todayISO();
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove("show"), 1400);
}

function saveItems() {
  localStorage.setItem(LS_KEY, JSON.stringify(items));
}

function loadItems() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function validateInput(task, due) {
  const trimmed = task.trim();

  if (!trimmed) return "Task cannot be empty.";
  if (trimmed.length < 3) return "Task must be at least 3 characters.";
  if (!due) return "Due date must be selected.";
  // optionally disallow past date:
  // if (due < todayISO()) return "Due date cannot be in the past.";
  return null;
}

// ---------- Rendering ----------
function applyFilter(list) {
  let filtered = [...list];

  // search
  if (searchText) {
    const q = searchText.toLowerCase();
    filtered = filtered.filter(it => it.task.toLowerCase().includes(q));
  }

  // radio filter
  if (activeFilter === "active") filtered = filtered.filter(it => !it.done);
  if (activeFilter === "done") filtered = filtered.filter(it => it.done);
  if (activeFilter === "overdue") filtered = filtered.filter(it => isOverdue(it));

  // sort: overdue first, then by due date, then latest
  filtered.sort((a, b) => {
    const ao = isOverdue(a) ? 0 : 1;
    const bo = isOverdue(b) ? 0 : 1;
    if (ao !== bo) return ao - bo;
    if (a.due !== b.due) return (a.due || "9999-12-31").localeCompare(b.due || "9999-12-31");
    return b.createdAt - a.createdAt;
  });

  return filtered;
}

function updateStats() {
  const total = items.length;
  const done = items.filter(i => i.done).length;
  const overdue = items.filter(i => isOverdue(i)).length;
  statsEl.textContent = `${total} items • ${done} done • ${overdue} overdue`;
}

function render() {
  const view = applyFilter(items);

  tbody.innerHTML = "";
  if (view.length === 0) {
    emptyState.style.display = "block";
  } else {
    emptyState.style.display = "none";
  }

  for (const it of view) {
    const tr = document.createElement("tr");

    const tdTask = document.createElement("td");
    const taskSpan = document.createElement("span");
    taskSpan.className = `taskText ${it.done ? "done" : ""}`;
    taskSpan.textContent = it.task;
    tdTask.appendChild(taskSpan);

    const tdDue = document.createElement("td");
    tdDue.textContent = formatDate(it.due);

    const tdStatus = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "badge " + (it.done ? "done" : (isOverdue(it) ? "overdue" : "active"));
    badge.textContent = it.done ? "Done" : (isOverdue(it) ? "Overdue" : "Active");
    tdStatus.appendChild(badge);

    const tdActions = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "iconBtn ok";
    toggleBtn.textContent = it.done ? "Undo" : "Done";
    toggleBtn.addEventListener("click", () => toggleDone(it.id));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "iconBtn danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteOne(it.id));

    actions.appendChild(toggleBtn);
    actions.appendChild(delBtn);
    tdActions.appendChild(actions);

    tr.appendChild(tdTask);
    tr.appendChild(tdDue);
    tr.appendChild(tdStatus);
    tr.appendChild(tdActions);

    tbody.appendChild(tr);
  }

  updateStats();
}

// ---------- Actions ----------
function addItem(task, due) {
  items.push({
    id: uid(),
    task: task.trim(),
    due,
    done: false,
    createdAt: Date.now(),
  });
  saveItems();
  render();
}

function toggleDone(id) {
  const it = items.find(x => x.id === id);
  if (!it) return;
  it.done = !it.done;
  saveItems();
  render();
}

function deleteOne(id) {
  items = items.filter(x => x.id !== id);
  saveItems();
  render();
}

function deleteAll() {
  items = [];
  saveItems();
  render();
}

function clearDone() {
  const before = items.length;
  items = items.filter(x => !x.done);
  if (items.length !== before) {
    saveItems();
    render();
    showToast("Done items cleared.");
  } else {
    showToast("No done items to clear.");
  }
}

// ---------- Events ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const task = taskInput.value;
  const due = dateInput.value;

  const err = validateInput(task, due);
  if (err) {
    showToast(err);
    return;
  }

  addItem(task, due);
  showToast("Task added!");

  taskInput.value = "";
  dateInput.value = "";
  taskInput.focus();
});

document.querySelectorAll('input[name="filter"]').forEach(r => {
  r.addEventListener("change", () => {
    activeFilter = r.value;
    render();
  });
});

searchInput.addEventListener("input", () => {
  searchText = searchInput.value.trim();
  render();
});

deleteAllBtn.addEventListener("click", () => {
  if (items.length === 0) return showToast("List is already empty.");
  const ok = confirm("Delete ALL tasks?");
  if (!ok) return;
  deleteAll();
  showToast("All tasks deleted.");
});

clearDoneBtn.addEventListener("click", clearDone);

// Initial render
render();
