const state = { projects: [], tasks: [], projectId: null, status: "", coachHistory: [] };
const $ = (selector) => document.querySelector(selector);
const statusLabels = { todo: "To do", in_progress: "In progress", blocked: "Blocked", done: "Done" };

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${response.status})`);
  }
  return response.status === 204 ? null : response.json();
}

function notify(message = "") { $("#message").textContent = message; }
function setTheme(theme, persist = false) {
  const dark = theme === "dark";
  if (dark) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  const toggle = $("#theme-toggle");
  toggle.setAttribute("aria-pressed", String(dark));
  toggle.textContent = dark ? "☼ Light mode" : "◐ Dark mode";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#151915" : "#f7f7f4";
  if (persist) {
    try { localStorage.setItem("taskspring-theme", dark ? "dark" : "light"); } catch (_) { /* Theme still works for this page. */ }
  }
}
try { setTheme(localStorage.getItem("taskspring-theme") || "light"); } catch (_) { setTheme("light"); }
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

async function loadProjects(preferredId = state.projectId) {
  const [projects, portfolio] = await Promise.all([api("/projects"), api("/portfolio/summary")]);
  state.projects = projects;
  $("#portfolio-total").textContent = portfolio.total_projects;
  $("#portfolio-completed").textContent = portfolio.completed_projects;
  $("#portfolio-remaining").textContent = portfolio.remaining_projects;
  const select = $("#project-select");
  select.innerHTML = state.projects.map((project) => `<option value="${project.id}">${escapeHtml(project.name)}</option>`).join("");
  if (!state.projects.length) {
    state.projectId = null;
    $("#rename-project-open").disabled = true;
    $("#project-description").textContent = "Create a project to get started.";
    renderEmptyProject();
    return;
  }
  state.projectId = state.projects.some((project) => project.id === Number(preferredId)) ? Number(preferredId) : state.projects[0].id;
  select.value = state.projectId;
  $("#rename-project-open").disabled = false;
  await loadProject();
}

function renderEmptyProject() {
  state.tasks = [];
  $("#stat-total").textContent = "0";
  $("#stat-progress").textContent = "0";
  $("#stat-done").textContent = "0";
  $("#stat-percent").textContent = "0";
  $("#progress-bar").style.width = "0%";
  $("#task-list").innerHTML = "";
  $("#skill-map").innerHTML = '<div class="skill-map-empty">Add skills to your tasks to build a project skill map.</div>';
  $("#opportunities-list").innerHTML = '<p class="skill-map-empty">Add skills to tasks to see suggested learning paths.</p>';
  $("#empty-state").hidden = false;
  $("#new-task-open").disabled = true;
}

async function loadProject() {
  const project = state.projects.find((item) => item.id === state.projectId);
  if (!project) return renderEmptyProject();
  $("#new-task-open").disabled = false;
  $("#project-description").textContent = project.description || "";
  const query = new URLSearchParams({ limit: "100" });
  if (state.status) query.set("status", state.status);
  const [tasks, summary, skills] = await Promise.all([
    api(`/projects/${state.projectId}/tasks?${query}`),
    api(`/projects/${state.projectId}/summary`),
    api(`/projects/${state.projectId}/skills`),
  ]);
  state.tasks = tasks;
  $("#stat-total").textContent = summary.total;
  $("#stat-progress").textContent = summary.in_progress;
  $("#stat-done").textContent = summary.done;
  $("#stat-percent").textContent = summary.completion_percent;
  $("#progress-bar").style.width = `${summary.completion_percent}%`;
  $("#skill-map").innerHTML = skills.length
    ? skills.map((skill) => {
      const percent = Math.round((skill.completed_count * 100) / skill.task_count);
      return `<div class="skill-map-item"><div class="skill-map-meta"><span>${escapeHtml(skill.skill_name)}</span><small>${skill.completed_count}/${skill.task_count} tasks complete</small></div><div class="skill-progress"><span style="width:${percent}%"></span></div></div>`;
    }).join("")
    : '<div class="skill-map-empty">Add skills to your tasks to build a project skill map.</div>';
  renderOpportunities(skills);
  const body = $("#task-list");
  $("#empty-state").hidden = tasks.length > 0;
  body.innerHTML = tasks.map((task) => `
    <tr>
      <td><div class="task-title">${escapeHtml(task.title)}</div>${task.description ? `<div class="task-desc">${escapeHtml(task.description)}</div>` : ""}${task.acceptance_criteria ? `<div class="task-criteria"><b>Done when:</b> ${escapeHtml(task.acceptance_criteria)}</div>` : ""}</td>
      <td><div class="skill-tags">${(task.required_skills || []).length ? task.required_skills.map((skill) => `<span class="skill-tag">${escapeHtml(skill)}</span>`).join("") : '<span class="no-skills">Not specified</span>'}</div></td>
      <td><select class="status-select status-${task.status}" data-status-id="${task.id}" aria-label="Status for ${escapeHtml(task.title)}">${Object.entries(statusLabels).map(([value, label]) => `<option value="${value}" ${task.status === value ? "selected" : ""}>${label}</option>`).join("")}</select></td>
      <td><span class="priority">${"●".repeat(task.priority)}${"○".repeat(5 - task.priority)} &nbsp;${task.priority}/5</span></td>
      <td><span class="due">${task.due_date ? new Date(`${task.due_date}T00:00:00`).toLocaleDateString() : "—"}</span></td>
      <td><div class="task-actions"><button class="row-edit" data-edit-id="${task.id}" aria-label="Edit ${escapeHtml(task.title)}">Edit</button><button class="row-delete" data-delete-id="${task.id}" aria-label="Delete ${escapeHtml(task.title)}">×</button></div></td>
    </tr>`).join("");
}

function renderOpportunities(skills) {
  const pathways = [
    { role: "Backend developer", skills: ["Python", "FastAPI", "REST APIs", "PostgreSQL"] },
    { role: "Database developer", skills: ["PostgreSQL", "SQL", "data modeling", "pgAdmin"] },
    { role: "Data analyst", skills: ["SQL", "PostgreSQL", "data modeling", "data analysis"] },
  ];
  const tracked = new Map(skills.map((skill) => [skill.skill_name.trim().toLowerCase(), skill]));
  if (!tracked.size) {
    $("#opportunities-list").innerHTML = '<p class="skill-map-empty">Add skills to tasks to see suggested learning paths.</p>';
    return;
  }
  const suggestions = pathways.map((pathway) => {
    const matched = pathway.skills.filter((skill) => tracked.has(skill.toLowerCase()));
    const next = pathway.skills.filter((skill) => !tracked.has(skill.toLowerCase()));
    return { ...pathway, matched, next, fit: Math.round((matched.length / pathway.skills.length) * 100) };
  }).sort((a, b) => b.matched.length - a.matched.length || a.role.localeCompare(b.role)).slice(0, 3);
  $("#opportunities-list").innerHTML = suggestions.map((item) =>
    `<article class="opportunity-item"><div class="opportunity-title"><strong>${escapeHtml(item.role)}</strong><span>${item.fit}% tracked</span></div><p>${item.matched.length ? `Already tracked: ${item.matched.map(escapeHtml).join(", ")}` : "No matching skills tracked yet."}</p><small>Explore next: ${item.next.length ? item.next.map(escapeHtml).join(", ") : "Add advanced tasks in this area."}</small></article>`
  ).join("");
}

function resetCoachChat() {
  state.coachHistory = [];
  $("#coach-messages").innerHTML = '<div class="coach-message coach-assistant">Hi! I can help you plan the next step using this project’s tasks and skills.</div>';
}

function appendCoachMessage(role, content) {
  const message = document.createElement("div");
  message.className = `coach-message coach-${role}`;
  message.textContent = content;
  $("#coach-messages").append(message);
  $("#coach-messages").scrollTop = $("#coach-messages").scrollHeight;
}

async function checkCoachStatus() {
  try {
    const result = await api("/ai/status");
    $("#coach-status").textContent = result.enabled
      ? `Ready · ${result.model}`
      : "To enable chat, configure OPENAI_API_KEY on the server.";
    $("#coach-input").disabled = !result.enabled;
    $("#coach-form button[type=submit]").disabled = !result.enabled;
    document.querySelectorAll("[data-coach-prompt]").forEach((button) => { button.disabled = !result.enabled; });
  } catch (error) {
    $("#coach-status").textContent = error.message;
  }
}

async function askCoach(message) {
  if (!state.projectId || !message.trim()) return;
  const form = $("#coach-form");
  const submit = form.querySelector("button[type=submit]");
  submit.disabled = true;
  $("#coach-status").textContent = "Thinking…";
  try {
    const result = await api("/ai/chat", {
      method: "POST",
      body: JSON.stringify({ project_id: state.projectId, message: message.trim(), history: state.coachHistory.slice(-8) }),
    });
    state.coachHistory.push({ role: "user", content: message.trim() }, { role: "assistant", content: result.reply });
    state.coachHistory = state.coachHistory.slice(-8);
    appendCoachMessage("user", message.trim());
    appendCoachMessage("assistant", result.reply);
    $("#coach-status").textContent = `Answered with ${result.model}`;
    $("#coach-input").value = "";
  } catch (error) {
    $("#coach-status").textContent = error.message;
  } finally {
    submit.disabled = !$("#coach-input").disabled;
  }
}

function showDialog(id) { document.getElementById(id).showModal(); }
function closeDialog(id) { document.getElementById(id).close(); }

$("#project-select").addEventListener("change", async (event) => {
  if (state.projectId !== Number(event.target.value)) resetCoachChat();
  state.projectId = Number(event.target.value);
  notify();
  try { await loadProject(); } catch (error) { notify(error.message); }
});
$("#status-filter").addEventListener("change", async (event) => {
  state.status = event.target.value;
  try { await loadProject(); } catch (error) { notify(error.message); }
});
$("#theme-toggle").addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true);
});
$("#new-project-open").addEventListener("click", () => showDialog("project-dialog"));
$("#new-task-open").addEventListener("click", () => state.projectId && showDialog("task-dialog"));
$("#rename-project-open").addEventListener("click", () => {
  const project = state.projects.find((item) => item.id === state.projectId);
  if (!project) return;
  const form = $("#rename-form");
  form.elements.name.value = project.name;
  form.elements.description.value = project.description || "";
  showDialog("rename-dialog");
});
document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => closeDialog(button.dataset.close)));

$("#project-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  try {
    const project = await api("/projects", { method: "POST", body: JSON.stringify({ name: form.get("name"), description: form.get("description") || "" }) });
    formElement.reset();
    closeDialog("project-dialog");
    notify();
    await loadProjects(project.id);
  } catch (error) { notify(error.message); }
});

$("#rename-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const projectId = state.projectId;
  try {
    const project = await api(`/projects/${projectId}`, {
      method: "PATCH",
      body: JSON.stringify({ name: form.get("name"), description: form.get("description") || "" }),
    });
    closeDialog("rename-dialog");
    notify();
    await loadProjects(project.id);
  } catch (error) { notify(error.message); }
});

$("#task-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const dueDate = form.get("due_date");
  try {
    const requiredSkills = String(form.get("required_skills") || "").split(",").map((skill) => skill.trim()).filter(Boolean);
    await api(`/projects/${state.projectId}/tasks`, { method: "POST", body: JSON.stringify({ title: form.get("title"), description: form.get("description") || "", priority: Number(form.get("priority")), due_date: dueDate || null, required_skills: requiredSkills, acceptance_criteria: form.get("acceptance_criteria") || "" }) });
    formElement.reset();
    closeDialog("task-dialog");
    notify();
    await loadProjects();
  } catch (error) { notify(error.message); }
});

$("#task-list").addEventListener("click", (event) => {
  const taskId = Number(event.target.dataset.editId);
  if (!taskId) return;
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) return;
  const form = $("#edit-task-form");
  form.elements.title.value = task.title;
  form.elements.description.value = task.description || "";
  form.elements.status.value = task.status;
  form.elements.priority.value = task.priority;
  form.elements.due_date.value = task.due_date || "";
  form.elements.required_skills.value = (task.required_skills || []).join(", ");
  form.elements.acceptance_criteria.value = task.acceptance_criteria || "";
  form.dataset.taskId = taskId;
  showDialog("edit-task-dialog");
});

$("#edit-task-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  try {
    const requiredSkills = String(form.get("required_skills") || "").split(",").map((skill) => skill.trim()).filter(Boolean);
    await api(`/tasks/${formElement.dataset.taskId}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: form.get("title"),
        description: form.get("description") || "",
        status: form.get("status"),
        priority: Number(form.get("priority")),
        due_date: form.get("due_date") || null,
        required_skills: requiredSkills,
        acceptance_criteria: form.get("acceptance_criteria") || "",
      }),
    });
    closeDialog("edit-task-dialog");
    notify();
    await loadProjects();
  } catch (error) { notify(error.message); }
});

