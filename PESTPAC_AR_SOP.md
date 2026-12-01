# Suburban Pest Control — PestPac (WorkWave) AR Standard Operating Procedure (SOP)

This document is the authoritative operational and training manual for Accounts Receivable (AR) operations within PestPac (WorkWave), synthesized directly from internal team shadowing sessions (Nov 05, Nov 06, Nov 07).

---

## 1. Interface Navigation & Taxonomy

### Global Search Capabilities
* **Basic Search:** Locate records by `Account #`, `Customer Name`, `Street Address`, `Invoice #`, `Phone #`, or `Check #`.
* **Advanced Search:** Used for disambiguation in multi-location commercial accounts. Combines `Postal/Zip Code` with partial corporate name queries.

### Calendar Color Code Matrix
* **Pink:** Service performed on-site by field technician.
* **Yellow:** Internal communication note (customer calls, voicemails, status updates).
* **Green:** Payment received and posted on that date.
* **Blue:** Invoice generated.

### Standard Menu Structure
* `Menu ➔ Billing ➔ Enter Payments` — Batch payment processing desk.
* `Menu ➔ Billing ➔ Batches / Post Batches` — Batch commit and release register.
* `Menu ➔ Billing ➔ Release Credit Card Billing` — Auto-Pay recurring card execution.
* `Menu ➔ Tools ➔ Data Update Tools` — Auto Apply Credits utility.
* `Menu ➔ Reports ➔ Report Gallery ➔ Daily Invoices` — Daily invoice audit and COD checking.
* `Menu ➔ Reports ➔ Report Gallery ➔ Credit Card / ACH Transaction Not Approved` — Declined card report.

---

## 2. Payment Stream Processing Protocols

Maintain separate batches for distinct payment methods. Daily batch totals in PestPac **must exactly match** the daily bank deposit slip ($15,000–$40,000/day).

### Stream A: Lockbox Checks
1. **Batch Header:**
   * **Date:** Set to **yesterday's date** (accommodating late-afternoon postal lockbox clearance).
   * **Method:** `Lockbox Checks`.
   * **Reference:** Enter the exact **Check Number** (e.g. `5105`).
2. **Allocation Rules:**
   * **Single Invoice:** Amount populates automatically; verify check amount matches.
   * **Multiple Specific Invoices:** **CRITICAL RULE:** Do **NOT** use `Auto Apply`. Auto-apply allocates top-down to the oldest invoice on file. If the customer remittance specifies specific invoices (e.g. #1168 and #1180), manually check off those exact invoices.
   * **Overpayments:** If the check amount exceeds the sum of selected invoices (e.g. check is $1,350.00 for $1,333.72 in invoices), apply the invoices; the remaining $16.28 automatically remains on the account as an **Open Credit**.

### Stream B: Automated Clearing House (ACH)
1. **Batch Header:**
   * **Date:** Set to **yesterday's date**.
   * **Method:** `ACH`.
   * **Reference:** Type `ACH` in capital letters (no check number).
2. **Verification:**
   * Match email remittance notices against positive cleared credits in the bank feed. Ignore pending or non-credit settlement records.

### Stream C: Virtual Credit Cards (Third-Party Portals)
Customers pay through enterprise portals: **AvidXchange, Bill.com, Paymode/Bottomline, Viewpost, Yardi**.
1. Open the remittance link from the notification email (some require login or OTP).
2. In PestPac: Enter Invoice # ➔ Select invoice ➔ Click `Use New Payment Method` ➔ `Next`.
3. Enter one-time virtual card details:
   * **Card Number:** Strip all spaces and hyphens.
   * **Prefix Rule:** On Viewpost, handle preset portal prefixes (e.g. 4.26 / 1.66).
   * Expiration date and CVV.
4. Process payment. Reference auto-saves with masked digits (e.g. `****1234`).

---

## 3. The 7-Step Daily Closing Order of Operations

The daily closing sequence must be followed in strict chronological order:

```
[1. Enter & Save Batches]
           │
           ▼
[2. Release Payment Batches] ──► (Payments do NOT clear balances until released!)
           │
           ▼
[3. Await Field Close Email] ──► (Email notification from team coordinator, e.g. "Karni")
           │
           ▼
[4. Release Technician Batches & Web Admin Batches]
           │
           ▼
[5. Run 'Auto Apply Credits'] ──► (Menu ➔ Tools ➔ Data Update Tools)
           │
           ▼
[6. Run 'Release Credit Card Billing'] ──► (Menu ➔ Billing ➔ Auto-Pay processing)
           │
           ▼
[7. Review Declines & Follow-Up] ──► (Reports ➔ CC/ACH Transaction Not Approved)
```

---

## 4. Payment Corrections, Adjustments & NSF Returns

### Misapplied Payment Correction
1. Navigate to the account with the misapplied payment.
2. In the ledger, click **Unapply** on the payment line item.
3. In the correction dialog, reallocate the credit to the intended invoice.
4. Release the correction batch to commit the corrected balance.

### Account Adjustments
`Menu ➔ Billing ➔ Adjustments ➔ Create Batch`:
* `OFFS`: Office Error / Correction
* `DISC`: Customer Discount
* `WO`: Bad Debt Write-Off
* `REF`: Customer Refund

### Returned Check / Failed ACH (NSF)
1. Locate automated reversal task created by system admin.
2. Unapply original payment.
3. Record reversal transaction with reference `RETURN CHECK [Check #]` or `REVERSED BY BANK (ACH)` to restore customer open balance.

---

## 5. Notes, Collections & Technician Safety Alerts

* **Communication Notes:** Note code `BILLING` or `COMM`. Document all phone calls, voicemails, and customer promises.
* **Office Alert (`ALERT`):** Red modal pop-up displayed immediately to office staff when opening the account.
* **Technician Handheld Alert (`HH ALERT`):** Transmitted directly to the field technician's mobile handheld terminal. Must be written in **ALL CAPS**:
  ```
  NO SERVICE UNTIL PAYMENT IS RECEIVED
  ```
* **Administrative Hold:** Applied to accounts past due (e.g., 90+ days) to freeze all recurring service routes.
