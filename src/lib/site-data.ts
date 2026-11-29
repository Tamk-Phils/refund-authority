export const SITE = {
  name: "Summit Bank",
  short: "SUMMIT",
  tagline: "Modern personal, business, and digital banking built on a real-time double-entry ledger",
  phone: "+1 (302) 555-0100",
  supportPhone: "+1 (800) 555-0199",
  fraudHotline: "+1 (800) 555-0144",
  email: "support@summitbank.example",
  address: "1201 Orange Street, Suite 600, Wilmington, DE 19801",
  hours: "Branches: Mon–Fri 8:30 AM – 5:00 PM · Digital Banking & Card Desk: 24/7",
};

export const NAV = [
  { label: "HOME", to: "/" },
  { label: "ABOUT", to: "/about" },
  { label: "PRODUCTS", to: "/services" },
  { label: "CONTACTS", to: "/contact" },
] as const;

export const BANK_SERVICES = [
  {
    slug: "accounts",
    title: "Personal & Business Accounts",
    summary:
      "Checking, high-yield savings, joint accounts, business operating accounts, and multi-currency foreign accounts.",
    highlights: [
      "Instant unique account number generation",
      "Real-time available & current balance tracking",
      "Individual, business, organization & VIP tiers",
    ],
  },
  {
    slug: "transfers",
    title: "Domestic & International Transfers",
    summary:
      "Fast internal, ACH interbank, SWIFT international wires, mobile money, and scheduled recurring transfers.",
    highlights: [
      "Saved beneficiary directory & validation",
      "End-to-end transfer status tracking",
      "Configurable daily transfer limits",
    ],
  },
  {
    slug: "cards",
    title: "Debit, Credit & Virtual Cards",
    summary:
      "Physical debit and credit cards plus instant virtual cards for secure online spending with real-time controls.",
    highlights: [
      "Instant freeze, unblock & card replacement",
      "Custom daily spend and ATM limits",
      "Self-service PIN management",
    ],
  },
  {
    slug: "loans",
    title: "Personal & Business Lending",
    summary:
      "Transparent fixed-rate personal and working-capital loans with automated credit scoring and amortization schedules.",
    highlights: [
      "Instant eligibility & credit score assessment",
      "Direct disbursement to your Summit account",
      "Clear monthly installment schedule & restructuring",
    ],
  },
  {
    slug: "savings",
    title: "Savings Plans & Fixed Deposits",
    summary:
      "Automated savings goals, high-yield fixed deposits, and short-term money market investment accounts.",
    highlights: [
      "Competitive APY with monthly interest credits",
      "Maturity tracking and automated savings rules",
      "Transparent early withdrawal terms",
    ],
  },
  {
    slug: "fx-bills",
    title: "Foreign Exchange & Bill Pay",
    summary:
      "Convert across USD, EUR, GBP, JPY, CAD, and KES at transparent rates and pay utilities, taxes, tuition, and airtime.",
    highlights: [
      "9 supported biller & utility categories",
      "Scheduled recurring bill payments",
      "Live FX conversion with upfront fee disclosure",
    ],
  },
] as const;

export const CUSTOMER_SEGMENTS = [
  {
    title: "Personal & Family Banking",
    tag: "Individuals & Joint Holders",
    description:
      "Everyday checking with zero minimum balance, high-yield savings, joint household accounts, instant virtual cards, and automated bill payments.",
    perks: ["Instant online account opening", "Joint account co-ownership", "Automated low-balance & transaction alerts"],
  },
  {
    title: "Small Business & Startups",
    tag: "Business Accounts",
    description:
      "Dedicated operating accounts with higher daily transfer limits, vendor beneficiary directories, working-capital loans, and downloadable CSV statements.",
    perks: ["$250,000 daily transfer capacity", "Corporate credit cards & spend limits", "Real-time transaction reconciliation"],
  },
  {
    title: "Global & Multi-Currency Clients",
    tag: "Foreign Exchange",
    description:
      "Hold balances in USD, EUR, GBP, JPY, CAD, and KES. Convert currencies at transparent spreads and send international SWIFT wires directly from your dashboard.",
    perks: ["Foreign currency accounts", "Live FX desk rates", "Upfront conversion fee disclosure"],
  },
  {
    title: "Private & VIP Banking",
    tag: "Priority Relationship",
    description:
      "Tailored credit facilities, preferential fixed-deposit maturities, dedicated branch relationship managers, and elevated security controls.",
    perks: ["Priority credit underwriting", "Structured fixed deposits & money market", "Direct branch & executive support"],
  },
] as const;

export const ONBOARDING_STEPS = [
  {
    step: "01",
    title: "Register Online in Minutes",
    body: "Provide your name, contact details, customer classification (Individual, Business, or Organization), and choose your opening account type.",
  },
  {
    step: "02",
    title: "Receive Your Account Number",
    body: "Summit Core immediately generates a unique branch-prefixed account number and activates your digital banking workspace.",
  },
  {
    step: "03",
    title: "Complete KYC Verification",
    body: "Submit your passport, national ID, or corporate incorporation document inside Profile & KYC for fast compliance verification.",
  },
  {
    step: "04",
    title: "Fund, Transact & Grow",
    body: "Make deposits via branch cash, bank transfer, cheque, or mobile money—then issue cards, schedule transfers, pay bills, or open fixed deposits.",
  },
] as const;

