const STORAGE_KEY = "treasurerRecorderEzekiel";
let db = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { students: [], categories: {} };
let currentCategory = "";
let editingIndex = null;

// ---------- HELPERS ----------
function esc(str) {
  return String(str).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function peso(n) {
  return `₱${(n || 0).toFixed(2)}`;
}

// ---------- PAGE SWITCH ----------
function switchTab(id, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.getElementById(id).classList.remove('hidden');
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  if (id === 'inventory-section') {
    backToCategories();
  } else if (id === 'database-section') {
    renderStudents();
  } else if (id === 'summary-section') {
    renderSummary();
  }
}

// ================= STUDENTS (PERMANENT DATABASE) =================
function addStudent() {
  const input = document.getElementById("new-student-name");
  const name = input.value.trim();
  if (!name) return alert("Please enter a student name");
  if (db.students.some(s => s.toLowerCase() === name.toLowerCase())) {
    return alert("This student is already in the database");
  }
  db.students.push(name);
  input.value = "";
  saveData();
  renderStudents();
}

function deleteStudent(name) {
  if (confirm(`Remove "${name}" from the student database?\n(Existing payment records already recorded will stay untouched.)`)) {
    db.students = db.students.filter(s => s !== name);
    saveData();
    renderStudents();
  }
}

function renderStudents() {
  const list = document.getElementById("student-db-list");
  const searchTerm = (document.getElementById("search-students-db").value || "").toLowerCase();
  const names = [...db.students].sort((a, b) => a.localeCompare(b)).filter(n => n.toLowerCase().includes(searchTerm));

  document.getElementById("student-count").innerText =
    `${db.students.length} student${db.students.length !== 1 ? 's' : ''} in the database`;

  if (names.length === 0) {
    list.innerHTML = `<p class="note">${db.students.length === 0 ? 'No students added yet.' : 'No matching student.'}</p>`;
    return;
  }

  list.innerHTML = names.map(n => `
    <div class="card" style="cursor:default;">
      <span>${n}</span>
      <button class="del-btn" onclick="deleteStudent('${esc(n)}')">X</button>
    </div>
  `).join("");
}

// ================= CATEGORY (COLLECTION) PICKER — used in ADD tab =================
function addCategory() {
  const catInput = document.getElementById("new-category");
  const dueInput = document.getElementById("new-category-due");
  const cat = catInput.value.trim();
  const due = parseFloat(dueInput.value) || 0;

  if (!cat) return alert("Please enter a collection name (e.g. Field Trip Fee)");
  if (db.categories[cat]) return alert("This collection already exists");
  if (due <= 0) return alert("Please enter the default amount due per student");

  db.categories[cat] = { amountDue: due, records: [] };
  catInput.value = "";
  dueInput.value = "";
  saveData();
  alert("Collection Added!");
}

function filterCategories() {
  const input = document.getElementById("category-search").value.toLowerCase();
  const dropdown = document.getElementById("category-list-dropdown");
  const cats = Object.keys(db.categories).filter(c => c.toLowerCase().includes(input));
  dropdown.innerHTML = "";

  if (Object.keys(db.categories).length === 0) {
    dropdown.innerHTML = `<div style="color:#8899aa; cursor:default;">No collections yet — add one above first.</div>`;
  } else if (cats.length === 0) {
    dropdown.innerHTML = `<div style="color:#8899aa; cursor:default;">No collection found</div>`;
  } else {
    cats.forEach(c => {
      dropdown.innerHTML += `<div onclick="selectCategory('${esc(c)}')">${c} <span class="note">(Due: ${peso(db.categories[c].amountDue)})</span></div>`;
    });
  }
  dropdown.classList.add("show");
}

function selectCategory(cat) {
  document.getElementById("category-search").value = cat;
  document.getElementById("category-select").value = cat;
  document.getElementById("category-list-dropdown").classList.remove("show");
}

// ================= STUDENT PICKER — used in ADD tab =================
function filterStudentPicker() {
  const input = document.getElementById("student-search").value.toLowerCase();
  const dropdown = document.getElementById("student-list-dropdown");
  const matches = db.students.filter(s => s.toLowerCase().includes(input));
  dropdown.innerHTML = "";

  if (db.students.length === 0) {
    dropdown.innerHTML = `<div style="color:#8899aa; cursor:default;">No students yet — add them in the STUDENTS tab first.</div>`;
  } else if (matches.length === 0) {
    dropdown.innerHTML = `<div style="color:#8899aa; cursor:default;">No match found</div>`;
  } else {
    matches.forEach(s => {
      dropdown.innerHTML += `<div onclick="selectStudent('${esc(s)}')">${s}</div>`;
    });
  }
  dropdown.classList.add("show");
}

function selectStudent(name) {
  document.getElementById("student-search").value = name;
  document.getElementById("student-select").value = name;
  document.getElementById("student-list-dropdown").classList.remove("show");
}

window.onclick = function (event) {
  if (!event.target.matches('#category-search')) {
    document.getElementById("category-list-dropdown").classList.remove("show");
  }
  if (!event.target.matches('#student-search')) {
    document.getElementById("student-list-dropdown").classList.remove("show");
  }
};

// ================= RECORD A PAYMENT =================
function recordPayment() {
  const cat = document.getElementById("category-select").value;
  const student = document.getElementById("student-select").value;
  const overrideDue = document.getElementById("due-override").value;
  const amountPaying = parseFloat(document.getElementById("amount-paying").value) || 0;

  if (!cat || !db.categories[cat]) return alert("Please pick a valid collection from the list");
  if (!student || !db.students.includes(student)) return alert("Please pick a valid student from the database");
  if (amountPaying < 0) return alert("Payment amount cannot be negative");

  const catObj = db.categories[cat];
  let record = catObj.records.find(r => r.name === student);

  if (!record) {
    record = {
      name: student,
      due: overrideDue !== "" ? parseFloat(overrideDue) : catObj.amountDue,
      paid: 0,
      history: []
    };
    catObj.records.push(record);
  } else if (overrideDue !== "") {
    record.due = parseFloat(overrideDue);
  }

  if (amountPaying > 0) {
    record.paid += amountPaying;
    record.history.push({ amount: amountPaying, date: new Date().toLocaleDateString() });
  }

  document.getElementById("category-search").value = "";
  document.getElementById("category-select").value = "";
  document.getElementById("student-search").value = "";
  document.getElementById("student-select").value = "";
  document.getElementById("due-override").value = "";
  document.getElementById("amount-paying").value = "";

  saveData();
  alert(`Recorded for ${student}!`);
}

// ================= RECORDS TAB (BROWSE COLLECTIONS) =================
function renderCategories() {
  const list = document.getElementById("category-list");
  const alphaIndex = document.getElementById("alpha-index");
  list.innerHTML = "";
  alphaIndex.innerHTML = "";

  const categories = Object.keys(db.categories).sort((a, b) => a.localeCompare(b));
  if (categories.length === 0) {
    list.innerHTML = `<p class="note">No collections yet. Add one in the ADD tab.</p>`;
    return;
  }

  const grouped = {};
  categories.forEach(cat => {
    const letter = cat[0].toUpperCase();
    (grouped[letter] = grouped[letter] || []).push(cat);
  });

  Object.keys(grouped).sort().forEach(letter => {
    list.innerHTML += `<div class="alpha-group" id="group-${letter}"><div class="alpha-header">${letter}</div>`;
    grouped[letter].forEach(cat => {
      const c = db.categories[cat];
      const totalDue = c.records.reduce((s, r) => s + r.due, 0);
      const totalPaid = c.records.reduce((s, r) => s + r.paid, 0);
      list.innerHTML += `
        <div class="card" onclick="showItems('${esc(cat)}')">
          <span>${cat} (${c.records.length} students)<br>
          <span class="note">Collected ${peso(totalPaid)} / ${peso(totalDue)}</span></span>
          <button class="del-btn" onclick="event.stopPropagation(); deleteCat('${esc(cat)}')">X</button>
        </div>`;
    });
    list.innerHTML += `</div>`;
    alphaIndex.innerHTML += `<div onclick="scrollToLetter('${letter}')">${letter}</div>`;
  });
}

function scrollToLetter(letter) {
  const element = document.getElementById(`group-${letter}`);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.querySelectorAll('.alpha-index div').forEach(el => el.classList.remove('active'));
    event.target.classList.add('active');
  }
}

