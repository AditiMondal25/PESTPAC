// server.js - PestPac Simulation & REA Grading Engine Server
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const { getInitialState } = require('./data/seed');
const { LABS } = require('./data/labs');

const PORT = process.env.PORT || 3000;
let simulationState = getInitialState();

// Helper to log trainee actions (REA Evidence Trail)
function logTraineeAction(actionType, details) {
  const entry = {
    timestamp: new Date().toISOString(),
    actionType,
    details
  };
  simulationState.actionLog.push(entry);
  return entry;
}

// Request parser
function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

// MIME types for static assets
const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // JSON helper
  const jsonResponse = (data, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(data));
  };

  try {
    // API ROUTES
    if (pathname === '/api/state' && method === 'GET') {
      return jsonResponse(simulationState);
    }

    if (pathname === '/api/reset' && method === 'POST') {
      const body = await parseJsonBody(req);
      simulationState = getInitialState();
      
      // If resetting specifically for LAB-05, pre-apply a mistaken payment on #1241
      if (body.labId === 'LAB-05') {
        const inv = simulationState.invoices['1241'];
        inv.status = 'PAID';
        inv.amountPaid = 95.81;
        simulationState.accounts['100200700'].balance -= 95.81;
        simulationState.batches.push({
          id: 'BATCH-PRE-05',
          date: simulationState.system.yesterdayDate,
          method: 'LOCKBOX_CHECKS',
          status: 'RELEASED',
          totalAmount: 95.81,
          payments: [
            {
              id: 'PMT-PRE-01',
              accountNumber: '100200700',
              reference: '5105',
              amount: 95.81,
              appliedInvoices: [{ invoiceNumber: '1241', amount: 95.81 }],
              creditAllocated: 0.00
            }
          ]
        });
      }

      logTraineeAction('SIMULATION_RESET', { labId: body.labId || 'MASTER' });
      return jsonResponse({ success: true, message: 'Simulation state reset successfully', state: simulationState });
    }

    if (pathname === '/api/labs' && method === 'GET') {
      const publicLabs = LABS.map(l => ({
        id: l.id,
        title: l.title,
        difficulty: l.difficulty,
        estimatedMinutes: l.estimatedMinutes,
        sourceSession: l.sourceSession,
        scenario: l.scenario,
        instructions: l.instructions,
        checkCount: l.checks.length,
        checkSummaries: l.checks.map(c => c.description)
      }));
      return jsonResponse(publicLabs);
    }

    // Create New Batch
    if (pathname === '/api/batch/create' && method === 'POST') {
      const body = await parseJsonBody(req);
      const newBatch = {
        id: `BATCH-${Date.now().toString().slice(-5)}`,
        date: body.date || simulationState.system.yesterdayDate,
        method: body.method || 'LOCKBOX_CHECKS',
        status: 'OPEN',
        totalAmount: 0.00,
        payments: []
      };
      simulationState.batches.push(newBatch);
      logTraineeAction('BATCH_CREATED', newBatch);
      return jsonResponse({ success: true, batch: newBatch });
    }

    // Add Payment to Batch
    if (pathname === '/api/batch/add-payment' && method === 'POST') {
      const body = await parseJsonBody(req);
      const batch = simulationState.batches.find(b => b.id === body.batchId);
      if (!batch) return jsonResponse({ error: 'Batch not found' }, 404);
      if (batch.status === 'RELEASED') return jsonResponse({ error: 'Cannot add payment to released batch' }, 400);

      const amount = parseFloat(body.amount) || 0;
      const account = simulationState.accounts[body.accountNumber];
      if (!account) return jsonResponse({ error: 'Account not found' }, 404);

      let invoiceSum = 0;
      const appliedInvoices = [];

      // Process invoice allocations
      if (Array.isArray(body.selectedInvoices)) {
        for (const sel of body.selectedInvoices) {
          const inv = simulationState.invoices[sel.invoiceNumber];
          if (inv) {
            const payAmt = parseFloat(sel.amount) || (inv.amount - inv.amountPaid);
            invoiceSum += payAmt;
            appliedInvoices.push({ invoiceNumber: sel.invoiceNumber, amount: payAmt });
          }
        }
      }

      const creditAllocated = Math.max(0, amount - invoiceSum);

      const payment = {
        id: `PMT-${Date.now().toString().slice(-5)}`,
        accountNumber: body.accountNumber,
        reference: body.reference || '',
        amount: amount,
        appliedInvoices,
        creditAllocated,
        paymentDetails: body.paymentDetails || {}
      };

      batch.payments.push(payment);
      batch.totalAmount = parseFloat((batch.totalAmount + amount).toFixed(2));

      logTraineeAction('PAYMENT_ENTERED', {
        batchId: batch.id,
        paymentId: payment.id,
        accountNumber: body.accountNumber,
        amount,
        reference: body.reference,
        appliedInvoices,
        creditAllocated
      });

      return jsonResponse({ success: true, payment, batch });
    }

    // Release Batch
    if (pathname === '/api/batch/release' && method === 'POST') {
      const body = await parseJsonBody(req);
      const batch = simulationState.batches.find(b => b.id === body.batchId);
      if (!batch) return jsonResponse({ error: 'Batch not found' }, 404);
      if (batch.status === 'RELEASED') return jsonResponse({ error: 'Batch already released' }, 400);

      // Commit payments: update invoice status and account balances
      for (const pmt of batch.payments) {
        const account = simulationState.accounts[pmt.accountNumber];
        if (account) {
          account.balance = parseFloat((account.balance - (pmt.amount - pmt.creditAllocated)).toFixed(2));
          if (pmt.creditAllocated > 0) {
            account.openCredits = parseFloat((account.openCredits + pmt.creditAllocated).toFixed(2));
          }
        }
        for (const appInv of pmt.appliedInvoices) {
          const inv = simulationState.invoices[appInv.invoiceNumber];
          if (inv) {
            inv.amountPaid = parseFloat((inv.amountPaid + appInv.amount).toFixed(2));
            if (inv.amountPaid >= inv.amount) {
              inv.status = 'PAID';
            }
          }
        }
      }

      batch.status = 'RELEASED';
      batch.releasedAt = new Date().toISOString();

      logTraineeAction('BATCH_RELEASED', { batchId: batch.id, totalAmount: batch.totalAmount, paymentsCount: batch.payments.length });
      return jsonResponse({ success: true, batch });
    }

    // Data Update Tools: Auto Apply Credits
    if (pathname === '/api/tools/auto-apply-credits' && method === 'POST') {
      let totalCreditsApplied = 0;
      for (const accId in simulationState.accounts) {
        const acc = simulationState.accounts[accId];
        if (acc.openCredits > 0) {
          // Find any open invoices for this account
          for (const invId in simulationState.invoices) {
            const inv = simulationState.invoices[invId];
            if (inv.accountNumber === accId && inv.status === 'OPEN' && acc.openCredits > 0) {
              const needed = inv.amount - inv.amountPaid;
              const applyAmt = Math.min(needed, acc.openCredits);
              inv.amountPaid += applyAmt;
              acc.openCredits -= applyAmt;
              totalCreditsApplied += applyAmt;
              if (inv.amountPaid >= inv.amount) inv.status = 'PAID';
            }
          }
        }
      }
      simulationState.system.autoCreditApplied = true;
      logTraineeAction('AUTO_APPLY_CREDITS_EXECUTED', { totalCreditsApplied });
      return jsonResponse({ success: true, totalCreditsApplied });
    }

    // Release Credit Card Billing (Auto-Pay)
    if (pathname === '/api/billing/auto-pay-run' && method === 'POST') {
      let autoPayTotal = 0;
      const chargedAccounts = [];

      for (const accId in simulationState.accounts) {
        const acc = simulationState.accounts[accId];
        if (acc.autoPay && acc.balance > 0) {
          // Check for valid card
          const validCard = (acc.cardsOnFile || []).find(c => c.status === 'VALID');
          if (validCard) {
            const chargeAmount = acc.balance;
            acc.balance = 0.00;
            autoPayTotal += chargeAmount;
            chargedAccounts.push({ accountNumber: accId, amount: chargeAmount, card: validCard.last4 });
            // Mark open invoices as paid
            for (const invId in simulationState.invoices) {
              const inv = simulationState.invoices[invId];
              if (inv.accountNumber === accId && inv.status === 'OPEN') {
                inv.status = 'PAID';
                inv.amountPaid = inv.amount;
              }
            }
          }
        }
      }

      simulationState.system.autoBillingProcessed = true;
      logTraineeAction('AUTO_BILLING_PROCESSED', { autoPayTotal, chargedAccounts });
      return jsonResponse({ success: true, autoPayTotal, chargedAccounts });
    }

    // Account Alerts & Tasks Management
    if (pathname === '/api/account/update' && method === 'POST') {
      const body = await parseJsonBody(req);
      const acc = simulationState.accounts[body.accountNumber];
      if (!acc) return jsonResponse({ error: 'Account not found' }, 404);

      if (body.onHold !== undefined) {
        acc.onHold = !!body.onHold;
      }
      if (body.newAlert) {
        acc.alerts.push({
          id: `ALT-${Date.now().toString().slice(-4)}`,
          type: body.newAlert.type || 'OFFICE_ALERT', // OFFICE_ALERT or HH_ALERT
          text: body.newAlert.text,
          date: new Date().toISOString()
        });
      }
      if (body.newTask) {
        acc.tasks.push({
          id: `TSK-${Date.now().toString().slice(-4)}`,
          type: body.newTask.type || 'BILLING', // BILLING or COLLECTION
          priority: body.newTask.priority || 'MEDIUM',
          assignee: body.newTask.assignee || 'Self',
          description: body.newTask.description,
          status: 'OPEN',
          createdAt: new Date().toISOString()
        });
      }

      logTraineeAction('ACCOUNT_UPDATED', { accountNumber: body.accountNumber, updates: body });
      return jsonResponse({ success: true, account: acc });
    }

    // Payment Unapply & Correction (LAB-05)
    if (pathname === '/api/account/unapply' && method === 'POST') {
      const body = await parseJsonBody(req);
      const invFrom = simulationState.invoices[body.unapplyInvoiceNumber];
      const invTo = simulationState.invoices[body.reapplyInvoiceNumber];

      if (!invFrom || !invTo) return jsonResponse({ error: 'Invoices not found' }, 404);

      const unapplyAmount = parseFloat(body.amount) || invFrom.amountPaid;
      invFrom.amountPaid = Math.max(0, invFrom.amountPaid - unapplyAmount);
      invFrom.status = invFrom.amountPaid >= invFrom.amount ? 'PAID' : 'OPEN';

      const reapplyTargetAmount = invTo.amount - invTo.amountPaid;
      const actualReapplied = Math.min(unapplyAmount, reapplyTargetAmount);
      const excessCredit = Math.max(0, unapplyAmount - actualReapplied);

      invTo.amountPaid += actualReapplied;
      if (invTo.amountPaid >= invTo.amount) invTo.status = 'PAID';

      const acc = simulationState.accounts[invTo.accountNumber];
      if (acc && excessCredit > 0) {
        acc.openCredits += excessCredit;
      }

      logTraineeAction('PAYMENT_UNAPPLIED_AND_REAPPLIED', {
        fromInvoice: body.unapplyInvoiceNumber,
        toInvoice: body.reapplyInvoiceNumber,
        amount: unapplyAmount,
        actualReapplied,
        excessCredit
      });

      return jsonResponse({ success: true, invFrom, invTo, excessCredit });
    }

    // REA EVALUATION ENGINE: Deterministic verification of Trainee work
    if (pathname === '/api/evaluate' && method === 'POST') {
      const body = await parseJsonBody(req);
      const lab = LABS.find(l => l.id === body.labId);
      if (!lab) return jsonResponse({ error: 'Lab not found' }, 404);

      const checkResults = [];
      let passedCount = 0;

      for (const chk of lab.checks) {
        const evalResult = chk.evaluator(simulationState);
        checkResults.push({
          id: chk.id,
          description: chk.description,
          pass: evalResult.pass,
          message: evalResult.message
        });
        if (evalResult.pass) passedCount++;
      }

      const score = Math.round((passedCount / lab.checks.length) * 100);
      const passed = score === 100;

      // Detect specific high-risk trainee pitfalls
      const pitfalls = [];
      if (body.labId === 'LAB-01') {
        const inv1164 = simulationState.invoices['1164'];
        if (inv1164 && inv1164.amountPaid > 0) {
          pitfalls.push('TRAP TRIGGERED: Auto-Apply button was pressed, misapplying funds to non-designated invoice #1164.');
        }
        const b = simulationState.batches.find(x => x.method === 'LOCKBOX_CHECKS');
        if (b && b.status === 'OPEN') {
          pitfalls.push('FORGOTTEN RELEASE: Batch was entered but not Released, leaving account balance uncleared.');
        }
      }
      if (body.labId === 'LAB-04') {
        const acc = simulationState.accounts['100200704'];
        const hh = acc && acc.alerts.find(a => a.type === 'HH_ALERT');
        if (!hh) {
          pitfalls.push('SAFETY RISK: Missing Handheld Alert (HH ALERT) for technician in the field.');
        } else if (!hh.text.includes('NO SERVICE UNTIL PAYMENT IS RECEIVED')) {
          pitfalls.push('NON-STANDARD ALERT: Handheld Alert must strictly read: "NO SERVICE UNTIL PAYMENT IS RECEIVED".');
        }
      }

      const evaluationReport = {
        timestamp: new Date().toISOString(),
        labId: lab.id,
        labTitle: lab.title,
        passed,
        score,
        passedCount,
        totalChecks: lab.checks.length,
        checkResults,
        pitfalls,
        evidenceActionCount: simulationState.actionLog.length
      };

      logTraineeAction('REA_EVALUATION_EXECUTED', { labId: lab.id, score, passed });

      return jsonResponse(evaluationReport);
    }

    // STATIC FILE SERVING
    let filePath = path.join(__dirname, 'public', pathname === '/' ? 'index.html' : pathname);
    const ext = path.extname(filePath).toLowerCase();

    fs.stat(filePath, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
        return;
      }

      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': contentType });
      fs.createReadStream(filePath).pipe(res);
    });

  } catch (err) {
    console.error('Server error:', err);
    jsonResponse({ error: 'Internal Server Error', details: err.message }, 500);
  }
});

server.listen(PORT, () => {
  console.log(`PestPac Simulation & REA Grading Engine running on http://localhost:${PORT}`);
});
