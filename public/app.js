// app.js - PestPac Trainee Simulator Client

let state = null;
let currentLabId = 'LAB-01';
let labs = [];
let activeBatch = null;
let currentAccount = null;

// Initialize on page load
window.addEventListener('DOMContentLoaded', async () => {
  await fetchLabs();
  await loadSimulationState();
  setupEventListeners();
  updateLabUI();
});

async function fetchLabs() {
  try {
    const res = await fetch('/api/labs');
    labs = await res.json();
  } catch (e) {
    console.error('Failed to fetch labs', e);
  }
}

async function loadSimulationState() {
  try {
    const res = await fetch('/api/state');
    state = await res.json();
    renderDashboard();
    renderBatches();
    if (currentAccount) {
      viewAccount(currentAccount.accountNumber);
    }
  } catch (e) {
    console.error('Failed to load state', e);
  }
}

function setupEventListeners() {
  document.getElementById('labSelect').addEventListener('change', (e) => {
    currentLabId = e.target.value;
    updateLabUI();
  });
}

function updateLabUI() {
  const lab = labs.find(l => l.id === currentLabId);
  if (!lab) return;

  document.getElementById('currentLabBadge').innerText = lab.id;
  document.getElementById('currentLabTitle').innerText = lab.title;
  document.getElementById('currentLabSource').innerText = `(${lab.sourceSession})`;
  document.getElementById('labSelect').value = lab.id;
}

// VIEW SWITCHER
function switchView(viewName) {
  const views = ['dashboard', 'account', 'batch-entry', 'batches', 'tools', 'billing-autopay', 'declines-report'];
  views.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) el.style.display = (v === viewName) ? 'block' : 'none';
  });

  // Highlight active nav item
  const navItems = document.querySelectorAll('.pp-nav-item');
  navItems.forEach(item => item.classList.remove('active'));

  if (viewName === 'dashboard') {
    renderDashboard();
  } else if (viewName === 'batches') {
    renderBatches();
  } else if (viewName === 'tools') {
    document.getElementById('autoApplyResult').innerHTML = '';
  } else if (viewName === 'billing-autopay') {
    document.getElementById('autoBillingDate').innerText = state ? state.system.todayDate : '';
    document.getElementById('autoBillingResult').innerHTML = '';
  }
}

// RENDER DASHBOARD
function renderDashboard() {
  if (!state) return;

  // Header dates
  document.getElementById('systemDates').innerText = `Yesterday: ${state.system.yesterdayDate} | Today: ${state.system.todayDate}`;
  document.getElementById('batchCountBadge').innerText = state.batches.length;

  // Bank feeds
  const bnkContainer = document.getElementById('bankFeedContainer');
  bnkContainer.innerHTML = state.bankFeed.map(b => `
    <div style="background:#fff; border:1px solid #cbd5e1; border-radius:3px; padding:6px 10px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
      <div>
        <strong style="color:var(--pp-blue-dark);">${b.description}</strong><br>
        <span style="font-size:11px; color:#64748b;">Ref: ${b.reference} | Date: ${b.date}</span>
      </div>
      <div style="font-weight:700; color:#15803d; font-size:14px;">$${b.totalAmount.toFixed(2)}</div>
    </div>
  `).join('');

  // Remittances
  const remitContainer = document.getElementById('remittanceListContainer');
  remitContainer.innerHTML = state.pendingRemittances.map(r => `
    <div style="background:#fff; border:1px solid #f59e0b; border-radius:3px; padding:6px 10px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
      <div>
        <strong>${r.customerName}</strong> (${r.method})<br>
        <span style="font-size:11px; color:#64748b;">Target Inv: ${r.targetInvoiceNumbers.join(', ')}</span>
      </div>
      <div style="text-align:right;">
        <span style="font-weight:700; color:#b45309;">$${r.checkAmount.toFixed(2)}</span><br>
        <button class="btn-secondary" style="font-size:10px; padding:2px 6px;" onclick="viewSpecificRemittance('${r.id}')">View Slip</button>
      </div>
    </div>
  `).join('');

  // Accounts table
  const tbody = document.getElementById('accountsTableBody');
  tbody.innerHTML = Object.values(state.accounts).map(acc => `
    <tr>
      <td><strong>${acc.accountNumber}</strong></td>
      <td><a href="javascript:void(0)" onclick="viewAccount('${acc.accountNumber}')" style="color:var(--pp-blue); font-weight:600;">${acc.name}</a></td>
      <td>${acc.type}</td>
      <td>${acc.billingAddress}, ${acc.city}</td>
      <td style="font-weight:700; color:${acc.balance > 0 ? '#b91c1c' : '#15803d'};">$${acc.balance.toFixed(2)}</td>
      <td style="color:${acc.openCredits > 0 ? '#15803d' : '#64748b'}; font-weight:600;">$${acc.openCredits.toFixed(2)}</td>
      <td>
        ${acc.onHold ? '<span class="status-badge status-open">HOLD</span>' : '<span class="status-badge status-paid">ACTIVE</span>'}
        ${acc.alerts.some(a => a.type === 'HH_ALERT') ? '<span class="status-badge" style="background:#fef08a; color:#854d0e;">HH ALERT</span>' : ''}
      </td>
      <td>
        <button class="btn-primary" style="font-size:11px; padding:3px 8px;" onclick="viewAccount('${acc.accountNumber}')">Open</button>
      </td>
    </tr>
  `).join('');
}

