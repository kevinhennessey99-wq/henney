const STORAGE_KEY = "relay-dashboard-v1";

const initialState = {
  leads: [
    {
      id: "lead-1",
      name: "Olivia Chen",
      contact: "olivia.chen@email.com",
      status: "New",
      createdAt: Date.now() - 12 * 60 * 1000,
      messages: [
        { text: "Hi! I’m looking for someone to help with a kitchen renovation. Do you have time for a quick chat this week?", from: "customer", at: Date.now() - 12 * 60 * 1000 },
      ],
    },
    {
      id: "lead-2",
      name: "Marcus Rivera",
      contact: "(555) 019-2048",
      status: "Responding",
      createdAt: Date.now() - 58 * 60 * 1000,
      messages: [
        { text: "Hello, I saw your site and wanted to ask about getting an estimate for a bathroom remodel.", from: "customer", at: Date.now() - 58 * 60 * 1000 },
        { text: "Hi Marcus! Happy to help. We’d love to learn a little more about the space. Would you prefer a quick call or an in-person visit?", from: "business", at: Date.now() - 47 * 60 * 1000 },
      ],
    },
    {
      id: "lead-3",
      name: "Priya Patel",
      contact: "priya.p@email.com",
      status: "New",
      createdAt: Date.now() - 3 * 60 * 60 * 1000,
      messages: [
        { text: "Do you offer consultations for small business websites? I’d love to know what the process looks like.", from: "customer", at: Date.now() - 3 * 60 * 60 * 1000 },
      ],
    },
  ],
  automations: [
    { id: "auto-1", name: "The instant hello", trigger: "New inquiry", action: "Send instant reply", enabled: true, runs: 32, icon: "✳" },
    { id: "auto-2", name: "A gentle nudge", trigger: "Lead has no reply", action: "Send a friendly follow-up", enabled: true, runs: 18, icon: "↗" },
    { id: "auto-3", name: "Make time", trigger: "Appointment requested", action: "Offer appointment times", enabled: true, runs: 12, icon: "◷" },
  ],
  appointments: [
    { id: "appt-1", customer: "Jamie Wilson", service: "Discovery call", at: Date.now() + 26 * 60 * 60 * 1000 },
    { id: "appt-2", customer: "Taylor Brooks", service: "Project consultation", at: Date.now() + 51 * 60 * 60 * 1000 },
    { id: "appt-3", customer: "Morgan Lee", service: "Follow-up meeting", at: Date.now() + 4 * 24 * 60 * 60 * 1000 },
  ],
  selectedLeadId: "lead-1",
  handled: 24,
  captured: 16,
  booked: 8,
};

const views = ["overview", "inbox", "automations", "appointments"];
const viewTitles = { overview: "Overview", inbox: "Inbox", automations: "Automations", appointments: "Appointments" };
let storageLoadFailed = false;
let state = loadState();
let toastTimer;

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(initialState);
    const parsed = JSON.parse(saved);
    if (!parsed || !Array.isArray(parsed.leads) || !Array.isArray(parsed.automations) || !Array.isArray(parsed.appointments)) {
      throw new Error("Saved dashboard data has an unexpected format.");
    }
    return { ...structuredClone(initialState), ...parsed };
  } catch (error) {
    console.error("Could not load saved Relay data:", error);
    storageLoadFailed = true;
    return structuredClone(initialState);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error("Could not save Relay data:", error);
    showToast("Your browser could not save this change. Check your storage settings.");
    return false;
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}

function relativeTime(timestamp) {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(timestamp);
}

function dateParts(timestamp) {
  const date = new Date(timestamp);
  return {
    day: new Intl.DateTimeFormat(undefined, { day: "2-digit" }).format(date),
    month: new Intl.DateTimeFormat(undefined, { month: "short" }).format(date),
    time: new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date),
  };
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function getSelectedLead() {
  return state.leads.find((lead) => lead.id === state.selectedLeadId) || state.leads[0];
}