export const BANKING_GUIDES = [
  {
    category: "Savings & Yield",
    readTime: "4 min read",
    title: "Fixed Deposits vs. Flexible Savings Plans: Choosing the Right Yield Strategy",
    summary:
      "Compare how locked term deposits maximize APY for planned milestones while automated savings plans keep emergency cash liquid with zero early-withdrawal penalties.",
    points: [
      "Keep 3–6 months of expenses in a flexible Savings Account or Auto-Save Plan.",
      "Lock surplus funds for 6–12 months in a Fixed Deposit to capture higher APY.",
      "Track maturity dates and monthly interest payouts directly from Bills & Savings.",
    ],
  },
  {
    category: "Global Payments",
    readTime: "5 min read",
    title: "Understanding Domestic ACH, Internal Transfers, and International SWIFT Wires",
    summary:
      "Learn how clearing rails differ in speed, fees, and cut-off times—and how saving verified beneficiaries reduces errors on recurring payments.",
    points: [
      "Internal Summit-to-Summit transfers settle instantly with $0 fee.",
      "Domestic interbank and international SWIFT transfers display exact fees before confirmation.",
      "Scheduled and recurring transfers automate rent, payroll, and vendor settlements.",
    ],
  },
  {
    category: "Account Security",
    readTime: "3 min read",
    title: "How Double-Entry Ledgers, 2FA, and Virtual Cards Protect Your Money",
    summary:
      "A behind-the-scenes look at how Summit Bank uses immutable accounting entries, one-time passcodes, and disposable card limits to stop unauthorized activity.",
    points: [
      "Enable Two-Factor Authentication (OTP) for every new browser or device login.",
      "Use Virtual Cards with custom daily limits for online subscriptions and e-commerce.",
      "Freeze or replace a misplaced card in one click without closing your underlying account.",
    ],
  },
] as const;

export const BANKING_FAQS = [
  {
    q: "How quickly can I open an account with Summit Bank?",
    a: "You can register online in under two minutes via the Open an Account page. Your customer number (CIF) and unique bank account number are generated immediately so you can sign into Online Banking right away.",
  },
  {
    q: "What documents are required for KYC verification?",
    a: "Individual customers can submit a valid Passport, National ID, or Driver's License. Business and organization accounts submit a Certificate of Incorporation or business registration number through the Profile & KYC tab.",
  },
  {
    q: "Can I hold multiple accounts or a joint account?",
    a: "Yes. A single customer profile can hold multiple accounts—including Current, Savings, Fixed Deposit, Business, and Foreign Currency accounts—and you can add an existing Summit customer as a Joint Account Co-Holder.",
  },
  {
    q: "How are my balances and transactions kept accurate?",
    a: "Summit Bank operates on a strict double-entry financial ledger with idempotency protection. Every deposit, withdrawal, transfer, fee, and loan repayment posts balanced debit and credit journal entries that are continuously reconciled.",
  },
  {
    q: "What happens if my debit or credit card is lost or stolen?",
    a: "You can temporarily block or permanently replace your card instantly from the Cards section in Online Banking, or call our 24/7 Card Security Hotline at +1 (800) 555-0199.",
  },
  {
    q: "How does loan eligibility and credit scoring work?",
    a: "Inside the Loans & Credit module, our automated credit engine evaluates your KYC status, account history, active balances, and repayment record to produce an instant credit score, recommended limit, and full monthly amortization schedule.",
  },
] as const;

export const LEADERSHIP_TEAM = [
  {
    name: "Victoria Mercer",
    role: "Chief Executive & Platform Officer",
    bio: "20+ years in core banking modernization, payment clearing systems, and institutional risk architecture.",
  },
  {
    name: "David Okafor",
    role: "VP of Core Banking Operations",
    bio: "Leads retail deposits, commercial treasury operations, and multi-branch vault liquidity across all jurisdictions.",
  },
  {
    name: "Miriam Al-Mansoor",
    role: "Chief Compliance & Audit Officer",
    bio: "Oversees KYC/CDD programs, anti-money-laundering (AML) transaction monitoring, and regulatory STR/SAR reporting.",
  },
  {
    name: "Kenji Takahashi",
    role: "Chief Financial Accountant",
    bio: "Directs general ledger governance, daily trial-balance reconciliation, financial reporting, and treasury ALM.",
  },
] as const;

export const BANK_MILESTONES = [
  {
    year: "2018",
    title: "Founding Charter in Wilmington, Delaware",
    detail: "Opened Downtown Headquarters (BR-001) to serve retail depositors and regional commercial businesses.",
  },
  {
    year: "2020",
    title: "Real-Time Double-Entry Core Ledger",
    detail: "Migrated all accounts onto an immutable double-entry accounting engine with automated reconciliation and idempotency protection.",
  },
  {
    year: "2022",
    title: "Multi-Currency FX & Commercial Expansion",
    detail: "Launched Westside Commercial (BR-002) and NY International Hub (BR-003) with USD, EUR, GBP, JPY, CAD, and KES accounts.",
  },
  {
    year: "2025",
    title: "Unified 24/7 Digital & Mobile Self-Service",
    detail: "Introduced instant virtual cards, automated credit scoring, 9-category bill payments, and real-time AML/fraud defense.",
  },
] as const;

export const CONTACT_DEPARTMENTS = [
  {
    name: "Personal & Digital Banking Desk",
    phone: "+1 (302) 555-0100",
    email: "support@summitbank.example",
    hours: "24/7 Digital & Phone Support",
  },
  {
    name: "Commercial & Business Treasury",
    phone: "+1 (215) 555-0192",
    email: "treasury@summitbank.example",
    hours: "Mon–Fri, 8:00 AM – 6:00 PM EST",
  },
  {
    name: "Lending & Credit Underwriting",
    phone: "+1 (302) 555-0105",
    email: "loans@summitbank.example",
    hours: "Mon–Fri, 8:30 AM – 5:30 PM EST",
  },
  {
    name: "24/7 Fraud & Lost Card Emergency",
    phone: "+1 (800) 555-0144",
    email: "security@summitbank.example",
    hours: "24 Hours / 7 Days a Week",
  },
] as const;