function deleteCat(cat) {
  if (confirm(`Delete collection "${cat}" and ALL its payment records? This cannot be undone.`)) {
    delete db.categories[cat];
    saveData();
    renderCategories();
  }
}

// ---------- ITEM (STUDENT RECORD) VIEW ----------
function showItems(cat) {
  currentCategory = cat;
  editingIndex = null;
  document.getElementById("category-view").classList.add("hidden");
  document.getElementById("item-view").classList.remove("hidden");
  document.getElementById("item-view-title").innerText = cat.toUpperCase();
  document.getElementById("item-search").value = "";
  renderItemList();
}

function backToCategories() {
  editingIndex = null;
  document.getElementById("item-view").classList.add("hidden");
  document.getElementById("category-view").classList.remove("hidden");
  renderCategories();
}

function addAllStudents() {
  const catObj = db.categories[currentCategory];
  const existingNames = catObj.records.map(r => r.name);
  const toAdd = db.students.filter(s => !existingNames.includes(s));

  if (toAdd.length === 0) return alert("All students are already in this collection.");
  if (!confirm(`Add ${toAdd.length} remaining student(s) to "${currentCategory}" with default due of ${peso(catObj.amountDue)}?`)) return;

  toAdd.forEach(name => {
    catObj.records.push({ name, due: catObj.amountDue, paid: 0, history: [] });
  });
  saveData();
  renderItemList();
}