function renderMetrics() {
  document.querySelector("#handledMetric").textContent = state.handled;
  document.querySelector("#capturedMetric").textContent = state.captured;
  document.querySelector("#bookedMetric").textContent = state.booked;
  document.querySelector("#leadTotal").textContent = state.leads.length;
  document.querySelector("#inboxCount").textContent = state.leads.filter((lead) => lead.status === "New").length;
  document.querySelector("#activityTotal").textContent = 128 + Math.max(0, state.handled - 24);
}

function renderRecentLeads() {
  const recent = [...state.leads].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  document.querySelector("#recentLeads").innerHTML = recent.length
    ? recent.map((lead, index) => {
      const lastMessage = lead.messages.at(-1)?.text || "New conversation";
      const statusClass = lead.status === "Responding" ? "responding" : "";
      return `<div class="lead-row">
        <span class="lead-avatar color-${index % 4}">${escapeHTML(initials(lead.name))}</span>
        <div class="lead-copy"><strong>${escapeHTML(lead.name)}</strong><span>${escapeHTML(lastMessage)}</span></div>
        <time class="lead-time">${escapeHTML(relativeTime(lead.createdAt))}</time>
        <span class="lead-status ${statusClass}">${escapeHTML(lead.status)}</span>
      </div>`;
    }).join("")
    : '<div class="empty-state"><strong>Your inbox is nice and quiet.</strong>New leads will show up here.</div>';
}

function renderInbox() {
  const leads = [...state.leads].sort((a, b) => b.createdAt - a.createdAt);
  const selectedLead = getSelectedLead();
  document.querySelector("#leadList").innerHTML = leads.length
    ? leads.map((lead, index) => {
      const lastMessage = lead.messages.at(-1)?.text || "";
      const statusClass = lead.status === "Responding" ? "responding" : "";
      return `<button class="lead-list-item ${lead.id === selectedLead?.id ? "selected" : ""}" data-lead-id="${escapeHTML(lead.id)}">
        <span class="lead-avatar color-${index % 4}">${escapeHTML(initials(lead.name))}</span>
        <span class="lead-list-copy"><span><strong>${escapeHTML(lead.name)}</strong><time>${escapeHTML(relativeTime(lead.createdAt))}</time></span><p>${escapeHTML(lastMessage)}</p></span>
        <span class="lead-status ${statusClass}">${escapeHTML(lead.status)}</span>
      </button>`;
    }).join("")
    : '<div class="empty-state"><strong>No conversations yet.</strong>Capture a lead to start your inbox.</div>';

  const header = document.querySelector("#conversationHeader");
  const messages = document.querySelector("#messages");
  const replyInput = document.querySelector("#replyInput");
  if (!selectedLead) {
    header.innerHTML = '<div class="empty-state"><strong>Welcome to your inbox.</strong>Select a conversation to see the details.</div>';
    messages.innerHTML = "";
    replyInput.disabled = true;
    return;
  }
  replyInput.disabled = false;
  header.innerHTML = `<span class="lead-avatar">${escapeHTML(initials(selectedLead.name))}</span>
    <div><strong>${escapeHTML(selectedLead.name)}</strong><span>${escapeHTML(selectedLead.contact)}</span></div>
    <span class="lead-status ${selectedLead.status === "Responding" ? "responding" : ""}">${escapeHTML(selectedLead.status)}</span>`;
  messages.innerHTML = selectedLead.messages.map((message) => `<div class="message ${message.from === "business" ? "outgoing" : ""}">
    ${escapeHTML(message.text)}<time>${escapeHTML(new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(message.at))}</time>
  </div>`).join("");
  messages.scrollTop = messages.scrollHeight;
}