// VIEW ACCOUNT DETAILS
function viewAccount(accountNumber) {
  if (!state || !state.accounts[accountNumber]) return;
  currentAccount = state.accounts[accountNumber];

  document.getElementById('accountHeaderTitle').innerText = `Account #${currentAccount.accountNumber}: ${currentAccount.name}`;
  document.getElementById('accName').innerText = currentAccount.name;
  document.getElementById('accAddress').innerText = `${currentAccount.billingAddress}, ${currentAccount.city}, ${currentAccount.state} ${currentAccount.zip}`;
  document.getElementById('accContact').innerText = `Phone: ${currentAccount.phone} | Email: ${currentAccount.email} | Type: ${currentAccount.type}`;
  document.getElementById('accBalance').innerText = `$${currentAccount.balance.toFixed(2)}`;
  document.getElementById('accCredits').innerText = `Open Credits: $${currentAccount.openCredits.toFixed(2)}`;
  document.getElementById('btnAdminHoldToggle').innerText = currentAccount.onHold ? 'Remove Admin Hold' : 'Place on Admin Hold';

  // Check for red office alerts
  const alertContainer = document.getElementById('accountAlertContainer');
  const officeAlerts = currentAccount.alerts.filter(a => a.type === 'OFFICE_ALERT');
  if (officeAlerts.length > 0) {
    alertContainer.innerHTML = officeAlerts.map(a => `
      <div class="alert-popup-box">
        <h4>🚨 PESTPAC OFFICE ALERT POPUP</h4>
        <p>${a.text}</p>
        <small style="opacity:0.8;">Logged on ${new Date(a.date).toLocaleDateString()}</small>
      </div>
    `).join('');
  } else {
    alertContainer.innerHTML = '';
  }

  // Render Account Invoices
  const invTbody = document.getElementById('accountInvoicesTableBody');
  const accInvoices = Object.values(state.invoices).filter(inv => inv.accountNumber === accountNumber);
  invTbody.innerHTML = accInvoices.map(inv => `
    <tr>
      <td><strong>#${inv.invoiceNumber}</strong></td>
      <td>${inv.date}</td>
      <td>${inv.description}</td>
      <td>$${inv.amount.toFixed(2)}</td>
      <td>$${inv.amountPaid.toFixed(2)}</td>
      <td>
        <span class="status-badge ${inv.status === 'PAID' ? 'status-paid' : 'status-open'}">${inv.status}</span>
      </td>
      <td>
        ${inv.status === 'PAID' && inv.amountPaid > 0 ? `<button class="btn-secondary" style="font-size:10px; padding:2px 6px;" onclick="openUnapplyModal('${inv.invoiceNumber}')">Unapply</button>` : ''}
      </td>
    </tr>
  `).join('');

  // Render Notes
  const notesContainer = document.getElementById('accountNotesList');
  notesContainer.innerHTML = currentAccount.notes.map(n => `
    <div style="border-left: 4px solid var(--pp-yellow-cal); padding:4px 8px; margin-bottom:6px; background:#fffbeb; font-size:11px;">
      <strong>[${n.code || 'NOTE'}] ${n.date}:</strong> ${n.text}
    </div>
  `).concat(currentAccount.alerts.map(a => `
    <div style="border-left: 4px solid ${a.type === 'HH_ALERT' ? '#eab308' : '#ef4444'}; padding:4px 8px; margin-bottom:6px; background:#fef2f2; font-size:11px;">
      <strong>[${a.type}]:</strong> ${a.text}
    </div>
  `)).join('') || '<div style="color:#94a3b8; font-size:11px;">No communication notes on file</div>';

  // Render Tasks
  const tasksContainer = document.getElementById('accountTasksList');
  tasksContainer.innerHTML = currentAccount.tasks.map(t => `
    <div style="border:1px solid #e2e8f0; padding:6px; border-radius:3px; margin-bottom:6px; font-size:11px;">
      <div style="display:flex; justify-content:space-between;">
        <strong>${t.description}</strong>
        <span class="status-badge status-open">${t.priority}</span>
      </div>
      <div style="color:#64748b; font-size:10px; margin-top:2px;">Type: ${t.type} | Assigned: ${t.assignee}</div>
    </div>
  `).join('') || '<div style="color:#94a3b8; font-size:11px;">No pending tasks</div>';

  switchView('account');
}