function exportCategoryCSV() {
  const catObj = db.categories[currentCategory];
  if (!catObj || catObj.records.length === 0) return alert("No records to export yet.");

  let csv = "Name,Due,Paid,Balance,Status\n";
  [...catObj.records].sort((a, b) => a.name.localeCompare(b.name)).forEach(r => {
    const balance = r.due - r.paid;
    const status = balance < 0 ? "OVERPAID" : balance === 0 ? "PAID" : r.paid > 0 ? "PARTIAL" : "UNPAID";
    csv += `"${r.name}",${r.due.toFixed(2)},${r.paid.toFixed(2)},${balance.toFixed(2)},${status}\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${currentCategory.replace(/[^a-z0-9]/gi, "_")}-report.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function renderItemList() {
  const catObj = db.categories[currentCategory];
  const box = document.getElementById("item-list");
  const searchTerm = (document.getElementById("item-search").value || "").toLowerCase();

  const totalDue = catObj.records.reduce((s, r) => s + r.due, 0);
  const totalPaid = catObj.records.reduce((s, r) => s + r.paid, 0);
  const totalBalance = totalDue - totalPaid;

  document.getElementById("item-summary").innerHTML = `
    Collected <b>${peso(totalPaid)}</b> &nbsp;|&nbsp;
    Expected <b>${peso(totalDue)}</b> &nbsp;|&nbsp;
    Balance <b style="color:${totalBalance > 0 ? '#ff5566' : '#00ff99'}">${peso(totalBalance)}</b>
  `;

  if (catObj.records.length === 0) {
    box.innerHTML = `<p class="note">No students added to this collection yet. Use "Add All Students" above, or record a payment from the ADD tab.</p>`;
    return;
  }

  const sorted = [...catObj.records]
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter(r => r.name.toLowerCase().includes(searchTerm));

  if (sorted.length === 0) {
    box.innerHTML = `<p class="note">No matching student.</p>`;
    return;
  }

  box.innerHTML = sorted.map(rec => {
    const idx = catObj.records.indexOf(rec);
    const balance = rec.due - rec.paid;
    let statusLabel, statusColor;
    if (balance < 0) { statusLabel = "OVERPAID"; statusColor = "#66ccff"; }
    else if (balance === 0) { statusLabel = "PAID"; statusColor = "#00ff99"; }
    else if (rec.paid > 0) { statusLabel = "PARTIAL"; statusColor = "#ffaa00"; }
    else { statusLabel = "UNPAID"; statusColor = "#ff5566"; }

    if (editingIndex === idx) {
      const historyHtml = rec.history.length
        ? rec.history.map(h => `<div class="note">${peso(h.amount)} on ${h.date}</div>`).join("")
        : `<div class="note">No payments logged yet.</div>`;

      return `
        <div class="item-row editing" id="item-${idx}">
          <b>${rec.name}</b>
          <input type="number" id="edit-due-${idx}" value="${rec.due}" step="0.01" placeholder="Amount Due">
          <input type="number" id="edit-paid-${idx}" value="${rec.paid}" step="0.01" placeholder="Total Paid">
          <div class="row" style="margin-bottom:0;">
            <input type="number" id="quick-pay-${idx}" placeholder="Add new payment">
            <button class="btn-save" onclick="quickPay(${idx})">ADD PAYMENT</button>
          </div>
          <div class="history-box">
            <p class="note"><b>Payment History:</b></p>
            ${historyHtml}
          </div>
          <div class="item-actions">
            <button class="btn-save" onclick="saveItemEdit(${idx})">SAVE</button>
            <button class="btn-delete-item" onclick="deleteItem(${idx})">REMOVE FROM LIST</button>
            <button class="btn-cancel" onclick="cancelEdit()">CANCEL</button>
          </div>
        </div>`;
    }

    return `
      <div class="item-row" onclick="editItem(${idx})">
        <div><b>${rec.name}</b><br><span class="note">Paying: ${peso(rec.paid)}</span></div>
        <div style="text-align:right;">
          <span style="color:${statusColor}; font-weight:900;">${peso(balance)}</span><br>
          <span class="note" style="color:${statusColor};">${statusLabel}</span>
        </div>
      </div>`;
  }).join("");
}

function editItem(index) {
  editingIndex = index;
  renderItemList();
}

function cancelEdit() {
  editingIndex = null;
  renderItemList();
}

function quickPay(idx) {
  const val = parseFloat(document.getElementById(`quick-pay-${idx}`).value);
  if (!val || val <= 0) return alert("Enter a valid payment amount");
  const rec = db.categories[currentCategory].records[idx];
  rec.paid += val;
  rec.history.push({ amount: val, date: new Date().toLocaleDateString() });
  saveData();
  renderItemList();
}

function saveItemEdit(idx) {
  const due = parseFloat(document.getElementById(`edit-due-${idx}`).value) || 0;
  const paid = parseFloat(document.getElementById(`edit-paid-${idx}`).value) || 0;
  if (due < 0 || paid < 0) return alert("Values cannot be negative");
  const rec = db.categories[currentCategory].records[idx];
  rec.due = due;
  rec.paid = paid;
  editingIndex = null;
  saveData();
  renderItemList();
}

function deleteItem(idx) {
  const rec = db.categories[currentCategory].records[idx];
  if (confirm(`Remove ${rec.name} from "${currentCategory}"? (They stay in the student database.)`)) {
    db.categories[currentCategory].records.splice(idx, 1);
    editingIndex = null;
    saveData();
    renderItemList();
  }
}

// ================= SUMMARY TAB =================
function renderSummary() {
  const cats = Object.keys(db.categories).sort((a, b) => a.localeCompare(b));
  let totalDue = 0, totalPaid = 0;

  const rows = cats.map(cat => {
    const c = db.categories[cat];
    const due = c.records.reduce((s, r) => s + r.due, 0);
    const paid = c.records.reduce((s, r) => s + r.paid, 0);
    totalDue += due;
    totalPaid += paid;
    const pct = due > 0 ? Math.min(100, (paid / due) * 100) : 0;
    return `
      <div class="breakdown-card">
        <div class="breakdown-top"><b>${cat}</b><span>${peso(paid)} / ${peso(due)}</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;"></div></div>
      </div>`;
  }).join("");

  document.getElementById("summary-cards").innerHTML = `
    <div class="summary-card"><h4>Total Students</h4><p>${db.students.length}</p></div>
    <div class="summary-card"><h4>Collection Categories</h4><p>${cats.length}</p></div>
    <div class="summary-card"><h4>Total Collected</h4><p>${peso(totalPaid)}</p></div>
    <div class="summary-card"><h4>Total Unpaid Balances</h4><p>${peso(totalDue - totalPaid)}</p></div>
  `;
  document.getElementById("summary-breakdown").innerHTML = rows || `<p class="note">No collections yet.</p>`;
}

// ================= BACKUP / RESTORE =================
function exportBackup() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `treasurer-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const imported = JSON.parse(e.target.result);
      if (!Array.isArray(imported.students) || typeof imported.categories !== "object") {
        throw new Error("Invalid file");
      }
      if (confirm("This will REPLACE all current data with this backup. Continue?")) {
        db = imported;
        saveData();
        renderStudents();
        renderSummary();
        alert("Backup restored!");
      }
    } catch (err) {
      alert("Invalid backup file.");
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

function resetAllData() {
  if (confirm("This will permanently erase ALL students and collections. Continue?")) {
    if (confirm("Are you absolutely sure? This cannot be undone.")) {
      db = { students: [], categories: {} };
      saveData();
      renderStudents();
      renderSummary();
    }
  }
}

window.onload = () => {};