$("#task-list").addEventListener("change", async (event) => {
  const taskId = event.target.dataset.statusId;
  if (!taskId) return;
  try {
    await api(`/tasks/${taskId}`, { method: "PATCH", body: JSON.stringify({ status: event.target.value }) });
    notify();
    await loadProjects();
  } catch (error) { notify(error.message); }
});

$("#task-list").addEventListener("click", async (event) => {
  const taskId = event.target.dataset.deleteId;
  if (!taskId || !window.confirm("Delete this task?")) return;
  try {
    await api(`/tasks/${taskId}`, { method: "DELETE" });
    notify();
    await loadProjects();
  } catch (error) { notify(error.message); }
});

$("#coach-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  await askCoach($("#coach-input").value);
});
document.querySelectorAll("[data-coach-prompt]").forEach((button) => {
  button.addEventListener("click", () => askCoach(button.dataset.coachPrompt));
});

$("#sign-out").addEventListener("click", async () => {
  try { await api("/auth/logout", { method: "POST" }); } finally { window.location.assign("/"); }
});

async function initializeDashboard() {
  try {
    const user = await api("/auth/me");
    $("#user-name").textContent = user.display_name;
    $("#user-email").textContent = user.email;
    $("#user-avatar").textContent = user.display_name.trim().slice(0, 2).toUpperCase();
    await api("/health");
    $("#db-status").textContent = "Connected";
    await loadProjects();
    await checkCoachStatus();
  } catch (error) {
    if (error.message.includes("Sign in") || error.message.includes("session expired")) {
      window.location.replace("/");
      return;
    }
    $("#db-status").textContent = "Connection issue";
    notify(`${error.message}. Check that the API and PostgreSQL are running.`);
  }
}

initializeDashboard();
