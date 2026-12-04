/* Sample data for the PMS mockup. Every page is derived from this file.
   Cascade: strategic plan -> objective -> corporate KPI -> directorate KPI -> department KPI -> unit KPI -> individual KPI. */
window.PMS = {
  company: "Acme Holdings",
  period: "FY2026 · Q3", /* kept in step with the financial year being viewed */
  /* Financial years. Scorecards, strategy maps and the organisation are kept per year;
     the strategic plan (vision, values, themes, goals, initiatives) spans all years.
     Exactly one year is Active; Planning years get targets set ahead; Closed years are read-only. */
  years: [
    { id: "FY2025", start: "2025-01-01", end: "2025-12-31", quarter: "Q4", status: "Closed" },
    { id: "FY2026", start: "2026-01-01", end: "2026-12-31", quarter: "Q3", status: "Active" },
    { id: "FY2027", start: "2027-01-01", end: "2027-12-31", quarter: "Q1", status: "Planning" }
  ],
  year: "FY2026", /* the year whose scorecards are loaded below; other years live in yearData */
  /* Balanced Scorecard perspectives. */
  perspectives: [
    { id: "FIN", name: "Financial", color: "var(--p-fin)" },
    { id: "CUS", name: "Customer", color: "var(--p-cus)" },
    { id: "INT", name: "Internal Process", color: "var(--p-int)" },
    { id: "LRN", name: "Learning & Growth", color: "var(--p-lrn)" }
  ],
  ceo: { name: "Elena Rossi", title: "Chief Executive Officer" },
  vision: "Become the region's most trusted supplier by 2028",
  /* Strategic plan: the top of the cascade. Goals link to strategy-map objectives; initiatives deliver goals. */
  plan: { title: "Strategic Plan 2026–2028", start: 2026, end: 2028, mission: "We deliver the products our customers need, on time and at a fair price, through people who take pride in getting it right.", approved: "Approved by the Board, 12 Dec 2025" },
  values: [
    { id: "V1", name: "Customer first", desc: "We start with what the customer needs and finish when it's solved." },
    { id: "V2", name: "Ownership", desc: "We do what we say and own the result." },
    { id: "V3", name: "Integrity", desc: "We're honest with customers, suppliers and each other." },
    { id: "V4", name: "Keep improving", desc: "Small improvements every week add up." }
  ],
  themes: [
    { id: "T1", name: "Profitable growth", desc: "Grow revenue faster than the market while protecting margin." },
    { id: "T2", name: "Customer excellence", desc: "Make us the easiest supplier to work with." },
    { id: "T3", name: "Operational efficiency", desc: "Deliver reliably at a lower cost to serve." },
    { id: "T4", name: "People & digital", desc: "Skilled, engaged people with modern tools." }
  ],
  goals: [
    { id: "G1", theme: "T1", name: "Reach $150M revenue by 2028", target: "$150M", year: 2028, owner: "CEO", objectives: ["F1", "C1"] },
    { id: "G2", theme: "T1", name: "Lift EBITDA margin to 20%", target: "20%", year: 2028, owner: "CFO", objectives: ["F2", "I2"] },
    { id: "G3", theme: "T2", name: "NPS of 50+ and churn under 6%", target: "NPS 50", year: 2027, owner: "CCO", objectives: ["C2", "I3"] },
    { id: "G4", theme: "T3", name: "98% on-time delivery", target: "98%", year: 2027, owner: "COO", objectives: ["I1", "I2"] },
    { id: "G5", theme: "T4", name: "Top-quartile engagement", target: "80%", year: 2028, owner: "CHRO", objectives: ["L1", "L2"] },
    { id: "G6", theme: "T4", name: "Automate 30 core processes", target: "30", year: 2028, owner: "CIO", objectives: ["L3"] }
  ],
  /* start / end are quarters written as "2026-Q1"; progress is % complete. */
  initiatives: [
    { id: "SI1", goal: "G1", name: "Launch two new product lines", owner: "Maya Chen", start: "2026-Q1", end: "2027-Q2", budget: 2.4, progress: 55 },
    { id: "SI2", goal: "G1", name: "Enter the northern region", owner: "Maya Chen", start: "2026-Q3", end: "2028-Q2", budget: 3.1, progress: 15 },
    { id: "SI3", goal: "G2", name: "Procurement savings programme", owner: "Tom Becker", start: "2026-Q1", end: "2026-Q4", budget: 0.6, progress: 80 },
    { id: "SI4", goal: "G3", name: "Customer service academy", owner: "Priya Nair", start: "2026-Q2", end: "2027-Q1", budget: 0.8, progress: 15 },
    { id: "SI5", goal: "G3", name: "Self-service customer portal", owner: "Priya Nair", start: "2026-Q4", end: "2027-Q4", budget: 1.5, progress: 10 },
    { id: "SI6", goal: "G4", name: "Warehouse management system", owner: "Daniel Okafor", start: "2026-Q1", end: "2027-Q1", budget: 2, progress: 35 },
    { id: "SI7", goal: "G5", name: "Leadership development programme", owner: "Sara Lindqvist", start: "2026-Q2", end: "2028-Q4", budget: 0.9, progress: 30 },
    { id: "SI8", goal: "G6", name: "Finance & HR automation", owner: "Tom Becker", start: "2026-Q3", end: "2027-Q3", budget: 1.2, progress: 25 }
  ],
  objectives: [
    { id: "F1", p: "FIN", name: "Grow revenue", owner: "CEO", drivers: ["C1", "C2"] },
    { id: "F2", p: "FIN", name: "Improve profitability", owner: "CFO", drivers: ["I2", "C2"] },
    { id: "C1", p: "CUS", name: "Win new customers", owner: "CCO", drivers: ["I1"] },
    { id: "C2", p: "CUS", name: "Increase customer loyalty", owner: "CCO", drivers: ["I1", "I3"] },
    { id: "I1", p: "INT", name: "Deliver on time, every time", owner: "COO", drivers: ["L1", "L3"] },
    { id: "I2", p: "INT", name: "Reduce cost to serve", owner: "COO", drivers: ["L3"] },
    { id: "I3", p: "INT", name: "Resolve issues at first contact", owner: "COO", drivers: ["L1", "L2"] },
    { id: "L1", p: "LRN", name: "Build critical skills", owner: "CHRO", drivers: [] },
    { id: "L2", p: "LRN", name: "Engage and retain talent", owner: "CHRO", drivers: [] },
    { id: "L3", p: "LRN", name: "Digitise core processes", owner: "CIO", drivers: [] }
  ],
  /* Level 1 · Corporate KPIs, each measuring a strategy-map objective (obj).
     polarity: "up" = higher is better, "down" = lower is better.
     history = the previous quarters' actuals, oldest first; "actual" is the current quarter. */
  kpis: [
    { id: "K-F1a", obj: "F1", name: "Revenue", unit: "$M", target: 120, actual: 114, polarity: "up", weight: 60, freq: "Monthly", history: [100, 103, 101, 108] },
    { id: "K-F1b", obj: "F1", name: "Revenue from new products", unit: "%", target: 15, actual: 16.5, polarity: "up", weight: 40, freq: "Quarterly", formula: "percent", aLabel: "Revenue from products launched in the last 3 years ($M)", bLabel: "Total revenue ($M)", inA: 18.81, inB: 114, history: [12.5, 13.8, 14.1, 15.2] },
    { id: "K-F2a", obj: "F2", name: "EBITDA margin", unit: "%", target: 18, actual: 16.9, polarity: "up", weight: 70, freq: "Monthly", history: [17.2, 16.1, 16.4, 17.5] },
    { id: "K-F2b", obj: "F2", name: "Operating cost / revenue", unit: "%", target: 62, actual: 64, polarity: "down", weight: 30, freq: "Monthly", formula: "ratio", aLabel: "Operating cost ($M)", bLabel: "Revenue ($M)", inA: 72.96, inB: 114, history: [65, 64.5, 63.8, 63.5] },
    { id: "K-C1a", obj: "C1", name: "New customers acquired", unit: "#", target: 240, actual: 251, polarity: "up", weight: 100, freq: "Monthly", history: [205, 218, 226, 239] },
    { id: "K-C2a", obj: "C2", name: "Net Promoter Score", unit: "pts", target: 45, actual: 41, polarity: "up", weight: 60, freq: "Quarterly", history: [46, 44, 45, 43] },
    { id: "K-C2b", obj: "C2", name: "Customer churn", unit: "%", target: 8, actual: 9.6, polarity: "down", weight: 40, freq: "Quarterly", history: [8.4, 8.9, 9.1, 9.3] },
    { id: "K-I1a", obj: "I1", name: "On-time delivery", unit: "%", target: 95, actual: 96.2, polarity: "up", weight: 100, freq: "Weekly", history: [93.1, 94, 94.8, 95.5] },
    { id: "K-I2a", obj: "I2", name: "Cost per order", unit: "$", target: 42, actual: 44.5, polarity: "down", weight: 100, freq: "Monthly", history: [47, 46.2, 45.5, 44.9] },
    { id: "K-I3a", obj: "I3", name: "First-contact resolution", unit: "%", target: 80, actual: 71, polarity: "up", weight: 100, freq: "Monthly", history: [74, 73, 72.5, 71.8] },
    { id: "K-L1a", obj: "L1", name: "Training hours per FTE", unit: "h", target: 30, actual: 27, polarity: "up", weight: 50, freq: "Quarterly", history: [22, 24, 25, 26] },
    { id: "K-L1b", obj: "L1", name: "Certified staff in critical roles", unit: "%", target: 70, actual: 74, polarity: "up", weight: 50, freq: "Quarterly", history: [61, 65, 69, 72] },
    { id: "K-L2a", obj: "L2", name: "Employee engagement", unit: "%", target: 75, actual: 72, polarity: "up", weight: 50, freq: "Annual", history: [70, 70, 71, 71] },
    { id: "K-L2b", obj: "L2", name: "Regretted attrition", unit: "%", target: 6, actual: 5.1, polarity: "down", weight: 50, freq: "Quarterly", history: [6.8, 6.2, 5.6, 5.4] },
    { id: "K-L3a", obj: "L3", name: "Processes automated", unit: "#", target: 12, actual: 9, polarity: "up", weight: 100, freq: "Quarterly", history: [3, 5, 6, 10] }
  ],
  /* Level 2 · Directorates, led by a director. Each has its own strategy map (objectives, each with a parent corporate objective).
     Each KPI's parent is a corporate KPI; obj is the directorate objective it measures. */
  directorates: [
    { id: "DCOM", name: "Commercial", director: "Hannah Ward", title: "Commercial Director",
      objectives: [
        { id: "COM-F1", p: "FIN", name: "Grow commercial revenue", owner: "Hannah Ward", parent: "F1", drivers: ["COM-C1", "COM-C2"] },
        { id: "COM-C1", p: "CUS", name: "Win new accounts", owner: "Hannah Ward", parent: "C1", drivers: ["COM-L1"] },
        { id: "COM-C2", p: "CUS", name: "Keep customers loyal", owner: "Hannah Ward", parent: "C2", drivers: ["COM-I3"] },
        { id: "COM-I3", p: "INT", name: "Resolve service issues first time", owner: "Hannah Ward", parent: "I3", drivers: ["COM-L1"] },
        { id: "COM-L1", p: "LRN", name: "Build commercial and service skills", owner: "Hannah Ward", parent: "L1", drivers: [] }
      ], kpis: [
      { id: "DK-COM1", parent: "K-F1a", obj: "COM-F1", name: "Commercial revenue", unit: "$M", target: 110, actual: 104, polarity: "up", weight: 25, history: [96, 96.1, 98.8, 101.1] },
      { id: "DK-COM2", parent: "K-C1a", obj: "COM-C1", name: "New customers acquired", unit: "#", target: 240, actual: 251, polarity: "up", weight: 20, history: [218, 227, 239, 242] },
      { id: "DK-COM3", parent: "K-C2a", obj: "COM-C2", name: "Net Promoter Score", unit: "pts", target: 45, actual: 41, polarity: "up", weight: 15, history: [35.4, 36.6, 37.8, 39.1] },
      { id: "DK-COM4", parent: "K-I3a", obj: "COM-I3", name: "First-contact resolution", unit: "%", target: 80, actual: 71, polarity: "up", weight: 15, history: [61.3, 64.1, 65.8, 69.8] },
      { id: "DK-COM5", parent: "K-C2b", obj: "COM-C2", name: "Customer churn", unit: "%", target: 8, actual: 9.6, polarity: "down", weight: 15, history: [10.6, 10.4, 10.1, 9.9] },
      { id: "DK-COM6", parent: "K-L1a", obj: "COM-L1", name: "Training hours per FTE", unit: "h", target: 30, actual: 31, polarity: "up", weight: 5, history: [28.8, 29.9, 30.1, 30.1] },
      { id: "DK-COM7", parent: "K-L1b", obj: "COM-L1", name: "Certified staff in critical roles", unit: "%", target: 70, actual: 68, polarity: "up", weight: 5, history: [59, 61.6, 63.1, 65.5] }
    ] },
    { id: "DOPS", name: "Operations", director: "Rafael Costa", title: "Operations Director",
      objectives: [
        { id: "OPS-I1", p: "INT", name: "Deliver every order on time", owner: "Rafael Costa", parent: "I1", drivers: ["OPS-L3"] },
        { id: "OPS-I2", p: "INT", name: "Lower fulfilment cost", owner: "Rafael Costa", parent: "I2", drivers: ["OPS-L3"] },
        { id: "OPS-L3", p: "LRN", name: "Automate operations", owner: "Rafael Costa", parent: "L3", drivers: [] }
      ], kpis: [
      { id: "DK-OPS1", parent: "K-I1a", obj: "OPS-I1", name: "On-time delivery", unit: "%", target: 95, actual: 96.2, polarity: "up", weight: 40, history: [84.4, 86.8, 91.7, 94.8] },
      { id: "DK-OPS2", parent: "K-I2a", obj: "OPS-I2", name: "Cost per order", unit: "$", target: 42, actual: 44.5, polarity: "down", weight: 40, history: [49.4, 48, 47.4, 46.2] },
      { id: "DK-OPS3", parent: "K-L3a", obj: "OPS-L3", name: "Operations processes automated", unit: "#", target: 6, actual: 5, polarity: "up", weight: 20, history: [4.5, 4.6, 4.8, 4.9] }
    ] },
    { id: "DCS", name: "Corporate Services", director: "Grace Mensah", title: "Corporate Services Director",
      objectives: [
        { id: "CS-F2", p: "FIN", name: "Protect margin and control cost", owner: "Grace Mensah", parent: "F2", drivers: ["CS-L3"] },
        { id: "CS-L2", p: "LRN", name: "Engage and retain our people", owner: "Grace Mensah", parent: "L2", drivers: ["CS-L1"] },
        { id: "CS-L1", p: "LRN", name: "Grow skills across the company", owner: "Grace Mensah", parent: "L1", drivers: [] },
        { id: "CS-L3", p: "LRN", name: "Automate support processes", owner: "Grace Mensah", parent: "L3", drivers: [] }
      ], kpis: [
      { id: "DK-CS1", parent: "K-F2a", obj: "CS-F2", name: "EBITDA margin", unit: "%", target: 18, actual: 16.9, polarity: "up", weight: 25, history: [14.9, 15.3, 15.7, 16.1] },
      { id: "DK-CS2", parent: "K-F2b", obj: "CS-F2", name: "Operating cost / revenue", unit: "%", target: 62, actual: 64, polarity: "down", weight: 20, history: [70.6, 68.7, 66.6, 66.2] },
      { id: "DK-CS3", parent: "K-L2a", obj: "CS-L2", name: "Employee engagement", unit: "%", target: 75, actual: 72, polarity: "up", weight: 15, history: [64.3, 67.9, 68.3, 70.8] },
      { id: "DK-CS4", parent: "K-L2b", obj: "CS-L2", name: "Regretted attrition", unit: "%", target: 6, actual: 5.1, polarity: "down", weight: 15, history: [5.7, 5.6, 5.3, 5.1] },
      { id: "DK-CS5", parent: "K-L1a", obj: "CS-L1", name: "Training hours per FTE", unit: "h", target: 30, actual: 27, polarity: "up", weight: 10, history: [23.5, 24.9, 25.4, 26.2] },
      { id: "DK-CS6", parent: "K-L3a", obj: "CS-L3", name: "Support processes automated", unit: "#", target: 6, actual: 4, polarity: "up", weight: 15, history: [3.6, 3.7, 3.7, 3.8] }
    ] }
  ],
  /* Level 3 · Departments / divisions within a directorate, each with its own strategy map (objective parent = directorate objective).
     Each KPI's parent is a directorate KPI; obj is the department objective it measures. */
  departments: [
    { id: "SAL", name: "Sales & Marketing", head: "Maya Chen", directorate: "DCOM",
      objectives: [
        { id: "SAL-F1", p: "FIN", name: "Hit regional sales targets", owner: "Maya Chen", parent: "COM-F1", drivers: ["SAL-C1", "SAL-C2"] },
        { id: "SAL-C1", p: "CUS", name: "Open new accounts", owner: "Maya Chen", parent: "COM-C1", drivers: [] },
        { id: "SAL-C2", p: "CUS", name: "Delight key accounts", owner: "Maya Chen", parent: "COM-C2", drivers: ["SAL-L1"] },
        { id: "SAL-L1", p: "LRN", name: "Build a skilled sales team", owner: "Maya Chen", parent: "COM-L1", drivers: [] }
      ], kpis: [
      { id: "D-SAL1", parent: "DK-COM1", obj: "SAL-F1", name: "Regional sales", unit: "$M", target: 85, actual: 81, polarity: "up", weight: 40, history: [67.9, 70.7, 74.3, 76.7] },
      { id: "D-SAL2", parent: "DK-COM2", obj: "SAL-C1", name: "New accounts won", unit: "#", target: 240, actual: 251, polarity: "up", weight: 30, history: [235, 237, 242, 243] },
      { id: "D-SAL3", parent: "DK-COM3", obj: "SAL-C2", name: "Account NPS", unit: "pts", target: 45, actual: 43, polarity: "up", weight: 20, history: [39.3, 40.4, 40.5, 41.5] },
      { id: "D-SAL4", parent: "DK-COM6", obj: "SAL-L1", name: "Sales training hours / rep", unit: "h", target: 30, actual: 32, polarity: "up", weight: 10, history: [29.5, 30, 31, 31.3] }
    ] },
    { id: "OPS", name: "Operations", head: "Daniel Okafor", directorate: "DOPS",
      objectives: [
        { id: "OPS-I1", p: "INT", name: "Ship on time", owner: "Daniel Okafor", parent: "OPS-I1", drivers: ["OPS-L3"] },
        { id: "OPS-I2", p: "INT", name: "Cut fulfilment cost", owner: "Daniel Okafor", parent: "OPS-I2", drivers: ["OPS-L3"] },
        { id: "OPS-L3", p: "LRN", name: "Digitise the warehouse", owner: "Daniel Okafor", parent: "OPS-L3", drivers: [] }
      ], kpis: [
      { id: "D-OPS1", parent: "DK-OPS1", obj: "OPS-I1", name: "On-time shipment", unit: "%", target: 95, actual: 96.2, polarity: "up", weight: 40, history: [85.7, 89.4, 92.8, 93] },
      { id: "D-OPS2", parent: "DK-OPS2", obj: "OPS-I2", name: "Fulfilment cost per order", unit: "$", target: 42, actual: 44.5, polarity: "down", weight: 35, history: [52.7, 50.1, 48.4, 46.4] },
      { id: "D-OPS3", parent: "DK-OPS3", obj: "OPS-L3", name: "Warehouse processes automated", unit: "#", target: 5, actual: 4, polarity: "up", weight: 25, history: [3.5, 3.7, 3.8, 3.9] }
    ] },
    { id: "SVC", name: "Customer Service", head: "Priya Nair", directorate: "DCOM",
      objectives: [
        { id: "SVC-I3", p: "INT", name: "Fix it on first contact", owner: "Priya Nair", parent: "COM-I3", drivers: ["SVC-L1"] },
        { id: "SVC-C2", p: "CUS", name: "Stop service-driven churn", owner: "Priya Nair", parent: "COM-C2", drivers: ["SVC-I3"] },
        { id: "SVC-L1", p: "LRN", name: "Certify every agent", owner: "Priya Nair", parent: "COM-L1", drivers: [] }
      ], kpis: [
      { id: "D-SVC1", parent: "DK-COM4", obj: "SVC-I3", name: "First-contact resolution", unit: "%", target: 80, actual: 71, polarity: "up", weight: 45, history: [61.5, 64, 66.1, 68.2] },
      { id: "D-SVC2", parent: "DK-COM5", obj: "SVC-C2", name: "Churn from service issues", unit: "%", target: 3, actual: 3.8, polarity: "down", weight: 30, history: [4.2, 4.1, 4, 3.8] },
      { id: "D-SVC3", parent: "DK-COM7", obj: "SVC-L1", name: "Certified agents", unit: "%", target: 70, actual: 66, polarity: "up", weight: 25, history: [58.6, 59.5, 62.5, 64.9] }
    ] },
    { id: "FNC", name: "Finance", head: "Tom Becker", directorate: "DCS",
      objectives: [
        { id: "FNC-F2", p: "FIN", name: "Keep a tight grip on budgets and overheads", owner: "Tom Becker", parent: "CS-F2", drivers: ["FNC-L3"] },
        { id: "FNC-L3", p: "LRN", name: "Automate finance reporting", owner: "Tom Becker", parent: "CS-L3", drivers: [] }
      ], kpis: [
      { id: "D-FNC1", parent: "DK-CS1", obj: "FNC-F2", name: "Budget variance", unit: "%", target: 2, actual: 1.6, polarity: "down", weight: 50, history: [1.8, 1.7, 1.7, 1.6] },
      { id: "D-FNC2", parent: "DK-CS2", obj: "FNC-F2", name: "Overhead cost / revenue", unit: "%", target: 11, actual: 11.4, polarity: "down", weight: 30, history: [12.7, 12.6, 12, 11.8] },
      { id: "D-FNC3", parent: "DK-CS6", obj: "FNC-L3", name: "Finance processes automated", unit: "#", target: 4, actual: 3, polarity: "up", weight: 20, history: [2.7, 2.7, 2.8, 2.9] }
    ] },
    { id: "HRD", name: "People & Culture", head: "Sara Lindqvist", directorate: "DCS",
      objectives: [
        { id: "HRD-L2", p: "LRN", name: "Build an engaged, stable workforce", owner: "Sara Lindqvist", parent: "CS-L2", drivers: ["HRD-L1"] },
        { id: "HRD-L1", p: "LRN", name: "Deliver the training people need", owner: "Sara Lindqvist", parent: "CS-L1", drivers: [] }
      ], kpis: [
      { id: "D-HRD1", parent: "DK-CS3", obj: "HRD-L2", name: "Engagement score", unit: "%", target: 75, actual: 72, polarity: "up", weight: 40, history: [61, 63.7, 66, 70.1] },
      { id: "D-HRD2", parent: "DK-CS4", obj: "HRD-L2", name: "Regretted attrition", unit: "%", target: 6, actual: 5.1, polarity: "down", weight: 35, history: [5.6, 5.5, 5.4, 5.2] },
      { id: "D-HRD3", parent: "DK-CS5", obj: "HRD-L1", name: "Training hours per FTE", unit: "h", target: 30, actual: 27, polarity: "up", weight: 25, history: [24.5, 24.7, 25.5, 25.9] }
    ] }
  ],
  /* Level 4 · Units within a department. Each KPI's parent is a department KPI. */
  units: [
    { id: "U-KA", name: "Key Accounts", dept: "SAL", head: "Jordan Alvarez", kpis: [
      { id: "UK-KA1", parent: "D-SAL1", name: "Sales on key accounts", unit: "$M", target: 40, actual: 41.5, polarity: "up", weight: 50, history: [37.7, 38.4, 38.7, 39.6] },
      { id: "UK-KA2", parent: "D-SAL2", name: "New key-account logos", unit: "#", target: 60, actual: 55, polarity: "up", weight: 30, history: [48, 50, 52, 54] },
      { id: "UK-KA3", parent: "D-SAL3", name: "Key-account NPS", unit: "pts", target: 50, actual: 52, polarity: "up", weight: 20, history: [46.9, 48.3, 50.6, 51] }
    ] },
    { id: "U-MK", name: "Marketing", dept: "SAL", head: "Nora Fischer", kpis: [
      { id: "UK-MK1", parent: "D-SAL2", name: "Qualified leads generated", unit: "#", target: 1200, actual: 1150, polarity: "up", weight: 40, history: [1024, 1056, 1095, 1115] },
      { id: "UK-MK2", parent: "D-SAL1", name: "Campaign-sourced revenue", unit: "$M", target: 10, actual: 9.2, polarity: "up", weight: 40, history: [8.3, 8.5, 8.6, 8.9] },
      { id: "UK-MK3", parent: "D-SAL4", name: "Training hours per marketer", unit: "h", target: 30, actual: 33, polarity: "up", weight: 20, history: [28.7, 29.6, 31.1, 32.4] }
    ] },
    { id: "U-CC", name: "Contact Centre", dept: "SVC", head: "Ken Watanabe", kpis: [
      { id: "UK-CC1", parent: "D-SVC1", name: "First-contact resolution", unit: "%", target: 80, actual: 69, polarity: "up", weight: 50, history: [61.6, 64.6, 67.2, 67.9] },
      { id: "UK-CC2", parent: "D-SVC2", name: "Escalations per 1,000 tickets", unit: "#", target: 12, actual: 14, polarity: "down", weight: 25, history: [15.3, 14.9, 14.6, 14.3] },
      { id: "UK-CC3", parent: "D-SVC3", name: "Agents certified", unit: "%", target: 70, actual: 60, polarity: "up", weight: 25, history: [52.8, 55.2, 55.8, 58.3] }
    ] },
    { id: "U-WH", name: "Warehouse", dept: "OPS", head: "Lina Haddad", kpis: [
      { id: "UK-WH1", parent: "D-OPS1", name: "On-time dispatch", unit: "%", target: 96, actual: 97.4, polarity: "up", weight: 45, history: [85.8, 89, 91, 92.8] },
      { id: "UK-WH2", parent: "D-OPS2", name: "Picking cost per order", unit: "$", target: 6.5, actual: 6.9, polarity: "down", weight: 35, history: [8, 7.7, 7.3, 6.9] },
      { id: "UK-WH3", parent: "D-OPS3", name: "Scanner rollout milestones", unit: "#", target: 3, actual: 2, polarity: "up", weight: 20, history: [1.8, 1.8, 1.9, 2] }
    ] },
    { id: "U-TR", name: "Transport", dept: "OPS", head: "Marco Silva", kpis: [
      { id: "UK-TR1", parent: "D-OPS1", name: "On-time delivery to customer", unit: "%", target: 95, actual: 95.1, polarity: "up", weight: 60, history: [84.6, 86.4, 88.1, 90.9] },
      { id: "UK-TR2", parent: "D-OPS2", name: "Freight cost per order", unit: "$", target: 12, actual: 12.8, polarity: "down", weight: 40, history: [14, 13.8, 13.3, 12.9] }
    ] },
    { id: "U-FPA", name: "Planning & Analysis", dept: "FNC", head: "Ivan Petrov", kpis: [
      { id: "UK-FPA1", parent: "D-FNC1", name: "Forecast accuracy error", unit: "%", target: 3, actual: 2.4, polarity: "down", weight: 50, history: [2.5, 2.5, 2.4, 2.4] },
      { id: "UK-FPA2", parent: "D-FNC2", name: "Cost reviews completed", unit: "#", target: 8, actual: 8, polarity: "up", weight: 25, history: [7.2, 7.4, 7.7, 7.9] },
      { id: "UK-FPA3", parent: "D-FNC3", name: "Reports automated", unit: "#", target: 4, actual: 5, polarity: "up", weight: 25, history: [4.3, 4.4, 4.6, 4.8] }
    ] },
    { id: "U-LD", name: "Learning & Development", dept: "HRD", head: "Oskar Nilsson", kpis: [
      { id: "UK-LD1", parent: "D-HRD3", name: "Training hours delivered per FTE", unit: "h", target: 30, actual: 27, polarity: "up", weight: 50, history: [24.5, 24.8, 25.7, 26.6] },
      { id: "UK-LD2", parent: "D-HRD1", name: "Pulse survey participation", unit: "%", target: 85, actual: 88, polarity: "up", weight: 25, history: [78.4, 79.3, 82, 86.6] },
      { id: "UK-LD3", parent: "D-HRD2", name: "New-hire 6-month retention", unit: "%", target: 92, actual: 90, polarity: "up", weight: 25, history: [82.7, 82.8, 85, 86] }
    ] }
  ],
  /* Level 5 · Individuals. orgUnit is optional (department heads have none). Each KPI's parent is a unit or department KPI. */
  employees: [
    { id: "E101", name: "Maya Chen", title: "Head of Sales & Marketing", dept: "SAL", manager: "Elena Rossi", competencies: [["Strategic thinking", 4], ["Leading people", 4], ["Customer focus", 5], ["Collaboration", 3]], orgUnit: "", kpis: [
      { id: "I-E101-1", parent: "D-SAL1", name: "Regional sales", unit: "$M", target: 85, actual: 81, polarity: "up", weight: 40, history: [68.1, 72.1, 75.1, 79.3] },
      { id: "I-E101-2", parent: "D-SAL2", name: "New accounts won", unit: "#", target: 240, actual: 251, polarity: "up", weight: 35, history: [220, 224, 235, 245] },
      { id: "I-E101-3", parent: "D-SAL3", name: "Account NPS", unit: "pts", target: 45, actual: 43, polarity: "up", weight: 25, history: [39.9, 40.6, 41.4, 42.7] }
    ] },
    { id: "E214", name: "Jordan Alvarez", title: "Key Account Manager", dept: "SAL", manager: "Maya Chen", competencies: [["Negotiation", 4], ["Customer focus", 5], ["Product knowledge", 3], ["Collaboration", 4]], orgUnit: "U-KA", kpis: [
      { id: "I-E214-1", parent: "UK-KA1", name: "Sales on assigned accounts", unit: "$M", target: 12, actual: 12.9, polarity: "up", weight: 50, history: [11.5, 12, 11.9, 12.4] },
      { id: "I-E214-2", parent: "UK-KA2", name: "New logos signed", unit: "#", target: 18, actual: 15, polarity: "up", weight: 25, history: [13.3, 14.1, 14.7, 14.9] },
      { id: "I-E214-3", parent: "UK-KA3", name: "Portfolio NPS", unit: "pts", target: 50, actual: 52, polarity: "up", weight: 15, history: [45.5, 46.5, 49, 50.4] },
      { id: "I-E214-4", parent: "D-SAL4", name: "Training hours completed", unit: "h", target: 30, actual: 34, polarity: "up", weight: 10, history: [30.9, 32.4, 32.9, 33.8] }
    ] },
    { id: "E331", name: "Lina Haddad", title: "Warehouse Supervisor", dept: "OPS", manager: "Daniel Okafor", competencies: [["Process discipline", 5], ["Leading people", 3], ["Problem solving", 4], ["Safety", 5]], orgUnit: "U-WH", kpis: [
      { id: "I-E331-1", parent: "UK-WH1", name: "On-time dispatch (site)", unit: "%", target: 96, actual: 97.4, polarity: "up", weight: 45, history: [90.2, 93.2, 94, 95.4] },
      { id: "I-E331-2", parent: "UK-WH2", name: "Picking cost per order", unit: "$", target: 6.5, actual: 6.9, polarity: "down", weight: 35, history: [7.8, 7.7, 7.6, 7.2] },
      { id: "I-E331-3", parent: "UK-WH3", name: "Scanner rollout milestones", unit: "#", target: 3, actual: 2, polarity: "up", weight: 20, history: [1.8, 1.8, 1.9, 2] }
    ] },
    { id: "E452", name: "Ken Watanabe", title: "Service Team Lead", dept: "SVC", manager: "Priya Nair", competencies: [["Coaching", 3], ["Customer focus", 4], ["Problem solving", 3], ["Collaboration", 4]], orgUnit: "U-CC", kpis: [
      { id: "I-E452-1", parent: "UK-CC1", name: "Team first-contact resolution", unit: "%", target: 80, actual: 69, polarity: "up", weight: 50, history: [60.3, 60.8, 62.9, 66] },
      { id: "I-E452-2", parent: "UK-CC2", name: "Escalations per 1,000 tickets", unit: "#", target: 12, actual: 14, polarity: "down", weight: 25, history: [16.1, 15.6, 14.7, 14.5] },
      { id: "I-E452-3", parent: "UK-CC3", name: "Agents certified", unit: "%", target: 70, actual: 60, polarity: "up", weight: 25, history: [53.5, 55.4, 57.6, 58.9] }
    ] },
    { id: "E508", name: "Aisha Bello", title: "Financial Analyst", dept: "FNC", manager: "Tom Becker", competencies: [["Analytical rigour", 5], ["Business partnering", 3], ["Digital tools", 4], ["Communication", 3]], orgUnit: "U-FPA", kpis: [
      { id: "I-E508-1", parent: "UK-FPA1", name: "Forecast accuracy error", unit: "%", target: 3, actual: 2.4, polarity: "down", weight: 50, history: [2.8, 2.7, 2.6, 2.5] },
      { id: "I-E508-2", parent: "UK-FPA2", name: "Cost reviews completed", unit: "#", target: 8, actual: 8, polarity: "up", weight: 25, history: [7, 7.2, 7.5, 7.8] },
      { id: "I-E508-3", parent: "UK-FPA3", name: "Reports automated", unit: "#", target: 4, actual: 5, polarity: "up", weight: 25, history: [4.4, 4.6, 4.8, 4.9] }
    ] },
    { id: "E617", name: "Oskar Nilsson", title: "Learning Partner", dept: "HRD", manager: "Sara Lindqvist", competencies: [["Facilitation", 5], ["Stakeholder management", 4], ["Digital tools", 3], ["Collaboration", 5]], orgUnit: "U-LD", kpis: [
      { id: "I-E617-1", parent: "UK-LD1", name: "Training hours delivered / FTE", unit: "h", target: 30, actual: 27, polarity: "up", weight: 50, history: [25.2, 25.5, 26.1, 26.4] },
      { id: "I-E617-2", parent: "UK-LD2", name: "Pulse survey participation", unit: "%", target: 85, actual: 88, polarity: "up", weight: 25, history: [75.7, 79.3, 83.1, 85.4] },
      { id: "I-E617-3", parent: "UK-LD3", name: "New-hire 6-month retention", unit: "%", target: 92, actual: 90, polarity: "up", weight: 25, history: [82.7, 83.4, 86, 88.2] }
    ] }
  ]
};
