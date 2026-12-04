/* Sample data for the PMS mockup. Everything on every page is derived from this file.
   Cascade: perspective -> objective -> corporate KPI -> department KPI -> individual KPI. */
window.PMS = {
  company: "Acme Holdings",
  period: "FY2026 · Q3",
  perspectives: [
    { id: "FIN", name: "Financial", color: "var(--p-fin)" },
    { id: "CUS", name: "Customer", color: "var(--p-cus)" },
    { id: "INT", name: "Internal Process", color: "var(--p-int)" },
    { id: "LRN", name: "Learning & Growth", color: "var(--p-lrn)" }
  ],
  ceo: { name: "Elena Rossi", title: "Chief Executive Officer" },
  vision: "Become the region's most trusted supplier by 2028",
  /* Strategic plan: the top of the cascade. Goals link to strategy-map objectives; initiatives deliver goals. */
  plan: {
    title: "Strategic Plan 2026–2028",
    start: 2026, end: 2028,
    mission: "We deliver the products our customers need, on time and at a fair price, through people who take pride in getting it right.",
    approved: "Approved by the Board, 12 Dec 2025"
  },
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
    { id: "SI6", goal: "G4", name: "Warehouse management system", owner: "Daniel Okafor", start: "2026-Q1", end: "2027-Q1", budget: 2.0, progress: 35 },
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
  /* polarity: "up" = higher is better, "down" = lower is better.
     history = the previous quarters' actuals, oldest first; "actual" is the current quarter. */
  kpis: [
    { id: "K-F1a", obj: "F1", name: "Revenue", unit: "$M", target: 120, actual: 114, polarity: "up", weight: 60, freq: "Monthly", history: [100, 103, 101, 108] },
    { id: "K-F1b", obj: "F1", name: "Revenue from new products", unit: "%", target: 15, actual: 16.5, polarity: "up", weight: 40, freq: "Quarterly", history: [12.5, 13.8, 14.1, 15.2] },
    { id: "K-F2a", obj: "F2", name: "EBITDA margin", unit: "%", target: 18, actual: 16.9, polarity: "up", weight: 70, freq: "Monthly", history: [17.2, 16.1, 16.4, 17.5] },
    { id: "K-F2b", obj: "F2", name: "Operating cost / revenue", unit: "%", target: 62, actual: 64, polarity: "down", weight: 30, freq: "Monthly", history: [65, 64.5, 63.8, 63.5] },
    { id: "K-C1a", obj: "C1", name: "New customers acquired", unit: "#", target: 240, actual: 251, polarity: "up", weight: 100, freq: "Monthly", history: [205, 218, 226, 239] },
    { id: "K-C2a", obj: "C2", name: "Net Promoter Score", unit: "pts", target: 45, actual: 41, polarity: "up", weight: 60, freq: "Quarterly", history: [46, 44, 45, 43] },
    { id: "K-C2b", obj: "C2", name: "Customer churn", unit: "%", target: 8, actual: 9.6, polarity: "down", weight: 40, freq: "Quarterly", history: [8.4, 8.9, 9.1, 9.3] },
    { id: "K-I1a", obj: "I1", name: "On-time delivery", unit: "%", target: 95, actual: 96.2, polarity: "up", weight: 100, freq: "Weekly", history: [93.1, 94.0, 94.8, 95.5] },
    { id: "K-I2a", obj: "I2", name: "Cost per order", unit: "$", target: 42, actual: 44.5, polarity: "down", weight: 100, freq: "Monthly", history: [47, 46.2, 45.5, 44.9] },
    { id: "K-I3a", obj: "I3", name: "First-contact resolution", unit: "%", target: 80, actual: 71, polarity: "up", weight: 100, freq: "Monthly", history: [74, 73, 72.5, 71.8] },
    { id: "K-L1a", obj: "L1", name: "Training hours per FTE", unit: "h", target: 30, actual: 27, polarity: "up", weight: 50, freq: "Quarterly", history: [22, 24, 25, 26] },
    { id: "K-L1b", obj: "L1", name: "Certified staff in critical roles", unit: "%", target: 70, actual: 74, polarity: "up", weight: 50, freq: "Quarterly", history: [61, 65, 69, 72] },
    { id: "K-L2a", obj: "L2", name: "Employee engagement", unit: "%", target: 75, actual: 72, polarity: "up", weight: 50, freq: "Annual", history: [70, 70, 71, 71] },
    { id: "K-L2b", obj: "L2", name: "Regretted attrition", unit: "%", target: 6, actual: 5.1, polarity: "down", weight: 50, freq: "Quarterly", history: [6.8, 6.2, 5.6, 5.4] },
    { id: "K-L3a", obj: "L3", name: "Processes automated", unit: "#", target: 12, actual: 9, polarity: "up", weight: 100, freq: "Quarterly", history: [3, 5, 6, 10] }
  ],
  departments: [
    { id: "SAL", division: "Commercial", name: "Sales & Marketing", head: "Maya Chen", kpis: [
      { id: "D-SAL1", parent: "K-F1a", name: "Regional sales", unit: "$M", target: 85, actual: 81, polarity: "up", weight: 40 },
      { id: "D-SAL2", parent: "K-C1a", name: "New accounts won", unit: "#", target: 240, actual: 251, polarity: "up", weight: 30 },
      { id: "D-SAL3", parent: "K-C2a", name: "Account NPS", unit: "pts", target: 45, actual: 43, polarity: "up", weight: 20 },
      { id: "D-SAL4", parent: "K-L1a", name: "Sales training hours / rep", unit: "h", target: 30, actual: 32, polarity: "up", weight: 10 }
    ]},
    { id: "OPS", division: "Supply Chain", name: "Operations", head: "Daniel Okafor", kpis: [
      { id: "D-OPS1", parent: "K-I1a", name: "On-time shipment", unit: "%", target: 95, actual: 96.2, polarity: "up", weight: 40 },
      { id: "D-OPS2", parent: "K-I2a", name: "Fulfilment cost per order", unit: "$", target: 42, actual: 44.5, polarity: "down", weight: 35 },
      { id: "D-OPS3", parent: "K-L3a", name: "Warehouse processes automated", unit: "#", target: 5, actual: 4, polarity: "up", weight: 25 }
    ]},
    { id: "SVC", division: "Customer Operations", name: "Customer Service", head: "Priya Nair", kpis: [
      { id: "D-SVC1", parent: "K-I3a", name: "First-contact resolution", unit: "%", target: 80, actual: 71, polarity: "up", weight: 45 },
      { id: "D-SVC2", parent: "K-C2b", name: "Churn from service issues", unit: "%", target: 3, actual: 3.8, polarity: "down", weight: 30 },
      { id: "D-SVC3", parent: "K-L1b", name: "Certified agents", unit: "%", target: 70, actual: 66, polarity: "up", weight: 25 }
    ]},
    { id: "FNC", division: "Corporate Services", name: "Finance", head: "Tom Becker", kpis: [
      { id: "D-FNC1", parent: "K-F2a", name: "Budget variance", unit: "%", target: 2, actual: 1.6, polarity: "down", weight: 50 },
      { id: "D-FNC2", parent: "K-F2b", name: "Overhead cost / revenue", unit: "%", target: 11, actual: 11.4, polarity: "down", weight: 30 },
      { id: "D-FNC3", parent: "K-L3a", name: "Finance processes automated", unit: "#", target: 4, actual: 3, polarity: "up", weight: 20 }
    ]},
    { id: "HRD", division: "Corporate Services", name: "People & Culture", head: "Sara Lindqvist", kpis: [
      { id: "D-HRD1", parent: "K-L2a", name: "Engagement score", unit: "%", target: 75, actual: 72, polarity: "up", weight: 40 },
      { id: "D-HRD2", parent: "K-L2b", name: "Regretted attrition", unit: "%", target: 6, actual: 5.1, polarity: "down", weight: 35 },
      { id: "D-HRD3", parent: "K-L1a", name: "Training hours per FTE", unit: "h", target: 30, actual: 27, polarity: "up", weight: 25 }
    ]}
  ],
  employees: [
    { id: "E101", name: "Maya Chen", title: "Head of Sales & Marketing", dept: "SAL", manager: "Elena Rossi",
      kpis: [
        { parent: "D-SAL1", name: "Regional sales", unit: "$M", target: 85, actual: 81, polarity: "up", weight: 40 },
        { parent: "D-SAL2", name: "New accounts won", unit: "#", target: 240, actual: 251, polarity: "up", weight: 35 },
        { parent: "D-SAL3", name: "Account NPS", unit: "pts", target: 45, actual: 43, polarity: "up", weight: 25 }
      ],
      competencies: [ ["Strategic thinking", 4], ["Leading people", 4], ["Customer focus", 5], ["Collaboration", 3] ] },
    { id: "E214", name: "Jordan Alvarez", title: "Key Account Manager", dept: "SAL", manager: "Maya Chen",
      kpis: [
        { parent: "D-SAL1", name: "Sales on assigned accounts", unit: "$M", target: 12, actual: 12.9, polarity: "up", weight: 50 },
        { parent: "D-SAL2", name: "New logos signed", unit: "#", target: 18, actual: 15, polarity: "up", weight: 25 },
        { parent: "D-SAL3", name: "Portfolio NPS", unit: "pts", target: 50, actual: 52, polarity: "up", weight: 15 },
        { parent: "D-SAL4", name: "Training hours completed", unit: "h", target: 30, actual: 34, polarity: "up", weight: 10 }
      ],
      competencies: [ ["Negotiation", 4], ["Customer focus", 5], ["Product knowledge", 3], ["Collaboration", 4] ] },
    { id: "E331", name: "Lina Haddad", title: "Warehouse Supervisor", dept: "OPS", manager: "Daniel Okafor",
      kpis: [
        { parent: "D-OPS1", name: "On-time dispatch (site)", unit: "%", target: 96, actual: 97.4, polarity: "up", weight: 45 },
        { parent: "D-OPS2", name: "Picking cost per order", unit: "$", target: 6.5, actual: 6.9, polarity: "down", weight: 35 },
        { parent: "D-OPS3", name: "Scanner rollout milestones", unit: "#", target: 3, actual: 2, polarity: "up", weight: 20 }
      ],
      competencies: [ ["Process discipline", 5], ["Leading people", 3], ["Problem solving", 4], ["Safety", 5] ] },
    { id: "E452", name: "Ken Watanabe", title: "Service Team Lead", dept: "SVC", manager: "Priya Nair",
      kpis: [
        { parent: "D-SVC1", name: "Team first-contact resolution", unit: "%", target: 80, actual: 69, polarity: "up", weight: 50 },
        { parent: "D-SVC2", name: "Escalations per 1,000 tickets", unit: "#", target: 12, actual: 14, polarity: "down", weight: 25 },
        { parent: "D-SVC3", name: "Agents certified", unit: "%", target: 70, actual: 60, polarity: "up", weight: 25 }
      ],
      competencies: [ ["Coaching", 3], ["Customer focus", 4], ["Problem solving", 3], ["Collaboration", 4] ] },
    { id: "E508", name: "Aisha Bello", title: "Financial Analyst", dept: "FNC", manager: "Tom Becker",
      kpis: [
        { parent: "D-FNC1", name: "Forecast accuracy error", unit: "%", target: 3, actual: 2.4, polarity: "down", weight: 50 },
        { parent: "D-FNC2", name: "Cost reviews completed", unit: "#", target: 8, actual: 8, polarity: "up", weight: 25 },
        { parent: "D-FNC3", name: "Reports automated", unit: "#", target: 4, actual: 5, polarity: "up", weight: 25 }
      ],
      competencies: [ ["Analytical rigour", 5], ["Business partnering", 3], ["Digital tools", 4], ["Communication", 3] ] },
    { id: "E617", name: "Oskar Nilsson", title: "Learning Partner", dept: "HRD", manager: "Sara Lindqvist",
      kpis: [
        { parent: "D-HRD3", name: "Training hours delivered / FTE", unit: "h", target: 30, actual: 27, polarity: "up", weight: 50 },
        { parent: "D-HRD1", name: "Pulse survey participation", unit: "%", target: 85, actual: 88, polarity: "up", weight: 25 },
        { parent: "D-HRD2", name: "New-hire 6-month retention", unit: "%", target: 92, actual: 90, polarity: "up", weight: 25 }
      ],
      competencies: [ ["Facilitation", 5], ["Stakeholder management", 4], ["Digital tools", 3], ["Collaboration", 5] ] }
  ]
};