// TOGGLE ADMIN HOLD
async function toggleAdminHold() {
  if (!currentAccount) return;
  const newHold = !currentAccount.onHold;
  await fetch('/api/account/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountNumber: currentAccount.accountNumber, onHold: newHold })
  });
  await loadSimulationState();
  viewAccount(currentAccount.accountNumber);
}

// ADD NOTE / ALERT / TASK
async function addAccountRecord() {
  if (!currentAccount) return;
  const type = document.getElementById('quickRecordType').value;
  const text = document.getElementById('quickRecordText').value.trim();
  if (!text) return alert('Please enter note or instructions text');

  const payload = { accountNumber: currentAccount.accountNumber };
  if (type === 'OFFICE_ALERT' || type === 'HH_ALERT') {
    payload.newAlert = { type, text };
  } else if (type === 'COLLECTION_TASK') {
    payload.newTask = { type: 'COLLECTION', priority: 'HIGH', description: text, assignee: 'Self' };
  } else {
    // Normal note
    currentAccount.notes.push({ id: `N-${Date.now()}`, date: state.system.todayDate, code: 'COMM', text });
  }

  await fetch('/api/account/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  document.getElementById('quickRecordText').value = '';
  await loadSimulationState();
  viewAccount(currentAccount.accountNumber);
}

// BATCH ENTRY & PAYMENTS
async function createNewBatchFromHeader() {
  const date = document.getElementById('batchDateInput').value || state.system.yesterdayDate;
  const method = document.getElementById('batchMethodInput').value;

  const res = await fetch('/api/batch/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date, method })
  });
  const data = await res.json();
  if (data.success) {
    activeBatch = data.batch;
    updateActiveBatchUI();
    await loadSimulationState();
  }
}