function renderAutomations() {
  const enabled = state.automations.filter((automation) => automation.enabled);
  document.querySelector("#overviewAutomations").innerHTML = enabled.length
    ? enabled.slice(0, 3).map((automation) => `<div class="mini-automation">
      <span class="mini-automation-icon">${escapeHTML(automation.icon || "✳")}</span>
      <div><strong>${escapeHTML(automation.name)}</strong><span>${escapeHTML(automation.trigger)}</span></div>
    </div>`).join("")
    : '<div class="empty-state">No automations are running. Create one when you’re ready.</div>';

  document.querySelector("#automationGrid").innerHTML = state.automations.length
    ? state.automations.map((automation) => `<article class="panel automation-card">
      <div class="automation-card-top">
        <span class="automation-card-icon">${escapeHTML(automation.icon || "✳")}</span>
        <div class="automation-card-title"><h3>${escapeHTML(automation.name)}</h3><p>Created for your demo workspace</p></div>
        <button class="toggle" type="button" role="switch" aria-label="${automation.enabled ? "Pause" : "Enable"} ${escapeHTML(automation.name)}" aria-pressed="${Boolean(automation.enabled)}" data-toggle-automation="${escapeHTML(automation.id)}"></button>
      </div>
      <div class="automation-flow"><strong>${escapeHTML(automation.trigger)}</strong><span class="flow-arrow">→</span><strong>${escapeHTML(automation.action)}</strong></div>
      <div class="automation-card-footer"><span class="status-pill ${automation.enabled ? "" : "paused"}">${automation.enabled ? "Active in demo" : "Paused"}</span><span>${Number(automation.runs) || 0} demo runs</span></div>
    </article>`).join("")
    : '<div class="panel empty-state"><strong>Your first automation is a small step toward more breathing room.</strong>Create one to get started.</div>';
}

function renderAppointments() {
  const appointments = [...state.appointments].sort((a, b) => a.at - b.at);
  const today = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(Date.now());
  document.querySelector("#appointmentDateLabel").textContent = today;
  document.querySelector("#appointmentList").innerHTML = appointments.length
    ? appointments.map((appointment) => {
      const parts = dateParts(appointment.at);
      return `<div class="appointment-row">
        <div class="appointment-date"><strong>${escapeHTML(parts.day)}</strong><span>${escapeHTML(parts.month)}</span></div>
        <div class="appointment-copy"><strong>${escapeHTML(appointment.customer)}</strong><span>${escapeHTML(appointment.service)}</span></div>
        <time class="appointment-time">${escapeHTML(parts.time)}</time>
      </div>`;
    }).join("")
    : '<div class="empty-state"><strong>Your calendar has room to grow.</strong>Book an appointment to add it here.</div>';
}

function render() {
  renderMetrics();
  renderRecentLeads();
  renderInbox();
  renderAutomations();
  renderAppointments();
}

function navigate(view) {
  if (!views.includes(view)) return;
  document.querySelectorAll(".view").forEach((section) => {
    const active = section.id === `${view}View`;
    section.classList.toggle("active", active);
    section.hidden = !active;
  });
  document.querySelectorAll(".nav-item").forEach((button) => {
    const active = button.dataset.view === view;
    button.classList.toggle("active", active);
    button.setAttribute("aria-current", active ? "page" : "false");
  });
  document.querySelector("#breadcrumbTitle").textContent = viewTitles[view];
  document.querySelector("#pageTitle").innerHTML = view === "overview"
    ? 'Good morning, Sam <span class="heading-wave">✳</span>'
    : escapeHTML(viewTitles[view]);
  document.querySelector("#pageSubtitle").textContent = view === "overview"
    ? "Here’s what’s happening across your business today."
    : {
      inbox: "Every conversation, in one calm place.",
      automations: "A little help with the things that happen every day.",
      appointments: "Make room for good work.",
    }[view];
  document.querySelector("#newAutomation").hidden = view === "automations";
}

function openModal(id) {
  const modal = document.querySelector(`#${id}`);
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  modal.querySelector("input, select, textarea")?.focus();
}

