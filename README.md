# PestPac (WorkWave) AR Training Simulator & REA Verification Engine

An interactive, zero-external-dependency web application and automated evaluation engine replicating WorkWave PestPac Accounts Receivable (AR) operations. Built from real internal training sessions (Nov 05, Nov 06, Nov 07).

---

## Quick Start

### 1. Start the Server
```bash
node server.js
```
The server runs on port 3000 by default (or set `PORT=...`).

### 2. Access the Applications

* **Trainee Simulator:** [http://localhost:3000](http://localhost:3000)
  * Interactive PestPac interface: batch entry, remittance viewer, invoice reconciliation, calendar status legend, and on-demand REA grading.
* **Trainer Supervision & REA Console:** [http://localhost:3000/trainer.html](http://localhost:3000/trainer.html)
  * Real-time trainee action stream, daily bank reconciliation audit, automated pitfall detection, and on-demand check evaluations.

---

## Directory Structure

```
PESTPAC/
├── package.json               # Node.js project manifest & start script
├── server.js                  # Native HTTP API server & stateful simulation engine
├── PESTPAC_AR_SOP.md          # Comprehensive standard operating procedures manual
├── README.md                  # Project documentation & overview
├── data/
│   ├── seed.js                # Initial database state (accounts, invoices, remittances, bank feed)
│   └── labs.js                # The 5 training lab definitions & REA check evaluators
├── public/
│   ├── index.html             # Trainee PestPac Simulator Web UI
│   ├── trainer.html           # Trainer Supervision & Analytics Dashboard
│   ├── app.js                 # Simulator frontend client logic
│   └── style.css              # PestPac authentic styling & UI themes
└── transcripts/               # Raw and parsed transcripts from the 3 Fathom video sessions
    ├── video1_nov05_transcript.txt
    ├── video2_nov06_transcript.txt
    └── video3_nov07_transcript.txt
```

---

## Pre-Configured Training Labs

1. **LAB-01: Lockbox Multi-Invoice & Overpayment Allocation**
   * Remittance check #5105 ($1,350.00) covering specific non-sequential invoices #1168 and #1180 with $16.28 open credit.
   * *Critical Trap Tested:* Trainee must not use Auto-Apply (which misapplies to oldest invoice #1164).
2. **LAB-02: ACH Electronic Transfers & AvidXchange Virtual Credit Cards**
   * Direct ACH transfer matching bank feed, and virtual credit card entry with stripped hyphens/spaces.
3. **LAB-03: The 7-Step Daily Closing Sequence**
   * Release batches ➔ Release tech batches ➔ Tools: Auto Apply Credits ➔ Billing: Release Credit Card Billing ➔ Review Declines.
4. **LAB-04: Credit Card Declines & Field Technician Alerts**
   * Administrative Hold, Office Red Alert modal, and technician `HH ALERT` in ALL CAPS: `NO SERVICE UNTIL PAYMENT IS RECEIVED`.
5. **LAB-05: Misapplied Payment Correction (Unapply & Reapply)**
   * Correcting misapplied funds without creating ledger imbalances.

---

## REA Verification Criteria

The simulation integrates with REA (Reverse Engineer Anything) principles:
* **Evidence Actions:** Every operator keystroke, click, and batch mutation is logged to an immutable session ledger.
* **Deterministic Checking:** Automated assertions evaluate trainee state (status flags, open credits, batch status, invoice balances) to ensure strict adherence to PestPac SOPs.

---

## Agent Skills Used

This repository includes the Antigravity agent skill used during its design and verification under [`.agents/skills/`](.agents/skills/):

- **[`reverse-engineer-anything`](.agents/skills/reverse-engineer-anything/SKILL.md):** Used to model, trace, and verify application workflows, state transitions, and deterministic evaluation criteria against real training artifacts.