function updateActiveBatchUI() {
  if (!activeBatch) {
    document.getElementById('activeBatchId').innerText = 'None';
    document.getElementById('activeBatchStatus').innerText = 'NONE';
    return;
  }
  document.getElementById('activeBatchId').innerText = activeBatch.id;
  document.getElementById('activeBatchStatus').innerText = activeBatch.status;
  document.getElementById('activeBatchStatus').className = `status-badge ${activeBatch.status === 'RELEASED' ? 'status-paid' : 'status-open'}`;

  // Render batch payments
  const tbody = document.getElementById('currentBatchPaymentsBody');
  if (activeBatch.payments.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#94a3b8;">No payments entered yet</td></tr>';
  } else {
    tbody.innerHTML = activeBatch.payments.map(p => `
      <tr>
        <td><strong>${p.id}</strong></td>
        <td>${p.accountNumber}</td>
        <td>${p.reference}</td>
        <td style="font-weight:700;">$${p.amount.toFixed(2)}</td>
        <td>${p.appliedInvoices.map(i => `#${i.invoiceNumber} ($${i.amount.toFixed(2)})`).join(', ')}</td>
        <td style="color:#15803d; font-weight:600;">$${p.creditAllocated.toFixed(2)}</td>
      </tr>
    `).join('');
  }
}

// LOAD ACCOUNT INVOICES FOR ALLOCATION
function loadAccountInvoicesForPayment() {
  const accNum = document.getElementById('payAccountNumber').value.trim();
  const tbody = document.getElementById('allocationInvoicesTableBody');
  if (!state || !state.accounts[accNum]) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#dc2626;">Account not found</td></tr>';
    return;
  }

  const openInvoices = Object.values(state.invoices).filter(i => i.accountNumber === accNum && i.status === 'OPEN');
  if (openInvoices.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#15803d;">No open invoices for this account</td></tr>';
    return;
  }

  tbody.innerHTML = openInvoices.map(inv => `
    <tr>
      <td><input type="checkbox" class="inv-checkbox" data-invoice="${inv.invoiceNumber}" data-due="${(inv.amount - inv.amountPaid).toFixed(2)}" onchange="calculateCreditAllocation()"></td>
      <td><strong>#${inv.invoiceNumber}</strong></td>
      <td>${inv.date}</td>
      <td>${inv.description}</td>
      <td>$${(inv.amount - inv.amountPaid).toFixed(2)}</td>
      <td><input type="number" step="0.01" class="inv-pay-input" data-invoice="${inv.invoiceNumber}" value="${(inv.amount - inv.amountPaid).toFixed(2)}" style="width:90px; padding:2px 4px; font-size:11px;" oninput="calculateCreditAllocation()"></td>
    </tr>
  `).join('');

  calculateCreditAllocation();
}

// TRIGGER AUTO APPLY (Sequential Top-Down - The Trap in Lab 1!)
function triggerAutoApplySimulation() {
  const totalAmount = parseFloat(document.getElementById('payAmount').value) || 0;
  if (totalAmount <= 0) return alert('Enter total payment amount first');

  let remaining = totalAmount;
  const checkboxes = document.querySelectorAll('.inv-checkbox');

  checkboxes.forEach(cb => {
    const due = parseFloat(cb.dataset.due);
    const input = document.querySelector(`.inv-pay-input[data-invoice="${cb.dataset.invoice}"]`);

    if (remaining >= due) {
      cb.checked = true;
      input.value = due.toFixed(2);
      remaining -= due;
    } else if (remaining > 0) {
      cb.checked = true;
      input.value = remaining.toFixed(2);
      remaining = 0;
    } else {
      cb.checked = false;
      input.value = '0.00';
    }
  });

  calculateCreditAllocation();
}

function clearInvoiceSelections() {
  document.querySelectorAll('.inv-checkbox').forEach(cb => cb.checked = false);
  calculateCreditAllocation();
}

function calculateCreditAllocation() {
  const totalPay = parseFloat(document.getElementById('payAmount').value) || 0;
  let selectedSum = 0;

  document.querySelectorAll('.inv-checkbox:checked').forEach(cb => {
    const input = document.querySelector(`.inv-pay-input[data-invoice="${cb.dataset.invoice}"]`);
    selectedSum += parseFloat(input.value) || 0;
  });

  document.getElementById('selectedInvoicesSum').innerText = `$${selectedSum.toFixed(2)}`;
  const excess = Math.max(0, totalPay - selectedSum);
  document.getElementById('excessCreditDisplay').innerText = `$${excess.toFixed(2)}`;
}

// SAVE PAYMENT TO BATCH
async function savePaymentToActiveBatch() {
  if (!activeBatch) return alert('Please create or select an active batch first!');
  const accountNumber = document.getElementById('payAccountNumber').value.trim();
  const reference = document.getElementById('payReference').value.trim();
  const amount = parseFloat(document.getElementById('payAmount').value) || 0;

  if (!accountNumber || amount <= 0) return alert('Please enter valid account and amount');

  const selectedInvoices = [];
  document.querySelectorAll('.inv-checkbox:checked').forEach(cb => {
    const input = document.querySelector(`.inv-pay-input[data-invoice="${cb.dataset.invoice}"]`);
    selectedInvoices.push({
      invoiceNumber: cb.dataset.invoice,
      amount: parseFloat(input.value) || 0
    });
  });

  const res = await fetch('/api/batch/add-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      batchId: activeBatch.id,
      accountNumber,
      reference,
      amount,
      selectedInvoices
    })
  });

  const data = await res.json();
  if (data.success) {
    activeBatch = data.batch;
    updateActiveBatchUI();
    // clear fields
    document.getElementById('payAmount').value = '';
    document.getElementById('payReference').value = '';
    document.getElementById('allocationInvoicesTableBody').innerHTML = '<tr><td colspan="6" style="text-align:center; color:#15803d;">Payment added! Enter next account or release batch.</td></tr>';
    await loadSimulationState();
  } else {
    alert(data.error || 'Failed to save payment');
  }
}

// RELEASE ACTIVE BATCH
async function releaseActiveBatch() {
  if (!activeBatch) return alert('No active batch');
  const res = await fetch('/api/batch/release', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ batchId: activeBatch.id })
  });
  const data = await res.json();
  if (data.success) {
    activeBatch = data.batch;
    updateActiveBatchUI();
    await loadSimulationState();
    alert(`Batch ${activeBatch.id} released successfully! Account balances and invoices updated.`);
  } else {
    alert(data.error || 'Failed to release batch');
  }
}

// RENDER ALL BATCHES
function renderBatches() {
  if (!state) return;
  const tbody = document.getElementById('allBatchesTableBody');
  if (state.batches.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#94a3b8;">No batches created yet</td></tr>';
    return;
  }

  tbody.innerHTML = state.batches.map(b => `
    <tr>
      <td><strong>${b.id}</strong></td>
      <td>${b.date}</td>
      <td>${b.method}</td>
      <td style="font-weight:700;">$${b.totalAmount.toFixed(2)}</td>
      <td>${b.payments.length}</td>
      <td><span class="status-badge ${b.status === 'RELEASED' ? 'status-paid' : 'status-open'}">${b.status}</span></td>
      <td>
        ${b.status === 'OPEN' ? `<button class="btn-primary" style="font-size:11px; padding:3px 8px; background:#15803d;" onclick="releaseSpecificBatch('${b.id}')">Release</button>` : '<span style="color:#64748b; font-size:11px;">Committed</span>'}
      </td>
    </tr>
  `).join('');
}

async function releaseSpecificBatch(batchId) {
  const res = await fetch('/api/batch/release', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ batchId })
  });
  await loadSimulationState();
  renderBatches();
}

// AUTO APPLY CREDITS
async function executeAutoApplyCredits() {
  const res = await fetch('/api/tools/auto-apply-credits', { method: 'POST' });
  const data = await res.json();
  document.getElementById('autoApplyResult').innerHTML = `<span style="color:#15803d;">✓ Auto Apply Credits complete! Processed $${data.totalCreditsApplied.toFixed(2)} in open credits.</span>`;
  await loadSimulationState();
}

// AUTO BILLING RUN
async function executeAutoBillingRun() {
  const res = await fetch('/api/billing/auto-pay-run', { method: 'POST' });
  const data = await res.json();
  document.getElementById('autoBillingResult').innerHTML = `<span style="color:#15803d;">✓ Auto-Pay Run complete! Charged ${data.chargedAccounts.length} accounts for total of $${data.autoPayTotal.toFixed(2)}.</span>`;
  await loadSimulationState();
}

// QUICK SEARCH
function executeSearch() {
  const q = document.getElementById('quickSearchInput').value.trim().toLowerCase();
  if (!q) return switchView('dashboard');

  const accounts = Object.values(state.accounts);
  const found = accounts.find(a => 
    a.accountNumber.toLowerCase().includes(q) ||
    a.name.toLowerCase().includes(q) ||
    a.billingAddress.toLowerCase().includes(q)
  );

  if (found) {
    viewAccount(found.accountNumber);
  } else {
    // Check invoices
    const inv = Object.values(state.invoices).find(i => i.invoiceNumber.toLowerCase().includes(q));
    if (inv) {
      viewAccount(inv.accountNumber);
    } else {
      alert(`No accounts or invoices found matching "${q}"`);
    }
  }
}

// MODALS: LAB GUIDE & INSTRUCTIONS
function openInstructionsModal() {
  const lab = labs.find(l => l.id === currentLabId);
  if (!lab) return;

  document.getElementById('modalLabTitle').innerText = `${lab.id}: ${lab.title}`;
  document.getElementById('modalLabContent').innerHTML = `
    <div style="background:#e0f2fe; padding:12px; border-radius:4px; margin-bottom:12px; color:#0369a1;">
      <strong>Scenario Brief:</strong> ${lab.scenario}
    </div>
    <h4 style="color:var(--pp-blue-dark); margin-bottom:8px;">Standard Operating Procedure Steps:</h4>
    <ul style="margin-left:20px; line-height:1.6; font-size:12px;">
      ${lab.instructions.map(i => `<li>${i}</li>`).join('')}
    </ul>
    <h4 style="color:var(--pp-blue-dark); margin-top:14px; margin-bottom:6px;">REA Verification Criteria:</h4>
    <div style="font-size:11px; color:#475569;">
      ${lab.checkSummaries.map(c => `• ${c}<br>`).join('')}
    </div>
  `;
  document.getElementById('modalInstructions').style.display = 'flex';
}
function closeInstructionsModal() {
  document.getElementById('modalInstructions').style.display = 'none';
}

// MODAL: REMITTANCE SLIP VIEWER
function openRemittanceModal() {
  const remit = state.pendingRemittances.find(r => r.id === (currentLabId === 'LAB-02' ? 'REMIT-03' : 'REMIT-02')) || state.pendingRemittances[0];
  viewSpecificRemittance(remit.id);
}

function viewSpecificRemittance(remitId) {
  const remit = state.pendingRemittances.find(r => r.id === remitId);
  if (!remit) return;

  let visualHtml = '';
  if (remit.method === 'LOCKBOX_CHECKS') {
    visualHtml = `
      <div class="check-visual">
        <div style="display:flex; justify-content:space-between; border-bottom:1px solid #94a3b8; padding-bottom:6px;">
          <strong>${remit.customerName}</strong>
          <span>CHECK NO. <strong>${remit.checkNumber}</strong></span>
        </div>
        <div style="margin: 10px 0; display:flex; justify-content:space-between;">
          <span>PAY TO THE ORDER OF: <strong>Suburban Pest Control Inc.</strong></span>
          <span style="font-size:16px; font-weight:800; color:#15803d;">$${remit.checkAmount.toFixed(2)}</span>
        </div>
        <div style="border-top:1px dashed #cbd5e1; padding-top:6px; font-size:11px;">
          <strong>REMITTANCE ADVICE STUB:</strong><br>
          Invoices Covered: <strong>${remit.targetInvoiceNumbers.map(n => `#${n}`).join(' & ')}</strong><br>
          <em>Instructions from customer:</em> ${remit.instructions}
        </div>
      </div>
    `;
  } else if (remit.virtualCard) {
    visualHtml = `
      <div class="check-visual" style="background:#eef2ff; border-color:#6366f1;">
        <strong style="color:#4338ca;">AvidXchange One-Time Virtual Card Remittance</strong><br>
        Cardholder: ${remit.customerName} | Invoices: #${remit.targetInvoiceNumbers.join(', ')}<br>
        <div style="font-size:14px; font-weight:700; margin:8px 0; color:#1e1b4b;">
          Card Number: ${remit.virtualCard.number}<br>
          Exp: ${remit.virtualCard.expiration} | CVV: ${remit.virtualCard.cvv} | Authorized: $${remit.virtualCard.amount.toFixed(2)}
        </div>
        <small style="color:#475569;">${remit.instructions}</small>
      </div>
    `;
  } else {
    visualHtml = `
      <div class="check-visual" style="background:#f0fdf4; border-color:#22c55e;">
        <strong style="color:#15803d;">ACH Electronic Bank Credit Notice</strong><br>
        Originator: ${remit.customerName} (${remit.accountNumber})<br>
        Amount Cleared in Bank: <strong>$${remit.checkAmount.toFixed(2)}</strong><br>
        Reference to use: <strong>${remit.reference}</strong><br>
        Invoices: #${remit.targetInvoiceNumbers.join(', ')}
      </div>
    `;
  }

  document.getElementById('modalRemittanceBody').innerHTML = `
    <div class="remittance-card">
      <div class="remittance-title">
        <span>Remittance ID: ${remit.id}</span>
        <span>Amount: $${remit.checkAmount.toFixed(2)}</span>
      </div>
      <p style="font-size:12px; color:#475569;">${remit.instructions}</p>
      ${visualHtml}
    </div>
  `;
  document.getElementById('modalRemittance').style.display = 'flex';
}
function closeRemittanceModal() {
  document.getElementById('modalRemittance').style.display = 'none';
}

// SUBMIT TO REA GRADER
async function submitToReaGrader() {
  document.getElementById('modalScorecardBody').innerHTML = '<div style="text-align:center; padding:20px;">Analyzing trainee actions against REA Evidence criteria...</div>';
  document.getElementById('modalScorecard').style.display = 'flex';

  try {
    const res = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ labId: currentLabId })
    });
    const evalData = await res.json();

    let pitfallsHtml = '';
    if (evalData.pitfalls && evalData.pitfalls.length > 0) {
      pitfallsHtml = `
        <div style="background:#fef2f2; border:1px solid #f87171; border-radius:4px; padding:10px; margin-bottom:12px; color:#991b1b;">
          <strong>⚠️ High-Risk Mistakes Identified by REA:</strong>
          <ul style="margin-left:20px; font-size:11px; margin-top:4px;">
            ${evalData.pitfalls.map(p => `<li>${p}</li>`).join('')}
          </ul>
        </div>
      `;
    }

    document.getElementById('modalScorecardBody').innerHTML = `
      <div style="text-align:center; margin-bottom:14px;">
        <div style="font-size:28px; font-weight:800; color:${evalData.passed ? '#15803d' : '#b91c1c'};">
          ${evalData.score}% — ${evalData.passed ? 'PASSED ✓' : 'FAILED ✗'}
        </div>
        <div style="font-size:12px; color:#64748b;">Checks Passed: ${evalData.passedCount} / ${evalData.totalChecks}</div>
      </div>
      ${pitfallsHtml}
      <h4 style="color:var(--pp-blue-dark); margin-bottom:8px;">Detailed Check Breakdown:</h4>
      <table class="pp-table">
        <thead>
          <tr>
            <th>Status</th>
            <th>Check Description</th>
            <th>Evaluation Observation</th>
          </tr>
        </thead>
        <tbody>
          ${evalData.checkResults.map(c => `
            <tr>
              <td><span class="status-badge ${c.pass ? 'status-paid' : 'status-open'}">${c.pass ? 'PASS' : 'FAIL'}</span></td>
              <td><strong>${c.description}</strong></td>
              <td style="color:${c.pass ? '#15803d' : '#b91c1c'};">${c.message}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (e) {
    document.getElementById('modalScorecardBody').innerHTML = `<div style="color:red;">Error evaluating: ${e.message}</div>`;
  }
}
function closeScorecardModal() {
  document.getElementById('modalScorecard').style.display = 'none';
}

// RESET LAB
async function resetCurrentLab() {
  if (!confirm(`Reset simulation state for ${currentLabId}?`)) return;
  await fetch('/api/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ labId: currentLabId })
  });
  activeBatch = null;
  currentAccount = null;
  await loadSimulationState();
  switchView('dashboard');
  alert(`Simulation state reset for ${currentLabId}`);
}

// UNAPPLY MODAL (LAB-05)
let activeUnapplyInvoice = null;
function openUnapplyModal(invoiceNumber) {
  activeUnapplyInvoice = invoiceNumber;
  document.getElementById('modalUnapply').style.display = 'flex';
}
function closeUnapplyModal() {
  document.getElementById('modalUnapply').style.display = 'none';
}
async function executePaymentUnapply() {
  const targetInv = document.getElementById('reapplyTargetInvoice').value;
  const res = await fetch('/api/account/unapply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      unapplyInvoiceNumber: activeUnapplyInvoice,
      reapplyInvoiceNumber: targetInv,
      amount: 95.81
    })
  });
  const data = await res.json();
  if (data.success) {
    closeUnapplyModal();
    await loadSimulationState();
    if (currentAccount) viewAccount(currentAccount.accountNumber);
    alert(`Payment of $95.81 unapplied from #${activeUnapplyInvoice} and reapplied to #${targetInv}! Excess of $${data.excessCredit.toFixed(2)} added as open credit.`);
  }
}
