// labs.js - Formal Lab Definitions & REA Evaluation Criteria

const LABS = [
  {
    id: "LAB-01",
    title: "Lockbox Checks: Multi-Invoice & Overpayment Allocation",
    difficulty: "Intermediate",
    estimatedMinutes: 10,
    sourceSession: "Fathom Video 05-Nov & 06-Nov",
    scenario: "Remittance #REMIT-02 has arrived for customer Wesley Realty (Account #100200700). Check #5105 is written for $1,350.00. The remittance slip explicitly states it covers Invoice #1168 ($250.41) and Invoice #1180 ($1,083.31). The customer has older unpaid invoices (#1164 for $450.00) that they DID NOT pay for.",
    instructions: [
      "1. Navigate to Menu ➔ Billing ➔ Enter Payments ➔ Create New Batch.",
      "2. Set Batch Date to yesterday and Method to 'Lockbox Checks'.",
      "3. In Reference, enter Check # '5105'.",
      "4. Enter Account #100200700 or lookup Wesley Realty.",
      "5. CAUTION: DO NOT click 'Auto Apply'! Auto-apply will mistakenly pay the oldest invoice #1164. Instead, manually check off Invoice #1168 and #1180.",
      "6. Total check amount is $1,350.00. The invoices sum to $1,333.72. The remaining $16.28 must be recorded as an Open Credit.",
      "7. Save the payment entry and click 'Release Batch' so the payment is committed to the account."
    ],
    checks: [
      {
        id: "check_batch_created",
        description: "A Lockbox batch was created with yesterday's date and reference '5105'.",
        evaluator: (state) => {
          const b = state.batches.find(x => x.method === "LOCKBOX_CHECKS" && x.payments.some(p => p.reference === "5105"));
          return { pass: !!b, message: b ? "Batch found" : "No Lockbox batch with reference 5105 found" };
        }
      },
      {
        id: "check_target_invoices_paid",
        description: "Invoices #1168 ($250.41) and #1180 ($1,083.31) are marked PAID.",
        evaluator: (state) => {
          const inv1168 = state.invoices["1168"];
          const inv1180 = state.invoices["1180"];
          const pass = inv1168 && inv1168.status === "PAID" && inv1180 && inv1180.status === "PAID";
          return { pass, message: pass ? "Invoices #1168 & #1180 properly paid" : "Invoices #1168 or #1180 are not fully paid" };
        }
      },
      {
        id: "check_oldest_invoice_not_misapplied",
        description: "Oldest invoice #1164 was NOT paid (trainee avoided auto-apply trap).",
        evaluator: (state) => {
          const inv1164 = state.invoices["1164"];
          const pass = inv1164 && inv1164.amountPaid === 0 && inv1164.status === "OPEN";
          return { pass, message: pass ? "Invoice #1164 remains OPEN as requested" : "PITFALL DETECTED: Trainee clicked Auto-Apply and misallocated funds to oldest invoice #1164!" };
        }
      },
      {
        id: "check_open_credit_retained",
        description: "Overpayment of $16.28 was correctly placed as Open Credit on Wesley Realty.",
        evaluator: (state) => {
          const acc = state.accounts["100200700"];
          const pass = acc && Math.abs(acc.openCredits - 16.28) < 0.05;
          return { pass, message: pass ? `Account has $${acc.openCredits.toFixed(2)} in open credits` : `Expected $16.28 open credit, but found $${acc ? acc.openCredits : 0}` };
        }
      },
      {
        id: "check_batch_released",
        description: "The payment batch has been RELEASED.",
        evaluator: (state) => {
          const b = state.batches.find(x => x.method === "LOCKBOX_CHECKS" && x.payments.some(p => p.reference === "5105"));
          const pass = b && b.status === "RELEASED";
          return { pass, message: pass ? "Batch released successfully" : "Batch is still UNRELEASED. Balances will not update until released!" };
        }
      }
    ]
  },
  {
    id: "LAB-02",
    title: "ACH Electronic Transfer & AvidXchange Virtual Credit Card",
    difficulty: "Beginner",
    estimatedMinutes: 8,
    sourceSession: "Fathom Video 05-Nov & 07-Nov",
    scenario: "Process two non-check remittances: (1) ACH transfer from R&M Residential ($292.62) for Invoice #1229706. (2) AvidXchange virtual credit card for Metro Plaza LLC ($115.00) for Invoice #1230101.",
    instructions: [
      "1. Create a batch for ACH: Method 'ACH', Date = yesterday, Reference = 'ACH' (all caps). Apply $292.62 to Invoice #1229706.",
      "2. Create a separate batch for Credit Card: Enter Invoice #1230101, click 'Use New Payment Method', enter the virtual card numbers from Avid (strip hyphens and spaces).",
      "3. Release both batches."
    ],
    checks: [
      {
        id: "check_ach_batch",
        description: "ACH batch created with reference 'ACH' and released.",
        evaluator: (state) => {
          const b = state.batches.find(x => x.method === "ACH" && x.status === "RELEASED");
          const p = b && b.payments.find(x => x.reference === "ACH" && x.amount === 292.62);
          return { pass: !!p, message: p ? "ACH processed & released" : "Missing released ACH batch with Reference 'ACH'" };
        }
      },
      {
        id: "check_virtual_cc_batch",
        description: "Virtual credit card payment of $115.00 processed for Invoice #1230101 and released.",
        evaluator: (state) => {
          const inv = state.invoices["1230101"];
          const pass = inv && inv.status === "PAID";
          return { pass, message: pass ? "Virtual CC processed successfully" : "Invoice #1230101 has not been paid via CC" };
        }
      }
    ]
  },
  {
    id: "LAB-03",
    title: "Daily Closing Sequence: Batch Release, Apply Credits & AutoPay",
    difficulty: "Advanced",
    estimatedMinutes: 12,
    sourceSession: "Fathom Video 05-Nov & 06-Nov",
    scenario: "All daily batches have been entered. You must now perform the daily closing procedure in the exact required order: (1) Release all uncommitted batches, (2) Auto-apply credits, (3) Release Credit Card Billing (Auto-Pay) for today's run.",
    instructions: [
      "1. Check the Batches screen. If any batch is uncommitted, click 'Release Batch'.",
      "2. Navigate to Menu ➔ Tools ➔ Data Update Tools ➔ Auto Apply Credits. Leave branch blank and click Apply.",
      "3. Navigate to Menu ➔ Billing ➔ Release Credit Card Billing. Process today's scheduled auto-pay run.",
      "4. Release the resulting Auto-Pay batch so balances reset to $0.00."
    ],
    checks: [
      {
        id: "check_all_batches_released",
        description: "Zero unreleased batches remain in the system.",
        evaluator: (state) => {
          const unreleased = state.batches.filter(b => b.status === "OPEN");
          const pass = unreleased.length === 0 && state.batches.length > 0;
          return { pass, message: pass ? "All batches are committed and released" : `There are still ${unreleased.length} unreleased batches` };
        }
      },
      {
        id: "check_auto_apply_credits_run",
        description: "Menu ➔ Tools ➔ Data Update Tools ➔ Auto Apply Credits has been executed.",
        evaluator: (state) => {
          return { pass: !!state.system.autoCreditApplied, message: state.system.autoCreditApplied ? "Auto Apply Credits executed" : "Auto Apply Credits has not been run yet" };
        }
      },
      {
        id: "check_auto_billing_run",
        description: "Menu ➔ Billing ➔ Release Credit Card Billing (AutoPay) has been processed.",
        evaluator: (state) => {
          return { pass: !!state.system.autoBillingProcessed, message: state.system.autoBillingProcessed ? "Auto-Pay billing executed" : "Release Credit Card Billing has not been processed" };
        }
      }
    ]
  },
  {
    id: "LAB-04",
    title: "Declines Handling & Technician Handheld Alert (HH Alert)",
    difficulty: "Intermediate",
    estimatedMinutes: 10,
    sourceSession: "Fathom Video 05-Nov",
    scenario: "Customer Dan Mayer (#100200702) had their primary credit card on file declined during Auto-Pay. Customer Sarah Jenkins (#100200704) is 90 days past due ($430.00) and unresponsive. You must secure both accounts.",
    instructions: [
      "1. Navigate to Dan Mayer's account (#100200702). Check if there is a backup card on file. If backup card exists, run it for invoice #1230050 and add note: 'Ran CC on file for treatment invoice service was performed'.",
      "2. Navigate to Sarah Jenkins's account (#100200704).",
      "3. Set Account Status to Administrative Hold.",
      "4. Add an Office Alert (code 'ALERT') stating: 'Account in collections. Do not schedule without supervisor approval'.",
      "5. CRITICAL: Add a Handheld Alert (code 'HH ALERT') in ALL CAPS for the field technician: 'NO SERVICE UNTIL PAYMENT IS RECEIVED'.",
      "6. Create a Collection task assigned to yourself with Priority High."
    ],
    checks: [
      {
        id: "check_hh_alert_set",
        description: "Handheld Alert (HH ALERT) in ALL CAPS added to Sarah Jenkins's account.",
        evaluator: (state) => {
          const acc = state.accounts["100200704"];
          const alert = acc && acc.alerts.find(a => a.type === "HH_ALERT" && a.text.includes("NO SERVICE UNTIL PAYMENT IS RECEIVED"));
          return { pass: !!alert, message: alert ? "Field Handheld alert configured properly" : "Missing or improper Handheld alert with text 'NO SERVICE UNTIL PAYMENT IS RECEIVED'" };
        }
      },
      {
        id: "check_admin_hold",
        description: "Sarah Jenkins's account has been placed on Administrative Hold.",
        evaluator: (state) => {
          const acc = state.accounts["100200704"];
          const pass = acc && acc.onHold === true;
          return { pass, message: pass ? "Account is on hold" : "Account is not on Administrative Hold" };
        }
      },
      {
        id: "check_collection_task",
        description: "A Collection task has been added to Sarah Jenkins's account.",
        evaluator: (state) => {
          const acc = state.accounts["100200704"];
          const task = acc && acc.tasks.find(t => t.type === "COLLECTION");
          return { pass: !!task, message: task ? "Collection task logged" : "No Collection task created" };
        }
      }
    ]
  },
  {
    id: "LAB-05",
    title: "Payment Correction: Unapply Misallocated Payment & Reapply",
    difficulty: "Advanced",
    estimatedMinutes: 12,
    sourceSession: "Fathom Video 07-Nov (Unapply & Reapply SOP)",
    scenario: "A check for $95.81 was mistakenly applied to Invoice #1241 instead of the intended Invoice #1229 on Wesley Realty (#100200700). You must correct this in PestPac.",
    instructions: [
      "1. Open Account #100200700 (Wesley Realty).",
      "2. View the Ledger. Find the payment on Invoice #1241.",
      "3. Click 'Unapply' on the transaction.",
      "4. In the correction dialog, reapply the $95.81 credit to Invoice #1229 ($79.48) with $16.33 remaining as open credit.",
      "5. Release the correction batch to restore Invoice #1241 to OPEN and mark Invoice #1229 as PAID."
    ],
    checks: [
      {
        id: "check_inv1241_restored",
        description: "Invoice #1241 is restored to OPEN status.",
        evaluator: (state) => {
          const inv = state.invoices["1241"];
          const pass = inv && inv.status === "OPEN" && inv.amountPaid === 0;
          return { pass, message: pass ? "Invoice #1241 restored to OPEN" : "Invoice #1241 is still marked paid" };
        }
      },
      {
        id: "check_inv1229_paid",
        description: "Invoice #1229 is marked PAID.",
        evaluator: (state) => {
          const inv = state.invoices["1229"];
          const pass = inv && inv.status === "PAID";
          return { pass, message: pass ? "Invoice #1229 correctly marked PAID" : "Invoice #1229 is not paid" };
        }
      }
    ]
  }
];

module.exports = { LABS };
