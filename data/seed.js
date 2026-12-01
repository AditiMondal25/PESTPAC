// seed.js - Master seed data for PestPac Simulator and REA Testing

function getInitialState() {
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const today = new Date().toISOString().split('T')[0];

  return {
    system: {
      clientCompany: "Suburban Pest Control",
      operatorName: "Trainee Operator",
      yesterdayDate: yesterday,
      todayDate: today,
      autoCreditApplied: false,
      autoBillingProcessed: false
    },
    // Daily bank deposit records for reconciliation
    bankFeed: [
      {
        id: "BNK-001",
        date: yesterday,
        type: "LOCKBOX_DEPOSIT",
        description: "USPS Lockbox Cleared Check Batch #8812",
        totalAmount: 3175.70,
        reconciled: false,
        reference: "BATCH-LB-8812"
      },
      {
        id: "BNK-002",
        date: yesterday,
        type: "ACH_CREDIT",
        description: "ACH Electronic Pmt - R&M RESIDENTIAL",
        totalAmount: 292.62,
        reconciled: false,
        reference: "ACH"
      },
      {
        id: "BNK-003",
        date: yesterday,
        type: "CC_SETTLEMENT",
        description: "Merchant Card Settlement - Avid / Viewpost",
        totalAmount: 115.00,
        reconciled: false,
        reference: "AVID-115"
      }
    ],
    // Remittance slips waiting to be entered by trainee
    pendingRemittances: [
      {
        id: "REMIT-01",
        method: "LOCKBOX_CHECKS",
        checkNumber: "263",
        checkDate: yesterday,
        checkAmount: 79.48,
        customerName: "Wesley Realty (28 East 81st)",
        accountNumber: "100200700",
        address: "28 East 81st Street, New York, NY",
        targetInvoiceNumbers: ["1229"],
        instructions: "Single invoice payment. Match check number to reference and amount."
      },
      {
        id: "REMIT-02",
        method: "LOCKBOX_CHECKS",
        checkNumber: "5105",
        checkDate: yesterday,
        checkAmount: 1350.00,
        customerName: "Wesley Realty (28 East 81st)",
        accountNumber: "100200700",
        address: "28 East 81st Street, New York, NY",
        targetInvoiceNumbers: ["1168", "1180"],
        instructions: "Customer is specifically paying invoice #1168 ($250.41) and #1180 ($1,083.31). Total due is $1,333.72. The check is $1,350.00. DO NOT use auto-apply; manually select these two invoices and leave remaining $16.28 as open credit."
      },
      {
        id: "REMIT-03",
        method: "ACH",
        reference: "ACH",
        checkDate: yesterday,
        checkAmount: 292.62,
        customerName: "R&M Residential",
        accountNumber: "100200701",
        address: "144 Elmwood Drive, Yonkers, NY",
        targetInvoiceNumbers: ["1229706"],
        instructions: "ACH transfer confirmed by email remittance and bank deposit. Reference must be typed as 'ACH'."
      },
      {
        id: "REMIT-04",
        method: "CREDIT_CARD",
        portal: "AvidXchange",
        customerName: "Metro Plaza LLC",
        accountNumber: "100200705",
        address: "800 Main Street, White Plains, NY",
        targetInvoiceNumbers: ["1230101"],
        instructions: "Virtual credit card from AvidXchange email link. Amount: $115.00. Strip spaces and hyphens from card number.",
        virtualCard: {
          number: "4111 2222 3333 4444",
          expiration: "12/28",
          cvv: "882",
          amount: 115.00
        }
      }
    ],
    // Accounts in PestPac
    accounts: {
      "100200700": {
        accountNumber: "100200700",
        name: "Wesley Realty",
        billingAddress: "28 East 81st Street, Suite 4A",
        city: "New York",
        state: "NY",
        zip: "10028",
        phone: "(212) 555-0192",
        email: "ap@wesleyrealty.com",
        type: "Commercial",
        balance: 1959.01,
        openCredits: 0.00,
        onHold: false,
        autoPay: false,
        notes: [
          { id: "N-1", date: yesterday, code: "BILLING", author: "KJ", text: "Commercial client with multiple locations. Always check invoice remittance before applying." }
        ],
        alerts: [],
        tasks: []
      },
      "100200701": {
        accountNumber: "100200701",
        name: "R&M Residential",
        billingAddress: "144 Elmwood Drive",
        city: "Yonkers",
        state: "NY",
        zip: "10701",
        phone: "(914) 555-7741",
        email: "billing@rmresidential.com",
        type: "Commercial",
        balance: 292.62,
        openCredits: 0.00,
        onHold: false,
        autoPay: false,
        notes: [],
        alerts: [],
        tasks: []
      },
      "100200702": {
        accountNumber: "100200702",
        name: "Dan Mayer",
        billingAddress: "12 Oak Street",
        city: "Mount Vernon",
        state: "NY",
        zip: "10550",
        phone: "(914) 555-4321",
        email: "dan.mayer@gmail.com",
        type: "Residential",
        balance: 70.77,
        openCredits: 0.00,
        onHold: false,
        autoPay: true,
        cardsOnFile: [
          { id: "CC-01", type: "Visa", last4: "4921", status: "DECLINED", note: "Primary card expired/insufficient funds" },
          { id: "CC-02", type: "Mastercard", last4: "8814", status: "VALID", note: "Backup card on file" }
        ],
        notes: [],
        alerts: [],
        tasks: []
      },
      "100200704": {
        accountNumber: "100200704",
        name: "Sarah Jenkins",
        billingAddress: "55 Meadow Lane",
        city: "Scarsdale",
        state: "NY",
        zip: "10583",
        phone: "(914) 555-9081",
        email: "sjenkins@optonline.net",
        type: "Residential",
        balance: 430.00,
        openCredits: 0.00,
        onHold: false,
        autoPay: false,
        notes: [],
        alerts: [],
        tasks: []
      },
      "100200705": {
        accountNumber: "100200705",
        name: "Metro Plaza LLC",
        billingAddress: "800 Main Street",
        city: "White Plains",
        state: "NY",
        zip: "10601",
        phone: "(914) 555-1122",
        email: "accounts@metroplazany.com",
        type: "Commercial",
        balance: 115.00,
        openCredits: 0.00,
        onHold: false,
        autoPay: false,
        notes: [],
        alerts: [],
        tasks: []
      }
    },
    // Invoices
    invoices: {
      "1164": { invoiceNumber: "1164", accountNumber: "100200700", date: "2025-10-15", amount: 450.00, amountPaid: 0.00, status: "OPEN", description: "Exterior Perimeter Rodent Abatement" },
      "1168": { invoiceNumber: "1168", accountNumber: "100200700", date: "2025-10-22", amount: 250.41, amountPaid: 0.00, status: "OPEN", description: "Basement Bait Station Servicing" },
      "1180": { invoiceNumber: "1180", accountNumber: "100200700", date: "2025-10-29", amount: 1083.31, amountPaid: 0.00, status: "OPEN", description: "Quarterly Comprehensive Pest Maintenance" },
      "1229": { invoiceNumber: "1229", accountNumber: "100200700", date: yesterday, amount: 79.48, amountPaid: 0.00, status: "OPEN", description: "Follow-up Bed Bug Inspection" },
      "1241": { invoiceNumber: "1241", accountNumber: "100200700", date: yesterday, amount: 95.81, amountPaid: 0.00, status: "OPEN", description: "Routine Service Visit" },
      "1229706": { invoiceNumber: "1229706", accountNumber: "100200701", date: yesterday, amount: 292.62, amountPaid: 0.00, status: "OPEN", description: "Monthly Multi-Family Complex Treatment" },
      "1230050": { invoiceNumber: "1230050", accountNumber: "100200702", date: yesterday, amount: 70.77, amountPaid: 0.00, status: "OPEN", description: "Residential Quarterly Pest Protection" },
      "1229875": { invoiceNumber: "1229875", accountNumber: "100200704", date: "2025-08-10", amount: 430.00, amountPaid: 0.00, status: "OPEN", description: "Specialized Termite Drilling Treatment (90+ Days Past Due)" },
      "1230101": { invoiceNumber: "1230101", accountNumber: "100200705", date: yesterday, amount: 115.00, amountPaid: 0.00, status: "OPEN", description: "Commercial Kitchen Drain Foam Application" }
    },
    // Payment Batches
    batches: [],
    // Audit Action Log (Tracks every trainee action for REA evidence verification)
    actionLog: []
  };
}

module.exports = { getInitialState };
