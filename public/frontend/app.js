const form = document.getElementById("record-form");
const nameInput = document.getElementById("name");
const fatherInput = document.getElementById("father");
const classInput = document.getElementById("studentClass");
const feeMonthInput = document.getElementById("feeMonth");
const amountInput = document.getElementById("amount");
const discountInput = document.getElementById("discount");
const paidAmountInput = document.getElementById("paidAmount");
const dueDateInput = document.getElementById("dueDate");
const paymentModeInput = document.getElementById("paymentMode");
const rollNoInput = document.getElementById("rollNo");
const notesInput = document.getElementById("notes");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit");
const messageEl = document.getElementById("form-message");
const tbody = document.getElementById("records-body");
const refreshBtn = document.getElementById("refresh-btn");
const searchInput = document.getElementById("search-input");
const statusFilter = document.getElementById("status-filter");
const kpiTotal = document.getElementById("kpi-total");
const kpiCollected = document.getElementById("kpi-collected");
const kpiPending = document.getElementById("kpi-pending");
const kpiOverdue = document.getElementById("kpi-overdue");
const studentCheckForm = document.getElementById("student-check-form");
const studentQueryInput = document.getElementById("student-query");
const studentResult = document.getElementById("student-result");
const authPanel = document.getElementById("auth-panel");
const appShell = document.getElementById("app-shell");
const authMessage = document.getElementById("auth-message");
const adminLoginForm = document.getElementById("admin-login-form");
const studentLoginForm = document.getElementById("student-login-form");
const tabAdmin = document.getElementById("tab-admin");
const tabStudent = document.getElementById("tab-student");
const adminUsernameInput = document.getElementById("admin-username");
const adminPasswordInput = document.getElementById("admin-password");
const studentLoginRollInput = document.getElementById("student-login-roll");
const studentLoginNameInput = document.getElementById("student-login-name");
const logoutBtn = document.getElementById("logout-btn");
const studentLogoutBtn = document.getElementById("student-logout-btn");
const sessionInfo = document.getElementById("session-info");
const formPanel = document.querySelector(".form-panel");
const listPanel = document.querySelector(".list-panel");
const studentCheckSection = document.getElementById("student-check-section");

const storageKey = "fee_management_records_v2";
let recordsCache = [];
let editingId = null;
let backendAvailable = true;
let currentSession = null;
let lastStudentMatches = [];

const ADMIN_CREDENTIALS = { username: "admin", password: "admin123" };

function setMessage(text, type) {
  messageEl.textContent = text || "";
  messageEl.className = "message" + (type ? ` ${type}` : "");
}

function setAuthMessage(text, type) {
  authMessage.textContent = text || "";
  authMessage.className = "message" + (type ? ` ${type}` : "");
}

function toNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function formatINR(n) {
  return `INR ${toNumber(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function normalizeDate(d) {
  return d ? new Date(`${d}T00:00:00`) : null;
}

function todayDateOnly() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function calcDue(record) {
  return Math.max(0, toNumber(record.amount) - toNumber(record.discount) - toNumber(record.paidAmount));
}

function calcStatus(record) {
  const due = calcDue(record);
  const dueDate = normalizeDate(record.dueDate);
  const today = todayDateOnly();
  if (due <= 0) return "Paid";
  if (dueDate && dueDate < today) return "Overdue";
  if (toNumber(record.paidAmount) > 0) return "Partial";
  return "Unpaid";
}

function statusClass(status) {
  return {
    Paid: "status-paid",
    Partial: "status-partial",
    Unpaid: "status-unpaid",
    Overdue: "status-overdue",
  }[status];
}

function setEditing(record) {
  editingId = record?.id || null;
  submitBtn.textContent = editingId ? "Save changes" : "Add record";
  cancelEditBtn.hidden = !editingId;
  if (!record) {
    form.reset();
    discountInput.value = "0";
    paidAmountInput.value = "0";
    paymentModeInput.value = "Cash";
    feeMonthInput.value = new Date().toISOString().slice(0, 7);
    dueDateInput.value = new Date().toISOString().slice(0, 10);
    return;
  }
  nameInput.value = record.name || "";
  fatherInput.value = record.father || "";
  classInput.value = record.studentClass || "";
  feeMonthInput.value = record.feeMonth || "";
  amountInput.value = toNumber(record.amount);
  discountInput.value = toNumber(record.discount);
  paidAmountInput.value = toNumber(record.paidAmount);
  dueDateInput.value = record.dueDate || "";
  paymentModeInput.value = record.paymentMode || "Cash";
  rollNoInput.value = record.rollNo || "";
  notesInput.value = record.notes || "";
}

cancelEditBtn.addEventListener("click", () => {
  setEditing(null);
  setMessage("");
  document.querySelectorAll("tr.selected").forEach((tr) => tr.classList.remove("selected"));
});

function escapeHtml(s) {
  const div = document.createElement("div");
  div.textContent = s == null ? "" : String(s);
  return div.innerHTML;
}

function loadLocalRecords() {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalRecords(records) {
  localStorage.setItem(storageKey, JSON.stringify(records));
}

function seedLocalRecords() {
  const existing = loadLocalRecords();
  if (existing.length) return;
  const now = new Date();
  const sample = [
    {
      id: crypto.randomUUID(),
      name: "Aarav Sharma",
      father: "Rakesh Sharma",
      studentClass: "10A",
      feeMonth: now.toISOString().slice(0, 7),
      amount: 3200,
      discount: 200,
      paidAmount: 3000,
      dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4).toISOString().slice(0, 10),
      paymentMode: "UPI",
      rollNo: "10A-17",
      notes: "Exam fee included",
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      name: "Isha Verma",
      father: "Mohan Verma",
      studentClass: "8B",
      feeMonth: now.toISOString().slice(0, 7),
      amount: 2800,
      discount: 0,
      paidAmount: 1200,
      dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2).toISOString().slice(0, 10),
      paymentMode: "Cash",
      rollNo: "8B-09",
      notes: "Requested reminder call",
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      name: "Kabir Ali",
      father: "Salman Ali",
      studentClass: "BCA-1",
      feeMonth: now.toISOString().slice(0, 7),
      amount: 6500,
      discount: 500,
      paidAmount: 0,
      dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 8).toISOString().slice(0, 10),
      paymentMode: "Bank Transfer",
      rollNo: "BCA1-23",
      notes: "",
      createdAt: new Date().toISOString(),
    },
  ];
  saveLocalRecords(sample);
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    const err = new Error(data?.error || res.statusText || "Request failed");
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

async function fetchRecords() {
  try {
    const data = await api("/api/records");
    backendAvailable = true;
    if (!Array.isArray(data?.records)) throw new Error("Invalid server response");
    return data.records;
  } catch {
    backendAvailable = false;
    seedLocalRecords();
    return loadLocalRecords();
  }
}

async function upsertRecord(record) {
  if (backendAvailable) {
    if (record.id) {
      await api(`/api/records/${encodeURIComponent(record.id)}`, {
        method: "PUT",
        body: JSON.stringify(record),
      });
      return;
    }
    await api("/api/records", { method: "POST", body: JSON.stringify(record) });
    return;
  }
  const local = loadLocalRecords();
  if (record.id) {
    const idx = local.findIndex((r) => r.id === record.id);
    if (idx >= 0) local[idx] = record;
  } else {
    record.id = crypto.randomUUID();
    local.unshift(record);
  }
  saveLocalRecords(local);
}

async function deleteRecordById(id) {
  if (backendAvailable) {
    await api(`/api/records/${encodeURIComponent(id)}`, { method: "DELETE" });
    return;
  }
  saveLocalRecords(loadLocalRecords().filter((r) => r.id !== id));
}

function getFilteredRecords(records) {
  const q = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;
  return records.filter((record) => {
    const computed = calcStatus(record);
    const matchStatus = status === "all" || computed === status;
    if (!matchStatus) return false;
    if (!q) return true;
    const text = [record.name, record.father, record.studentClass, record.rollNo].join(" ").toLowerCase();
    return text.includes(q);
  });
}

function renderKpis(records) {
  const total = records.reduce((sum, r) => sum + toNumber(r.amount) - toNumber(r.discount), 0);
  const collected = records.reduce((sum, r) => sum + toNumber(r.paidAmount), 0);
  const pending = records.reduce((sum, r) => sum + calcDue(r), 0);
  const overdue = records.filter((r) => calcStatus(r) === "Overdue").length;
  kpiTotal.textContent = formatINR(total);
  kpiCollected.textContent = formatINR(collected);
  kpiPending.textContent = formatINR(pending);
  kpiOverdue.textContent = String(overdue);
}

function renderStudentResult(query) {
  if (currentSession?.role === "student") {
    query = currentSession.student?.rollNo || currentSession.student?.name || query;
  }
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) {
    lastStudentMatches = [];
    studentResult.hidden = true;
    return;
  }
  const matches = recordsCache.filter((r) => {
    const roll = String(r.rollNo || "").toLowerCase();
    const name = String(r.name || "").toLowerCase();
    return roll === cleanQuery || name.includes(cleanQuery);
  });
  if (!matches.length) {
    lastStudentMatches = [];
    studentResult.hidden = false;
    studentResult.innerHTML = `<p class="helper-text">No student record found for "<strong>${escapeHtml(query)}</strong>".</p>`;
    return;
  }
  lastStudentMatches = [...matches];
  const paid = matches.reduce((sum, r) => sum + toNumber(r.paidAmount), 0);
  const pending = matches.reduce((sum, r) => sum + calcDue(r), 0);
  const totalFee = matches.reduce((sum, r) => sum + toNumber(r.amount) - toNumber(r.discount), 0);
  const latest = [...matches].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))[0];
  const listItems = matches
    .sort((a, b) => (a.feeMonth || "").localeCompare(b.feeMonth || ""))
    .map((r) => {
      const due = calcDue(r);
      const status = calcStatus(r);
      return `<li><strong>${escapeHtml(r.feeMonth || "-")}</strong> - Paid ${formatINR(r.paidAmount)}, Due ${formatINR(due)} (${status})</li>`;
    })
    .join("");
  studentResult.hidden = false;
  studentResult.innerHTML = `
    <div class="student-top">
      <div>
        <h3 class="student-name">${escapeHtml(latest.name)} <span class="badge ${statusClass(calcStatus(latest))}">${calcStatus(latest)}</span></h3>
        <p class="helper-text">Class ${escapeHtml(latest.studentClass || "-")} | Roll ${escapeHtml(latest.rollNo || "-")}</p>
      </div>
      <button type="button" class="btn btn-primary student-download-btn" id="student-download-pdf">Download PDF</button>
    </div>
    <div class="student-summary">
      <article class="student-box">
        <p>Total fee</p>
        <h4>${formatINR(totalFee)}</h4>
      </article>
      <article class="student-box">
        <p>Total paid</p>
        <h4>${formatINR(paid)}</h4>
      </article>
      <article class="student-box">
        <p>Total pending</p>
        <h4>${formatINR(pending)}</h4>
      </article>
      <article class="student-box">
        <p>Months tracked</p>
        <h4>${matches.length}</h4>
      </article>
    </div>
    <p class="helper-text">Payment history</p>
    <ul class="student-list">${listItems}</ul>
  `;
}

function downloadStudentStatementPdf(matches) {
  if (!window.jspdf?.jsPDF) {
    setMessage("PDF engine failed to load. Please refresh and try again.", "error");
    return;
  }
  if (!matches.length) {
    setMessage("No student records available to export.", "error");
    return;
  }
  const sorted = [...matches].sort((a, b) => (a.feeMonth || "").localeCompare(b.feeMonth || ""));
  const latest = sorted[sorted.length - 1];
  const totalFee = sorted.reduce((sum, r) => sum + toNumber(r.amount) - toNumber(r.discount), 0);
  const totalPaid = sorted.reduce((sum, r) => sum + toNumber(r.paidAmount), 0);
  const totalDue = sorted.reduce((sum, r) => sum + calcDue(r), 0);
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("Student Fee Statement", 14, 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(`Student: ${latest.name}`, 14, 28);
  doc.text(`Class: ${latest.studentClass || "-"}    Roll No: ${latest.rollNo || "-"}`, 14, 35);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 42);
  doc.setFont("helvetica", "bold");
  doc.text(`Total Fee: ${formatINR(totalFee)}`, 14, 52);
  doc.text(`Total Paid: ${formatINR(totalPaid)}`, 80, 52);
  doc.text(`Pending Due: ${formatINR(totalDue)}`, 145, 52, { align: "right" });
  let y = 64;
  doc.setFontSize(10);
  sorted.forEach((r) => {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    const line = `${r.feeMonth || "-"} | Paid ${formatINR(r.paidAmount)} | Due ${formatINR(calcDue(r))} | ${calcStatus(r)}`;
    doc.setFont("helvetica", "normal");
    doc.text(line, 14, y);
    y += 7;
  });
  const safeName = (latest.name || "student").replace(/[^\w\-]+/g, "_");
  doc.save(`${safeName}_fee_statement.pdf`);
}

function applyRoleUI() {
  if (!currentSession) {
    authPanel.hidden = false;
    appShell.hidden = true;
    studentCheckSection.hidden = false;
    return;
  }
  authPanel.hidden = true;
  appShell.hidden = false;
  if (currentSession.role === "admin") {
    formPanel.hidden = false;
    studentCheckSection.hidden = true;
    searchInput.disabled = false;
    statusFilter.disabled = false;
    refreshBtn.hidden = false;
    studentQueryInput.disabled = false;
    studentQueryInput.value = "";
    sessionInfo.textContent = "Logged in as Admin";
    setMessage("Welcome admin. You can manage all records.", "ok");
    return;
  }
  formPanel.hidden = true;
  studentCheckSection.hidden = false;
  searchInput.disabled = true;
  statusFilter.disabled = true;
  refreshBtn.hidden = true;
  const s = currentSession.student;
  studentQueryInput.value = s.rollNo || s.name;
  studentQueryInput.disabled = true;
  sessionInfo.textContent = `Logged in as Student: ${s.name} (${s.rollNo || "No Roll"})`;
  setMessage("Student view active. You can only view your own fee details.", "ok");
}

function renderRows(records) {
  tbody.innerHTML = "";
  if (currentSession?.role === "student") {
    const s = currentSession.student || {};
    records = records.filter((r) => {
      const rollMatch = s.rollNo && String(r.rollNo || "").toLowerCase() === String(s.rollNo).toLowerCase();
      const nameMatch = s.name && String(r.name || "").toLowerCase() === String(s.name).toLowerCase();
      return rollMatch || nameMatch;
    });
  }
  if (!records.length) {
    const tr = document.createElement("tr");
    tr.className = "empty-row";
    tr.innerHTML = '<td colspan="9">No matching records found.</td>';
    tbody.appendChild(tr);
    return;
  }
  for (const r of records) {
    const due = calcDue(r);
    const status = calcStatus(r);
    const tr = document.createElement("tr");
    tr.dataset.id = r.id;
    if (r.id === editingId) tr.classList.add("selected");
    tr.innerHTML = `
      <td>${escapeHtml(r.name)}<br><small>${escapeHtml(r.rollNo || "-")}</small></td>
      <td>${escapeHtml(r.studentClass || "-")}</td>
      <td>${escapeHtml(r.father)}</td>
      <td>${escapeHtml(r.feeMonth || "-")}</td>
      <td>${formatINR(r.amount)}</td>
      <td>${formatINR(r.paidAmount)}</td>
      <td>${formatINR(due)}</td>
      <td><span class="badge ${statusClass(status)}">${status}</span></td>
      <td class="cell-actions">
        <button type="button" class="btn btn-edit btn-small" data-action="edit" ${currentSession?.role === "student" ? "hidden" : ""}>Edit</button>
        <button type="button" class="btn btn-edit btn-small" data-action="collect" ${currentSession?.role === "student" ? "hidden" : ""}>Collect</button>
        <button type="button" class="btn btn-edit btn-small" data-action="pdf">PDF</button>
        <button type="button" class="btn btn-delete btn-small" data-action="delete" ${currentSession?.role === "student" ? "hidden" : ""}>Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

function getRecordById(id) {
  return recordsCache.find((r) => r.id === id);
}

function getPayload() {
  return {
    id: editingId || null,
    name: nameInput.value.trim(),
    father: fatherInput.value.trim(),
    studentClass: classInput.value.trim(),
    feeMonth: feeMonthInput.value,
    amount: toNumber(amountInput.value),
    discount: toNumber(discountInput.value),
    paidAmount: toNumber(paidAmountInput.value),
    dueDate: dueDateInput.value,
    paymentMode: paymentModeInput.value,
    rollNo: rollNoInput.value.trim(),
    notes: notesInput.value.trim(),
    createdAt: new Date().toISOString(),
  };
}

function validatePayload(payload) {
  if (!payload.name || !payload.father || !payload.studentClass || !payload.feeMonth || !payload.dueDate) {
    return "Please fill all required fields.";
  }
  if (payload.amount <= 0) return "Total fee must be greater than zero.";
  if (payload.discount < 0 || payload.paidAmount < 0) return "Discount and paid amount cannot be negative.";
  if (payload.discount > payload.amount) return "Discount cannot be more than total fee.";
  if (payload.paidAmount > payload.amount - payload.discount) {
    return "Paid amount cannot exceed net fee after discount.";
  }
  return "";
}

function downloadReceiptPdf(record) {
  if (!window.jspdf?.jsPDF) {
    setMessage("PDF engine failed to load. Please refresh and try again.", "error");
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const due = calcDue(record);
  const status = calcStatus(record);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Fee Payment Receipt", 14, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  const rows = [
    ["Receipt Date", new Date().toLocaleString()],
    ["Student Name", record.name],
    ["Father Name", record.father],
    ["Class", record.studentClass || "-"],
    ["Roll No", record.rollNo || "-"],
    ["Fee Month", record.feeMonth || "-"],
    ["Payment Mode", record.paymentMode || "-"],
    ["Total Fee", formatINR(record.amount)],
    ["Discount", formatINR(record.discount)],
    ["Paid Amount", formatINR(record.paidAmount)],
    ["Pending Due", formatINR(due)],
    ["Status", status],
    ["Due Date", record.dueDate || "-"],
    ["Notes", record.notes || "-"],
  ];
  let y = 35;
  rows.forEach(([k, v]) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${k}:`, 14, y);
    doc.setFont("helvetica", "normal");
    doc.text(String(v), 60, y);
    y += 8;
  });
  const safeName = (record.name || "student").replace(/[^\w\-]+/g, "_");
  doc.save(`${safeName}_fee_receipt.pdf`);
}

async function loadRecords() {
  try {
    recordsCache = await fetchRecords();
    const baseForTable = currentSession?.role === "student" ? recordsCache : getFilteredRecords(recordsCache);
    renderRows(baseForTable);
    if (currentSession?.role === "student") {
      const s = currentSession.student || {};
      const ownRecords = recordsCache.filter((r) => {
        const rollMatch = s.rollNo && String(r.rollNo || "").toLowerCase() === String(s.rollNo).toLowerCase();
        const nameMatch = s.name && String(r.name || "").toLowerCase() === String(s.name).toLowerCase();
        return rollMatch || nameMatch;
      });
      renderKpis(ownRecords);
      renderStudentResult(s.rollNo || s.name || "");
    } else {
      renderKpis(recordsCache);
    }
    if (!backendAvailable) {
      setMessage("Server not reachable. Running in local demo mode with saved browser data.", "ok");
    }
  } catch (e) {
    tbody.innerHTML = "";
    const tr = document.createElement("tr");
    tr.className = "empty-row";
    tr.innerHTML = `<td colspan="9">Could not load records: ${escapeHtml(e.message)}</td>`;
    tbody.appendChild(tr);
    setMessage(e.message, "error");
  }
}

tbody.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const tr = btn.closest("tr");
  const id = tr?.dataset.id;
  if (!id) return;
  const record = getRecordById(id);
  if (!record) return;
  if (currentSession?.role === "student" && btn.dataset.action !== "pdf") {
    setMessage("Students can only view and download receipt PDF.", "error");
    return;
  }
  if (btn.dataset.action === "edit") {
    setEditing(record);
    setMessage("Editing selected record.", "ok");
    document.querySelectorAll("tr.selected").forEach((r) => r.classList.remove("selected"));
    tr.classList.add("selected");
    nameInput.focus();
    return;
  }
  if (btn.dataset.action === "collect") {
    const due = calcDue(record);
    if (due <= 0) {
      setMessage("No due amount for this record.", "ok");
      return;
    }
    const collectInput = prompt(`Pending due is ${formatINR(due)}. Enter amount to collect now:`, String(due));
    if (collectInput == null) return;
    const collect = toNumber(collectInput);
    if (collect <= 0 || collect > due) {
      setMessage("Invalid collection amount.", "error");
      return;
    }
    record.paidAmount = toNumber(record.paidAmount) + collect;
    await upsertRecord(record);
    setMessage(`Collected ${formatINR(collect)} from ${record.name}.`, "ok");
    await loadRecords();
    return;
  }
  if (btn.dataset.action === "pdf") {
    downloadReceiptPdf(record);
    return;
  }
  if (btn.dataset.action === "delete") {
    if (!confirm("Delete this record?")) return;
    await deleteRecordById(id);
    if (editingId === id) setEditing(null);
    setMessage("Record deleted.", "ok");
    await loadRecords();
  }
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  setMessage("");
  const payload = getPayload();
  const error = validatePayload(payload);
  if (error) {
    setMessage(error, "error");
    return;
  }
  try {
    await upsertRecord(payload);
    setMessage(editingId ? "Record updated." : "Record added.", "ok");
    setEditing(null);
    document.querySelectorAll("tr.selected").forEach((r) => r.classList.remove("selected"));
    await loadRecords();
  } catch (err) {
    setMessage(err.message, "error");
  }
});

searchInput.addEventListener("input", () => {
  if (currentSession?.role === "student") return;
  renderRows(getFilteredRecords(recordsCache));
});

statusFilter.addEventListener("change", () => {
  if (currentSession?.role === "student") return;
  renderRows(getFilteredRecords(recordsCache));
});

refreshBtn.addEventListener("click", () => {
  setMessage("");
  loadRecords();
});

studentCheckForm.addEventListener("submit", (e) => {
  e.preventDefault();
  renderStudentResult(studentQueryInput.value);
});

studentResult.addEventListener("click", (e) => {
  const btn = e.target.closest("#student-download-pdf");
  if (!btn) return;
  downloadStudentStatementPdf(lastStudentMatches);
});

function switchAuthTab(role) {
  const isAdmin = role === "admin";
  tabAdmin.classList.toggle("active", isAdmin);
  tabStudent.classList.toggle("active", !isAdmin);
  adminLoginForm.hidden = !isAdmin;
  studentLoginForm.hidden = isAdmin;
  setAuthMessage("");
}

tabAdmin.addEventListener("click", () => switchAuthTab("admin"));
tabStudent.addEventListener("click", () => switchAuthTab("student"));

adminLoginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = adminUsernameInput.value.trim();
  const password = adminPasswordInput.value;
  if (username !== ADMIN_CREDENTIALS.username || password !== ADMIN_CREDENTIALS.password) {
    setAuthMessage("Invalid admin username or password.", "error");
    return;
  }
  currentSession = { role: "admin" };
  applyRoleUI();
  await loadRecords();
});

studentLoginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const rollNo = studentLoginRollInput.value.trim();
  const name = studentLoginNameInput.value.trim();
  if (!rollNo || !name) {
    setAuthMessage("Please enter roll no and student name.", "error");
    return;
  }
  const records = await fetchRecords();
  const found = records.find(
    (r) =>
      String(r.rollNo || "").toLowerCase() === rollNo.toLowerCase() &&
      String(r.name || "").toLowerCase() === name.toLowerCase()
  );
  if (!found) {
    setAuthMessage("Student not found. Check roll no and name.", "error");
    return;
  }
  currentSession = { role: "student", student: { rollNo: found.rollNo, name: found.name } };
  applyRoleUI();
  await loadRecords();
});

logoutBtn.addEventListener("click", () => {
  currentSession = null;
  setEditing(null);
  studentResult.hidden = true;
  applyRoleUI();
  switchAuthTab("admin");
});

studentLogoutBtn.addEventListener("click", () => {
  currentSession = null;
  setEditing(null);
  studentResult.hidden = true;
  applyRoleUI();
  switchAuthTab("admin");
});

setEditing(null);
applyRoleUI();
switchAuthTab("admin");