function closeModal(modal) {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function init() {
  const now = new Date();
  document.querySelector("#todayLabel").textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now).toUpperCase();

  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => navigate(button.dataset.view));
  });
  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      navigate(button.dataset.go);
    });
  });
  document.querySelector("#newAutomation").addEventListener("click", () => openModal("automationModal"));
  document.querySelector("[data-open-automation]").addEventListener("click", () => openModal("automationModal"));
  document.querySelector("#openLeadForm").addEventListener("click", () => openModal("leadModal"));
  document.querySelector("#closeModal").addEventListener("click", () => closeModal(document.querySelector("#automationModal")));
  document.querySelectorAll("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => closeModal(button.closest(".modal")));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") document.querySelectorAll(".modal.open").forEach(closeModal);
  });

  document.querySelector("#leadList").addEventListener("click", (event) => {
    const item = event.target.closest("[data-lead-id]");
    if (!item) return;
    state.selectedLeadId = item.dataset.leadId;
    renderInbox();
  });
  document.querySelector("#replyForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const lead = getSelectedLead();
    const input = document.querySelector("#replyInput");
    const text = input.value.trim();
    if (!lead || !text) return;
    lead.messages.push({ text, from: "business", at: Date.now() });
    lead.status = "Responding";
    state.handled += 1;
    saveState();
    input.value = "";
    render();
    showToast("Reply added to this demo conversation.");
  });
  document.querySelector("#automationGrid").addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-toggle-automation]");
    if (!toggle) return;
    const automation = state.automations.find((item) => item.id === toggle.dataset.toggleAutomation);
    if (!automation) return;
    automation.enabled = !automation.enabled;
    saveState();
    renderAutomations();
    showToast(automation.enabled ? "Automation enabled in this demo." : "Automation paused in this demo.");
  });
  document.querySelector("#automationForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.querySelector("#automationName").value.trim();
    if (!name) return;
    state.automations.unshift({
      id: `auto-${crypto.randomUUID()}`,
      name,
      trigger: document.querySelector("#automationTrigger").value,
      action: document.querySelector("#automationAction").value,
      enabled: true,
      runs: 0,
      icon: "✳",
    });
    saveState();
    renderAutomations();
    closeModal(document.querySelector("#automationModal"));
    event.currentTarget.reset();
    showToast("Automation created in your demo workspace.");
  });
  document.querySelector("#leadForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.querySelector("#leadName").value.trim();
    const contact = document.querySelector("#leadContact").value.trim();
    const message = document.querySelector("#leadMessage").value.trim();
    if (!name || !contact || !message) return;
    const lead = {
      id: `lead-${crypto.randomUUID()}`,
      name,
      contact,
      status: "New",
      createdAt: Date.now(),
      messages: [{ text: message, from: "customer", at: Date.now() }],
    };
    state.leads.unshift(lead);
    state.selectedLeadId = lead.id;
    state.captured += 1;
    saveState();
    render();
    closeModal(document.querySelector("#leadModal"));
    event.currentTarget.reset();
    navigate("inbox");
    showToast("New lead added to your demo inbox.");
  });
  document.querySelector("#appointmentForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const customer = document.querySelector("#customerName").value.trim();
    const service = document.querySelector("#serviceName").value.trim();
    const at = new Date(document.querySelector("#appointmentDate").value).getTime();
    if (!customer || !service || !Number.isFinite(at)) return;
    if (at <= Date.now()) {
      showToast("Choose a date and time in the future.");
      return;
    }
    state.appointments.push({ id: `appt-${crypto.randomUUID()}`, customer, service, at });
    state.booked += 1;
    saveState();
    render();
    event.currentTarget.reset();
    showToast("Appointment added to your demo calendar.");
  });

  const minimumDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  document.querySelector("#appointmentDate").min = minimumDate;
  render();
  if (storageLoadFailed) showToast("Saved dashboard data could not be read. Showing the sample workspace.");
}

init();
