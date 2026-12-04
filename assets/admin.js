/* PMS mockup – Manage page: add, edit and delete every level of the cascade.
   Changes are saved to localStorage and picked up by every other page. */
(function () {
  const A = window.PMSApp, D = A.D, { $, esc, pill, achievement, fmt, byId } = A;

  const UNITS = [["%", "%"], ["#", "Count (#)"], ["$", "$"], ["$M", "$ millions"], ["pts", "Points"], ["h", "Hours"]];
  const POL = [["up", "↑ Higher is better"], ["down", "↓ Lower is better"]];
  const FREQ = ["Weekly", "Monthly", "Quarterly", "Annual"].map((x) => [x, x]);
  const allK = (lvKey) => A.LV[lvKey].list().flatMap((o) => (o.kpis || []).map((k) => ({ ...k, _o: o })));
  const tag = (r) => `<span class="tag">${esc(r.id)}</span>`;
  const measure = [
    { k: "unit", label: "Unit", type: "select", options: () => UNITS },
    { k: "polarity", label: "Polarity", type: "select", options: () => POL },
    { k: "target", label: "Target", type: "number" },
    { k: "actual", label: "Actual (blank if not in yet)", type: "number" },
    { k: "weight", label: "Weight (%)", type: "number" },
    { k: "history", label: "Previous quarters' actuals, oldest first (for trends and charts)", type: "list", full: 1 }
  ];
  /* Strategy-map objectives for directorates and departments. */
  const allObjs = (lvKey) => A.LV[lvKey].list().flatMap((o) => (o.objectives || []).map((x) => ({ ...x, _o: o })));
  function nestedObjectives(lvKey, { title, one, ownerLabel, ownerPlural, parentLabel, parents, map }) {
    const owners = () => A.LV[lvKey].list(), rows = () => allObjs(lvKey);
    const where = (r) => { const o = byId(owners(), r._o.id); o.objectives = o.objectives || []; return o.objectives; };
    return {
      title, one, filterName: ownerPlural, filter: () => owners().map((o) => [o.id, o.name]), filterKey: (r) => r._o.id,
      rows,
      cols: [["ID", tag], [ownerLabel, (r) => `<a href="strategy-map.html?l=${map}&id=${encodeURIComponent(r._o.id)}">${esc(r._o.name)}</a>`], ["Objective", (r) => esc(r.name)], ["Perspective", (r) => A.persp(r.p)?.name || "–"],
        ["Contributes to", (r) => { const p = parents().find((x) => x.id === r.parent); return p ? `<span class="tag">${esc(p.id)}</span> ${esc(p.name)}` : '<span class="muted">not linked</span>'; }], ["Driven by", (r) => (r.drivers || []).join(", ") || "–"]],
      fields: [
        { k: "_owner", label: ownerLabel, type: "select", options: () => owners().map((o) => [o.id, o.name]) },
        { k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Objective", req: 1 },
        { k: "p", label: "Perspective", type: "select", options: () => D.perspectives.map((p) => [p.id, p.name]) },
        { k: "owner", label: "Owner", req: 1 },
        { k: "parent", label: parentLabel, type: "select", options: () => parents().map((x) => [x.id, `${x.id} · ${x._o ? x._o.name + ": " : ""}${x.name}`]) },
        { k: "drivers", label: "Driven by (cause → effect, same map)", type: "multi", options: (r) => rows().filter((o) => o._o.id === r._owner && o.id !== r.id).map((o) => [o.id, o.id + " " + o.name]) }
      ],
      blank: (f) => { const o = byId(owners(), f) || owners()[0]; return { _owner: o?.id, id: nextId((o?.id || "X") + "-O", rows()), name: "", p: D.perspectives[0].id, owner: o ? o.director || o.head : "", parent: parents()[0]?.id, drivers: [] }; },
      key: (r) => r.id,
      toForm: (r) => ({ ...r, _owner: r._o.id }),
      add: (v) => { const { _owner, ...o } = v; const t = byId(owners(), _owner); (t.objectives = t.objectives || []).push(o); },
      update: (r, v) => { const { _owner, ...o } = v, src = where(r), i = src.findIndex((x) => x.id === r.id); if (_owner === r._o.id) src[i] = o; else { src.splice(i, 1); const t = byId(owners(), _owner); (t.objectives = t.objectives || []).push({ ...o, drivers: [] }); } },
      deps: (r) => [...(r._o.kpis || []).filter((k) => k.obj === r.id).map((k) => `KPI “${k.name}”`), ...(lvKey === "director" ? allObjs("department").filter((o) => o.parent === r.id).map((o) => `${o._o.name} objective “${o.name}”`) : [])],
      remove: (r) => { const src = where(r); src.splice(src.findIndex((x) => x.id === r.id), 1); src.forEach((o) => (o.drivers = (o.drivers || []).filter((x) => x !== r.id))); }
    };
  }
  /* One factory for the KPI tabs of every level below corporate. */
  function nestedKpis(lvKey, { title, one, ownerLabel, ownerPlural, prefix, parentLevels, parentLabel, withObj }) {
    const lv = A.LV[lvKey], owners = () => lv.list(), rows = () => allK(lvKey);
    const parents = () => parentLevels.flatMap((p) => allK(p));
    const where = (r) => byId(owners(), r._o.id).kpis;
    return {
      title, one, filterName: ownerPlural, filter: () => owners().map((o) => [o.id, o.name]), filterKey: (r) => r._o.id,
      rows,
      cols: [["ID", tag], [ownerLabel, (r) => `<a href="${lv.page}?${lv.param}=${encodeURIComponent(r._o.id)}">${esc(r._o.name)}</a>`], ["KPI", (r) => esc(r.name)],
        ["Supports", (r) => { const p = A.findK(r.parent); return p ? `<span class="lvl-badge">${p.lv.short}</span> ${esc(p.k.name)}` : '<span class="muted">not linked</span>'; }],
        ["Target", (r) => fmt(r.target, r.unit), 1], ["Actual", (r) => fmt(r.actual, r.unit), 1], ["Weight", (r) => r.weight + "%", 1], ["Ach.", ach, 1]],
      fields: [
        { k: "_owner", label: ownerLabel, type: "select", options: () => owners().map((o) => [o.id, o.name]) },
        { k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "KPI name", req: 1 },
        { k: "parent", label: parentLabel, type: "select", options: () => parents().map((x) => [x.id, `${x.id} · ${x._o.name === D.company ? "Corporate" : x._o.name}: ${x.name}`]) },
        ...(withObj ? [{ k: "obj", label: "Measures objective (own strategy map)", type: "select", options: () => [["", "None"], ...allObjs(lvKey).map((o) => [o.id, `${o.id} · ${o._o.name}: ${o.name}`, o._o.id])] }] : []),
        ...measure
      ],
      validate: (v) => { if (!withObj || !v.obj) return ""; const o = allObjs(lvKey).find((x) => x.id === v.obj); return o && o._o.id !== v._owner ? `Objective ${v.obj} is on another ${ownerLabel.toLowerCase()}'s map.` : ""; },
      blank: (f) => ({ _owner: f || owners()[0]?.id, id: nextId(prefix, rows()), name: "", parent: parents()[0]?.id, obj: withObj ? ((byId(owners(), f || owners()[0]?.id) || {}).objectives || [])[0]?.id || "" : undefined, unit: "%", polarity: "up", target: 100, actual: 0, weight: 25, history: [] }),
      key: (r) => r.id,
      toForm: (r) => ({ ...r, _owner: r._o.id }),
      add: (v) => { const { _owner, ...k } = v; byId(owners(), _owner).kpis.push(k); },
      update: (r, v) => { const { _owner, ...k } = v, src = where(r), i = src.findIndex((x) => x.id === r.id); if (_owner === r._o.id) src[i] = k; else { src.splice(i, 1); byId(owners(), _owner).kpis.push(k); } },
      deps: (r) => A.childrenOf(r.id).map((x) => `${x.lv.short} KPI “${x.k.name}” (${x.ent.name})`),
      remove: (r) => { const src = where(r); src.splice(src.findIndex((x) => x.id === r.id), 1); }
    };
  }
  const ach = (r) => pill(achievement(r));
  const nextId = (prefix, list) => { let n = list.length + 1; while (list.some((x) => x.id === prefix + n)) n++; return prefix + n; };

  /* Each entity: how to list rows, which fields the form has, and how to save / delete / check dependents. */
  const ENT = {
    objectives: {
      title: "Corporate objectives", one: "corporate objective",
      rows: () => D.objectives,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["Objective", (r) => esc(r.name)], ["Perspective", (r) => A.persp(r.p)?.name || "–"], ["Owner", (r) => esc(r.owner)], ["Driven by", (r) => r.drivers.join(", ") || "–"]],
      fields: [
        { k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Objective", req: 1 },
        { k: "p", label: "Perspective", type: "select", options: () => D.perspectives.map((p) => [p.id, p.name]) },
        { k: "owner", label: "Owner", req: 1 },
        { k: "drivers", label: "Driven by (cause → effect)", type: "multi", options: (r) => D.objectives.filter((o) => o.id !== r.id).map((o) => [o.id, o.id + " " + o.name]) }
      ],
      blank: () => ({ id: nextId("O", D.objectives), name: "", p: D.perspectives[0].id, owner: "", drivers: [] }),
      key: (r) => r.id,
      add: (v) => D.objectives.push(v),
      update: (r, v) => Object.assign(byId(D.objectives, r.id), v),
      deps: (r) => [...D.kpis.filter((k) => k.obj === r.id).map((k) => "corporate KPI " + k.name), ...D.directorates.flatMap((x) => (x.objectives || []).filter((o) => o.parent === r.id).map((o) => `${x.name} objective “${o.name}”`))],
      remove: (r) => { D.objectives.splice(D.objectives.indexOf(byId(D.objectives, r.id)), 1); D.objectives.forEach((o) => (o.drivers = o.drivers.filter((x) => x !== r.id))); D.goals.forEach((g) => (g.objectives = g.objectives.filter((x) => x !== r.id))); }
    },
    kpis: {
      title: "Corporate KPIs", one: "corporate KPI",
      rows: () => D.kpis,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["KPI", (r) => esc(r.name)], ["Objective", (r) => r.obj], ["Target", (r) => fmt(r.target, r.unit), 1], ["Actual", (r) => fmt(r.actual, r.unit), 1], ["Weight", (r) => r.weight + "%", 1], ["Ach.", ach, 1]],
      fields: [
        { k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "KPI name", req: 1 },
        { k: "obj", label: "Objective", type: "select", options: () => D.objectives.map((o) => [o.id, o.id + " " + o.name]) },
        ...measure, { k: "freq", label: "Frequency", type: "select", options: () => FREQ }
      ],
      blank: () => ({ id: nextId("K-", D.kpis), name: "", obj: D.objectives[0]?.id, unit: "%", polarity: "up", target: 100, actual: 0, weight: 100, freq: "Monthly" }),
      key: (r) => r.id,
      add: (v) => D.kpis.push(v),
      update: (r, v) => Object.assign(byId(D.kpis, r.id), v),
      deps: (r) => A.childrenOf(r.id).map((x) => `${x.lv.short} KPI “${x.k.name}” (${x.ent.name})`),
      remove: (r) => D.kpis.splice(D.kpis.indexOf(byId(D.kpis, r.id)), 1)
    },
    directorates: {
      title: "Directorates", one: "directorate",
      rows: () => D.directorates,
      cols: [["ID", tag], ["Directorate", (r) => `<a href="directors.html?d=${encodeURIComponent(r.id)}">${esc(r.name)}</a>`], ["Director", (r) => esc(r.director)], ["Title", (r) => esc(r.title || "")], ["Departments", (r) => D.departments.filter((d) => d.directorate === r.id).length, 1], ["KPIs", (r) => r.kpis.length, 1]],
      fields: [{ k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Directorate name", req: 1 }, { k: "director", label: "Director", req: 1 }, { k: "title", label: "Director's job title", req: 1 }],
      blank: () => ({ id: nextId("DIR", D.directorates), name: "", director: "", title: "Director" }),
      key: (r) => r.id,
      add: (v) => D.directorates.push({ ...v, kpis: [] }),
      update: (r, v) => Object.assign(byId(D.directorates, r.id), v),
      deps: (r) => [...r.kpis.map((k) => "director KPI " + k.name), ...D.departments.filter((d) => d.directorate === r.id).map((d) => "department " + d.name)],
      remove: (r) => D.directorates.splice(D.directorates.indexOf(byId(D.directorates, r.id)), 1)
    },
    departments: {
      title: "Departments / divisions", one: "department",
      rows: () => D.departments,
      cols: [["ID", tag], ["Department / division", (r) => `<a href="departments.html?d=${encodeURIComponent(r.id)}">${esc(r.name)}</a>`], ["Directorate", (r) => esc(byId(D.directorates, r.directorate)?.name || "–")], ["Head", (r) => esc(r.head)], ["Units", (r) => D.units.filter((u) => u.dept === r.id).length, 1], ["KPIs", (r) => r.kpis.length, 1]],
      fields: [{ k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Department / division name", req: 1 }, { k: "directorate", label: "Directorate", type: "select", options: () => D.directorates.map((x) => [x.id, x.name]) }, { k: "head", label: "Head of department", req: 1 }],
      blank: () => ({ id: nextId("D", D.departments), name: "", directorate: D.directorates[0]?.id, head: "" }),
      key: (r) => r.id,
      add: (v) => D.departments.push({ ...v, kpis: [] }),
      update: (r, v) => Object.assign(byId(D.departments, r.id), v),
      deps: (r) => [...r.kpis.map((k) => "department KPI " + k.name), ...D.units.filter((u) => u.dept === r.id).map((u) => "unit " + u.name), ...D.employees.filter((e) => e.dept === r.id).map((e) => "person " + e.name)],
      remove: (r) => D.departments.splice(D.departments.indexOf(byId(D.departments, r.id)), 1)
    },
    units: {
      title: "Units", one: "unit",
      rows: () => D.units,
      cols: [["ID", tag], ["Unit", (r) => `<a href="units.html?u=${encodeURIComponent(r.id)}">${esc(r.name)}</a>`], ["Department", (r) => esc(byId(D.departments, r.dept)?.name || "–")], ["Unit head", (r) => esc(r.head)], ["People", (r) => D.employees.filter((e) => e.orgUnit === r.id).length, 1], ["KPIs", (r) => r.kpis.length, 1]],
      fields: [{ k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Unit name", req: 1 }, { k: "dept", label: "Department / division", type: "select", options: () => D.departments.map((d) => [d.id, d.name]) }, { k: "head", label: "Unit head", req: 1 }],
      blank: () => ({ id: nextId("U-", D.units), name: "", dept: D.departments[0]?.id, head: "" }),
      key: (r) => r.id,
      add: (v) => D.units.push({ ...v, kpis: [] }),
      update: (r, v) => Object.assign(byId(D.units, r.id), v),
      deps: (r) => [...r.kpis.map((k) => "unit KPI " + k.name), ...D.employees.filter((e) => e.orgUnit === r.id).map((e) => "person " + e.name)],
      remove: (r) => D.units.splice(D.units.indexOf(byId(D.units, r.id)), 1)
    },
    people: {
      title: "People", one: "person",
      rows: () => D.employees,
      cols: [["ID", tag], ["Name", (r) => `<a href="individual.html?e=${encodeURIComponent(r.id)}">${esc(r.name)}</a>`], ["Role", (r) => esc(r.title)], ["Department", (r) => esc(byId(D.departments, r.dept)?.name || "–")], ["Unit", (r) => esc(byId(D.units, r.orgUnit)?.name || "–")], ["Reports to", (r) => esc(r.manager)], ["KPIs", (r) => r.kpis.length, 1]],
      fields: [
        { k: "id", label: "Employee ID", req: 1, idField: 1 }, { k: "name", label: "Full name", req: 1 }, { k: "title", label: "Job title", req: 1 },
        { k: "dept", label: "Department / division", type: "select", options: () => D.departments.map((d) => [d.id, d.name]) },
        { k: "orgUnit", label: "Unit", type: "select", options: () => [["", "None (reports to the department)"], ...D.units.map((u) => [u.id, `${u.name} (${byId(D.departments, u.dept)?.name || ""})`])] },
        { k: "manager", label: "Reports to", req: 1, list: () => [D.ceo.name, ...D.directorates.map((x) => x.director), ...D.departments.map((d) => d.head), ...D.units.map((u) => u.head), ...D.employees.map((e) => e.name)] }
      ],
      blank: () => ({ id: nextId("E", D.employees), name: "", title: "", dept: D.departments[0]?.id, orgUnit: "", manager: "" }),
      key: (r) => r.id,
      add: (v) => D.employees.push({ ...v, kpis: [], competencies: [["Collaboration", 3], ["Customer focus", 3], ["Problem solving", 3]] }),
      update: (r, v) => Object.assign(byId(D.employees, r.id), v),
      deps: (r) => r.kpis.map((k) => "individual KPI " + k.name),
      remove: (r) => D.employees.splice(D.employees.indexOf(byId(D.employees, r.id)), 1),
      validate: (v) => { const u = byId(D.units, v.orgUnit); return u && u.dept !== v.dept ? `${u.name} belongs to another department.` : ""; }
    },
    dirKpis: nestedKpis("director", { title: "Director KPIs", one: "director KPI", ownerLabel: "Directorate", ownerPlural: "directorates", prefix: "DK-", parentLevels: ["corporate"], parentLabel: "Supports corporate KPI", withObj: 1 }),
    deptKpis: nestedKpis("department", { title: "Department / division KPIs", one: "department KPI", ownerLabel: "Department", ownerPlural: "departments", prefix: "D-", parentLevels: ["director"], parentLabel: "Supports director KPI", withObj: 1 }),
    dirObjs: nestedObjectives("director", { title: "Director objectives", one: "director objective", ownerLabel: "Directorate", ownerPlural: "directorates", parentLabel: "Contributes to corporate objective", parents: () => D.objectives, map: "director" }),
    deptObjs: nestedObjectives("department", { title: "Department objectives", one: "department objective", ownerLabel: "Department", ownerPlural: "departments", parentLabel: "Contributes to director objective", parents: () => allObjs("director"), map: "department" }),
    unitKpis: nestedKpis("unit", { title: "Unit KPIs", one: "unit KPI", ownerLabel: "Unit", ownerPlural: "units", prefix: "UK-", parentLevels: ["department"], parentLabel: "Supports department KPI" }),
    indKpis: nestedKpis("individual", { title: "Individual KPIs", one: "individual KPI", ownerLabel: "Person", ownerPlural: "people", prefix: "I-", parentLevels: ["unit", "department"], parentLabel: "Supports unit or department KPI" })
  };
  const quarters = () => { const o = []; for (let y = D.plan.start; y <= D.plan.end; y++) for (let q = 1; q <= 4; q++) o.push([`${y}-Q${q}`, `${y} Q${q}`]); return o; };
  /* Financial years: scorecards, strategy maps and the organisation are kept per year. */
  const STATUSES = ["Planning", "Active", "Closed"].map((x) => [x, x]);
  const yearKpis = (id) => A.withYear(id, () => A.allKpis().length) ?? 0;
  const yearScore = (id) => A.withYear(id, () => A.orgScore());
  Object.assign(ENT, {
    years: {
      title: "Financial years", one: "financial year",
      rows: () => D.years,
      cols: [["Year", (r) => `<b>${esc(r.id)}</b>${r.id === D.year ? '<span class="yr-viewing">● viewing</span>' : ""}`], ["Status", (r) => `<span class="yr-status yr-${r.status.toLowerCase()}">${r.status}</span>`],
        ["Runs", (r) => `${esc(r.start)} → ${esc(r.end)}`], ["Current quarter", (r) => esc(r.quarter)], ["KPIs", (r) => yearKpis(r.id), 1], ["Org score", (r) => pill(yearScore(r.id)), 1]],
      fields: [
        { k: "id", label: "Year name (e.g. FY2028)", req: 1, idField: 1 },
        { k: "status", label: "Status", type: "select", options: () => STATUSES },
        { k: "start", label: "Starts (YYYY-MM-DD)", req: 1 }, { k: "end", label: "Ends (YYYY-MM-DD)", req: 1 },
        { k: "quarter", label: "Current quarter", type: "select", options: () => ["Q1", "Q2", "Q3", "Q4"].map((q) => [q, q]) },
        { k: "copyFrom", label: "Start from", type: "select", addOnly: 1, options: () => [...D.years.map((y) => [y.id, `Copy ${y.id}: organisation, objectives, KPIs and targets`]), ["", "Organisation only (no objectives or KPIs yet)"]] },
        { k: "uplift", label: "Change copied targets by (%)", type: "number", addOnly: 1 }
      ],
      blank: () => { const last = D.years[D.years.length - 1], y = Number((last?.id.match(/\d{4}/) || [new Date().getFullYear()])[0]) + 1; return { id: "FY" + y, status: "Planning", start: `${y}-01-01`, end: `${y}-12-31`, quarter: "Q1", copyFrom: (A.activeYear() || last).id, uplift: 5 }; },
      key: (r) => r.id,
      validate: (v, row) => {
        if (!/\d{4}/.test(v.id)) return "The year name needs a 4-digit year, e.g. FY2028.";
        const d = /^\d{4}-\d{2}-\d{2}$/; if (!d.test(v.start) || !d.test(v.end)) return "Use dates like 2028-01-01.";
        if (v.end <= v.start) return "The year must end after it starts.";
        const clash = D.years.find((y) => y.id !== (row && row.id) && v.start <= y.end && v.end >= y.start); if (clash) return `These dates overlap ${clash.id}.`;
        if (row && row.status === "Active" && v.status !== "Active") return "One year must stay active. Make another year active instead.";
        return "";
      },
      add: (v) => {
        const { copyFrom, uplift, ...y } = v;
        let snap;
        if (copyFrom) snap = A.rollYear(A.yearSnapshot(copyFrom), uplift || 0);
        else { snap = A.yearSnapshot(D.year); snap.objectives = []; snap.kpis = []; ["directorates", "departments", "units", "employees"].forEach((g) => snap[g].forEach((o) => { o.kpis = []; if (o.objectives) o.objectives = []; })); }
        (D.yearData = D.yearData || {})[y.id] = snap;
        D.years.push(y); D.years.sort((a, b) => a.start.localeCompare(b.start));
        makeActive(y);
      },
      update: (r, v) => { Object.assign(byId(D.years, r.id), v); makeActive(byId(D.years, r.id)); A.syncPeriod(); },
      depsIntro: (l) => `${l} can't be deleted while:`,
      deps: (r) => [...(r.status === "Active" ? ["It's the active year. Make another year active first."] : []), ...(r.id === D.year ? ["You're viewing it. Switch to another year first."] : [])],
      remove: (r) => { D.years.splice(D.years.indexOf(byId(D.years, r.id)), 1); delete D.yearData[r.id]; },
      rowActions: (r) => `${r.id === D.year ? "" : `<button class="icon-btn" data-yview="${esc(r.id)}" title="Show this year on every page">👁 View</button>`}${r.status === "Active" ? "" : `<button class="icon-btn" data-yactive="${esc(r.id)}" title="Make this the active year">★ Make active</button>`}<button class="icon-btn" data-yroll="${esc(r.id)}" title="Start a new year from this one">⤳ Roll over</button>`,
      note: () => `Each financial year keeps its own scorecards, strategy maps and organisation. The strategic plan spans all years. Only one year is <b>Active</b>. <b>Planning</b> years hold next year's targets, and <b>Closed</b> years are read-only. Use the year picker at the top right to view any year.`
    },
    plan: {
      title: "Plan statement", one: "plan statement", noAdd: 1, noDelete: 1,
      rows: () => [{ id: "PLAN", ...D.plan, vision: D.vision }],
      cols: [["Plan", (r) => `<b>${esc(r.title)}</b><div class="muted small">${r.start}–${r.end} · ${esc(r.approved || "")}</div>`], ["Vision", (r) => esc(r.vision)], ["Mission", (r) => esc(r.mission)]],
      fields: [
        { k: "title", label: "Plan title", req: 1 }, { k: "approved", label: "Approval note" },
        { k: "start", label: "Start year", type: "number" }, { k: "end", label: "End year", type: "number" },
        { k: "vision", label: "Vision", type: "textarea", req: 1 }, { k: "mission", label: "Mission", type: "textarea", req: 1 }
      ],
      key: (r) => r.id,
      update: (r, v) => { const { vision, ...rest } = v; Object.assign(D.plan, rest); D.vision = vision; },
      validate: (v) => (v.end < v.start ? "End year must be after start year." : v.end - v.start > 9 ? "Keep the plan to 10 years or less." : "")
    },
    values: {
      title: "Values", one: "value",
      rows: () => D.values,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["Value", (r) => `<b>${esc(r.name)}</b>`], ["What it means", (r) => esc(r.desc)]],
      fields: [{ k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Value", req: 1 }, { k: "desc", label: "What it means", type: "textarea" }],
      blank: () => ({ id: nextId("V", D.values), name: "", desc: "" }),
      key: (r) => r.id, add: (v) => D.values.push(v), update: (r, v) => Object.assign(byId(D.values, r.id), v), deps: () => [],
      remove: (r) => D.values.splice(D.values.indexOf(byId(D.values, r.id)), 1)
    },
    themes: {
      title: "Strategic themes", one: "theme",
      rows: () => D.themes,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["Theme", (r) => `<b>${esc(r.name)}</b>`], ["Description", (r) => esc(r.desc)], ["Goals", (r) => D.goals.filter((g) => g.theme === r.id).length, 1]],
      fields: [{ k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Theme", req: 1 }, { k: "desc", label: "Description", type: "textarea" }],
      blank: () => ({ id: nextId("T", D.themes), name: "", desc: "" }),
      key: (r) => r.id, add: (v) => D.themes.push(v), update: (r, v) => Object.assign(byId(D.themes, r.id), v),
      deps: (r) => D.goals.filter((g) => g.theme === r.id).map((g) => "goal " + g.name),
      remove: (r) => D.themes.splice(D.themes.indexOf(byId(D.themes, r.id)), 1)
    },
    goals: {
      title: "Strategic goals", one: "goal",
      rows: () => D.goals,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["Goal", (r) => esc(r.name)], ["Theme", (r) => esc(byId(D.themes, r.theme)?.name || "–")], ["Target", (r) => `${esc(r.target)} by ${r.year}`], ["Owner", (r) => esc(r.owner)], ["Objectives", (r) => r.objectives.join(", ") || "–"]],
      fields: [
        { k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Goal", req: 1 },
        { k: "theme", label: "Theme", type: "select", options: () => D.themes.map((t) => [t.id, t.name]) },
        { k: "owner", label: "Owner", req: 1 }, { k: "target", label: "Target", req: 1 }, { k: "year", label: "By year", type: "number" },
        { k: "objectives", label: "Delivered through strategy map objectives", type: "multi", options: () => D.objectives.map((o) => [o.id, o.id + " " + o.name]) }
      ],
      blank: () => ({ id: nextId("G", D.goals), name: "", theme: D.themes[0]?.id, owner: "", target: "", year: D.plan.end, objectives: [] }),
      key: (r) => r.id, add: (v) => D.goals.push(v), update: (r, v) => Object.assign(byId(D.goals, r.id), v),
      deps: (r) => D.initiatives.filter((i) => i.goal === r.id).map((i) => "initiative " + i.name),
      remove: (r) => D.goals.splice(D.goals.indexOf(byId(D.goals, r.id)), 1)
    },
    initiatives: {
      title: "Strategic initiatives", one: "initiative",
      rows: () => D.initiatives,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["Initiative", (r) => esc(r.name)], ["Goal", (r) => r.goal], ["Owner", (r) => esc(r.owner)], ["When", (r) => `${r.start.replace("-", " ")} → ${r.end.replace("-", " ")}`], ["Budget", (r) => "$" + Number(r.budget).toFixed(1) + "M", 1], ["Done", (r) => r.progress + "%", 1]],
      fields: [
        { k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Initiative", req: 1 },
        { k: "goal", label: "Goal", type: "select", options: () => D.goals.map((g) => [g.id, g.id + " " + g.name]) },
        { k: "owner", label: "Owner", req: 1, list: () => [...D.departments.map((d) => d.head), ...D.employees.map((e) => e.name)] },
        { k: "start", label: "Start", type: "select", options: quarters }, { k: "end", label: "End", type: "select", options: quarters },
        { k: "budget", label: "Budget ($M)", type: "number" }, { k: "progress", label: "Progress (%)", type: "number" }
      ],
      blank: () => ({ id: nextId("SI", D.initiatives), name: "", goal: D.goals[0]?.id, owner: "", start: `${D.plan.start}-Q1`, end: `${D.plan.start}-Q4`, budget: 0, progress: 0 }),
      key: (r) => r.id, add: (v) => D.initiatives.push(v), update: (r, v) => Object.assign(byId(D.initiatives, r.id), v), deps: () => [],
      remove: (r) => D.initiatives.splice(D.initiatives.indexOf(byId(D.initiatives, r.id)), 1),
      validate: (v) => (A.qIndex(v.end) < A.qIndex(v.start) ? "End must be after start." : v.progress < 0 || v.progress > 100 ? "Progress must be 0–100." : "")
    }
  });
  /* When a year becomes Active, the previous active year is closed. */
  let lastNote = "";
  function makeActive(y) {
    lastNote = "";
    if (y.status !== "Active") return;
    D.years.forEach((o) => { if (o !== y && o.status === "Active") { o.status = "Closed"; lastNote = ` ${o.id} is now closed.`; } });
  }
  /* Tabs whose data belongs to a financial year (locked when that year is closed). */
  const KPI_LEVEL = { kpis: "corporate", dirKpis: "director", deptKpis: "department", unitKpis: "unit", indKpis: "individual" };
  const YEAR_TABS = ["objectives", "dirObjs", "deptObjs", "directorates", "departments", "units", "people", "kpis", "dirKpis", "deptKpis", "unitKpis", "indKpis"];
  const locked = (t) => YEAR_TABS.includes(t) && A.viewYear()?.status === "Closed";

  const TAB_GROUPS = [
    ["Setup", "◷", [["years", "Financial years"]]],
    ["Strategy", "◎", [["plan", "Plan statement"], ["values", "Values"], ["themes", "Themes"], ["goals", "Goals"], ["initiatives", "Initiatives"]]],
    ["Strategy maps", "◇", [["objectives", "Corporate", 1], ["dirObjs", "Director", 2], ["deptObjs", "Department", 3]]],
    ["Organisation", "▦", [["directorates", "Directorates"], ["departments", "Departments"], ["units", "Units"], ["people", "People"]]],
    ["Scorecard KPIs", "▤", [["kpis", "Corporate", 1], ["dirKpis", "Director", 2], ["deptKpis", "Department", 3], ["unitKpis", "Unit", 4], ["indKpis", "Individual", 5]]]
  ];
  const groupOf = (k) => TAB_GROUPS.find(([, , tabs]) => tabs.some(([t]) => t === k));
  /* Left menu state: one group open at a time (accordion), and the whole menu can fold to an icon rail. */
  const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) { return null; } };
  let openGroup = null; /* null = follow the group of the open tab */
  let rail = pref("pms-manage-rail") === "1";

  let tab = ENT[A.qs("t")] ? A.qs("t") : "plan";
  let filter = A.qs("f") || "";
  let query = "";

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 2200);
  }
  /* Year changes touch every page, so save and reload with the message shown after. */
  function reloadWith(msg) { if (!A.save()) msg += " (could not save: browser storage is off)"; location.href = `manage.html?t=${tab}&msg=${encodeURIComponent(msg)}`; }
  function commit(msg) { if (!A.save()) msg += " (could not save: browser storage is off)"; toast(msg); draw(); }

  function draw() {
    const E = ENT[tab];
    let rows = E.rows();
    if (E.filter && filter) rows = rows.filter((r) => E.filterKey(r) === filter);
    if (query) rows = rows.filter((r) => JSON.stringify(r, (k, v) => (k.startsWith("_") ? undefined : v)).toLowerCase().includes(query));
    const [gName] = groupOf(tab), cnt = (k) => ENT[k].rows().length;
    const label = (t) => groupOf(t)[2].find(([k]) => k === t)[1];
    const og = openGroup === null ? gName : openGroup;
    document.body.classList.toggle("mg-rail", rail);
    $("#tabs").innerHTML = `<div class="mg-nav-in">
      <div class="mg-top"><span class="mg-top-t">Manage</span><button class="mg-fold" id="fold" title="${rail ? "Expand menu" : "Collapse menu"}" aria-label="${rail ? "Expand menu" : "Collapse menu"}" aria-expanded="${!rail}">${rail ? "»" : "«"}</button></div>
      ${TAB_GROUPS.map(([g, icon, tabs]) => {
        const open = !rail && g === og, here = g === gName;
        return `<div class="mg-group ${open ? "open" : ""} ${here ? "here" : ""}">
        <button class="mg-head" data-g="${g}" aria-expanded="${open}" title="${g}"><span class="mg-ico">${icon}</span><span class="mg-gname">${g}</span><span class="mg-total">${tabs.reduce((a, [k]) => a + cnt(k), 0)}</span><span class="mg-caret" aria-hidden="true">›</span></button>
        <div class="mg-items">${tabs.map(([k, l, n]) => `<button class="tab ${k === tab ? "active" : ""}" data-t="${k}" ${k === tab ? 'aria-current="page"' : ""}>${n ? `<span class="mg-lvl">${n}</span>` : ""}<span class="mg-lbl">${l}</span><span class="count">${cnt(k)}</span></button>`).join("")}</div></div>`;
      }).join("")}
      </div>`;
    $("#tabSel").innerHTML = TAB_GROUPS.map(([g, , tabs]) => `<optgroup label="${g}">${tabs.map(([k, l, n]) => `<option value="${k}" ${k === tab ? "selected" : ""}>${n ? n + " · " : ""}${l} (${cnt(k)})</option>`).join("")}</optgroup>`).join("");
    $("#crumb").innerHTML = `<span class="muted">${gName}</span> <span class="muted">›</span> <b>${label(tab)}</b>`;
    $("#mgTitle").textContent = E.title;
    $("#mgSub").textContent = rows.length === cnt(tab) ? `${cnt(tab)} in total` : `Showing ${rows.length} of ${cnt(tab)}`;
    $("#tools").innerHTML = `
      ${E.filter ? `<select id="flt"><option value="">All ${E.filterName || ""}</option>${E.filter().map(([v, l]) => `<option value="${v}" ${v === filter ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>` : ""}
      <input id="q" placeholder="Search ${E.title.toLowerCase()}…" value="${esc(query)}">
      ${KPI_LEVEL[tab] ? `<span class="xl-tools"><details class="xl-menu"><summary class="btn ghost">⬇ Excel template ▾</summary><div class="xl-pop">
          <button data-tpl="level-year">${esc(A.LV[KPI_LEVEL[tab]].name)} KPIs · ${esc(D.year)}</button>
          <button data-tpl="level-all">${esc(A.LV[KPI_LEVEL[tab]].name)} KPIs · all years</button>
          <button data-tpl="all-year">All five levels · ${esc(D.year)}</button>
          <button data-tpl="all-all">All five levels · all years</button>
          <p class="muted small">Targets, weights and Q1–Q4 actuals for each scorecard KPI. Fill it in, then use Import.</p></div></details>
        <label class="btn ghost" style="cursor:pointer" title="Import a filled-in KPI template">⬆ Import KPI data<input type="file" id="kimp" accept=".xlsx,.xls" hidden></label></span>` : ""}
      ${E.noAdd || locked(tab) ? "" : `<button class="btn" id="add" style="margin-left:auto">+ Add ${E.one}</button>`}`;
    const vy = A.viewYear();
    $("#note").innerHTML = (locked(tab) ? `<span class="lock-note">🔒 <span>${esc(vy.id)} is closed, so its ${esc(E.title)} are read-only.</span><button class="btn ghost sm" id="reopen">Reopen ${esc(vy.id)} for editing</button></span>`
      : YEAR_TABS.includes(tab) && vy ? `<span class="muted">Showing ${esc(vy.id)} (${vy.status.toLowerCase()}). Change the year at the top right.</span> ` : "") + (E.note ? E.note() : "");
    $("#list").innerHTML = `<table><thead><tr>${E.cols.map(([h, , n]) => `<th class="${n ? "num" : ""}">${h}</th>`).join("")}<th class="num">Actions</th></tr></thead><tbody>
      ${rows.map((r) => `<tr>${E.cols.map(([, f, n]) => `<td class="${n ? "num" : ""}">${f(r)}</td>`).join("")}
        <td class="num"><div class="row-actions">${E.rowActions ? E.rowActions(r) : ""}${locked(tab) ? '<span class="muted small">Read-only</span>' : `<button class="icon-btn" data-edit="${esc(E.key(r))}" title="Edit">✎ Edit</button>${E.noDelete ? "" : `<button class="icon-btn danger" data-del="${esc(E.key(r))}" title="Delete">🗑 Delete</button>`}`}</div></td></tr>`).join("") || `<tr><td colspan="${E.cols.length + 1}" class="muted">Nothing here yet. Use “+ Add ${E.one}”.</td></tr>`}
      </tbody></table>`;
    const go = (t) => { tab = t; filter = ""; query = ""; openGroup = null; history.replaceState(null, "", "?t=" + tab); draw(); };
    document.querySelectorAll(".tab").forEach((b) => (b.onclick = () => go(b.dataset.t)));
    $("#tabSel").onchange = (e) => go(e.target.value);
    document.querySelectorAll(".mg-head").forEach((b) => (b.onclick = () => {
      const g = b.dataset.g;
      if (rail) { rail = false; pref("pms-manage-rail", "0"); openGroup = g; } /* a rail icon opens the menu on that group */
      else openGroup = g === og ? "" : g; /* accordion: open this one, or fold it if it's already open */
      draw();
    }));
    $("#fold").onclick = () => { rail = !rail; pref("pms-manage-rail", rail ? "1" : "0"); draw(); };
    if ($("#add")) $("#add").onclick = () => openForm(null);
    /* Scorecard KPI template (download) and import, on each KPI level. */
    document.querySelectorAll("[data-tpl]").forEach((b) => (b.onclick = () => {
      const X = window.PMSExcel; if (!X || !X.ready()) return toast("The Excel library didn't load.");
      const [lv, yr] = b.dataset.tpl.split("-");
      const what = X.downloadTemplate({ level: lv === "level" ? KPI_LEVEL[tab] : null, year: yr === "year" ? D.year : null });
      b.closest("details").open = false; toast(`Template downloaded: ${what}.`);
    }));
    if ($("#kimp")) $("#kimp").onchange = async (e) => {
      const X = window.PMSExcel, file = e.target.files[0]; e.target.value = "";
      if (!file || !X || !X.ready()) return;
      try { const r = await X.read(file); if (!r.hasKpiSheet) throw new Error("This file has no “KPI data” sheet. Download the template from this page."); importReview(file.name, { ...r, restore: null }); }
      catch (err) { toast(err.message || "That file couldn't be read as Excel."); }
    };
    $("#q").oninput = (e) => { query = e.target.value.toLowerCase(); const pos = e.target.selectionStart; draw(); $("#q").focus(); $("#q").setSelectionRange(pos, pos); };
    if ($("#flt")) $("#flt").onchange = (e) => { filter = e.target.value; draw(); };
    const find = (key) => E.rows().find((r) => E.key(r) === key);
    document.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => openForm(find(b.dataset.edit))));
    document.querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => askDelete(find(b.dataset.del))));
    document.querySelectorAll("[data-yview]").forEach((b) => (b.onclick = () => { A.showYear(b.dataset.yview); location.reload(); }));
    document.querySelectorAll("[data-yactive]").forEach((b) => (b.onclick = () => { const y = byId(D.years, b.dataset.yactive); y.status = "Active"; makeActive(y); A.showYear(y.id); reloadWith(`${y.id} is now the active year.${lastNote}`); }));
    document.querySelectorAll("[data-yroll]").forEach((b) => (b.onclick = () => { openForm(null, "years"); $("#f_copyFrom").value = b.dataset.yroll; }));
    if ($("#reopen")) $("#reopen").onclick = () => { vy.status = "Planning"; reloadWith(`${vy.id} is reopened for editing (status: Planning).`); };
  }

  function field(f, v, rec, editing) {
    const id = "f_" + f.k, req = f.req ? "required" : "";
    if (f.type === "select") return `<label>${f.label}<select id="${id}">${f.options(rec).map(([o, l, own]) => `<option value="${esc(o)}" ${own ? `data-owner="${esc(own)}"` : ""} ${o === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
    if (f.type === "list") return `<label class="full">${f.label}<input id="${id}" type="text" placeholder="e.g. 100, 103, 101, 108" value="${esc((v || []).join(", "))}"></label>`;
    if (f.type === "textarea") return `<label class="full">${f.label}<textarea id="${id}" rows="3" ${req}>${esc(v ?? "")}</textarea></label>`;
    if (f.type === "multi") return `<fieldset class="full"><legend>${f.label}</legend><div class="checks">${f.options(rec).map(([o, l]) => `<label class="check"><input type="checkbox" name="${id}" value="${esc(o)}" ${(v || []).includes(o) ? "checked" : ""}> ${esc(l)}</label>`).join("") || '<span class="muted small">No other objectives</span>'}</div></fieldset>`;
    const list = f.list ? `<datalist id="${id}_l">${[...new Set(f.list())].map((x) => `<option value="${esc(x)}">`).join("")}</datalist>` : "";
    const ro = f.idField && editing ? "readonly title=\"IDs can't be changed because other levels link to them\"" : "";
    return `<label>${f.label}<input id="${id}" type="${f.type === "number" ? "number" : "text"}" step="any" value="${esc(v ?? "")}" ${req} ${ro} ${f.list ? `list="${id}_l"` : ""}>${list}</label>`;
  }

  function openForm(row, ent = tab) {
    const E = ENT[ent], editing = !!row;
    const rec = row ? (E.toForm ? E.toForm(row) : row) : E.blank(filter);
    const dlg = $("#dlg");
    dlg.innerHTML = `<form method="dialog" id="frm"><h2>${editing ? "Edit" : "Add"} ${E.one}</h2>
      <div class="form-grid">${E.fields.filter((f) => !(f.addOnly && editing)).map((f) => field(f, rec[f.k], rec, editing)).join("")}</div>
      <p class="form-err" id="err"></p>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn ghost" id="cancel">Cancel</button><button class="btn" type="submit">${editing ? "Save changes" : "Add " + E.one}</button></div></form>`;
    dlg.showModal();
    $("#cancel").onclick = () => dlg.close();
    /* Keep the objective list in step with the chosen owner (only that owner's strategy-map objectives). */
    if ($("#f__owner") && $("#f_obj")) {
      const sync = (keep) => { const own = $("#f__owner").value, sel = $("#f_obj"); let ok = false;
        [...sel.options].forEach((op) => { const show = !op.dataset.owner || op.dataset.owner === own; op.hidden = !show; if (show && op.value === sel.value) ok = true; });
        if (!keep || !ok) sel.value = ([...sel.options].find((op) => op.dataset.owner === own) || sel.options[0]).value; };
      $("#f__owner").addEventListener("change", () => sync(false)); sync(true);
    }
    $("#frm").onsubmit = (ev) => {
      ev.preventDefault();
      const v = {};
      const FF = E.fields.filter((f) => !(f.addOnly && editing));
      FF.forEach((f) => {
        if (f.type === "multi") v[f.k] = [...document.querySelectorAll(`[name="f_${f.k}"]:checked`)].map((c) => c.value);
        else if (f.type === "list") { const raw = $("#f_" + f.k).value.trim(); v[f.k] = raw ? raw.split(/[,;\s]+/).filter(Boolean).map(Number) : []; }
        else { const raw = $("#f_" + f.k).value.trim(); v[f.k] = f.type === "number" ? (raw === "" && f.k === "actual" ? null : Number(raw)) : raw; }
      });
      if (!editing && v.id !== undefined && E.rows().some((r) => r.id === v.id)) { $("#err").textContent = `ID ${v.id} is already used.`; return; }
      if (FF.some((f) => f.type === "list" && v[f.k].some(isNaN))) { $("#err").textContent = "History must be numbers separated by commas."; return; }
      if (FF.some((f) => f.type === "number" && v[f.k] !== null && isNaN(v[f.k]))) { $("#err").textContent = "Target, actual and weight must be numbers."; return; }
      const bad = E.validate && E.validate(v, row); if (bad) { $("#err").textContent = bad; return; }
      if (v.target === 0 && v.polarity === "up") { $("#err").textContent = "Target can't be 0."; return; }
      if (v.actual === 0 && v.polarity === "down") { $("#err").textContent = "For lower-is-better KPIs, actual can't be 0."; return; }
      editing ? E.update(row, v) : E.add(v);
      dlg.close();
      const nm = v.name || v.title || v.id, msg = `${editing ? "Updated" : "Added"} ${E.one}${nm ? ` “${nm}”` : ""}.`;
      if (ent === "years") reloadWith(msg + lastNote); else commit(msg);
    };
  }

  /* Excel import: show what will change (and what can't be applied) before saving anything. */
  function replaceData(src) { Object.keys(D).forEach((k) => delete D[k]); Object.assign(D, A.clone(src)); }
  function importReview(fileName, { restore, rows, hasKpiSheet }) {
    const X = window.PMSExcel, backup = restore ? A.clone(D) : null;
    if (restore) replaceData(restore);
    const p = X.plan(rows);
    if (restore) replaceData(backup);
    const dlg = $("#dlg"), MAX = 60, n = p.changes.length;
    const qMoves = Object.entries(p.quarters).map(([y, q]) => `${y} moves on to ${q}`);
    dlg.innerHTML = `<h2>Import “${esc(fileName)}”</h2>
      ${restore ? `<p class="lock-note">This is a full PMS export. Importing it <b>replaces all data</b> in this browser with the file's contents (${restore.years ? restore.years.length + " financial years" : "1 year"}), then applies any KPI changes below.</p>` : ""}
      <div class="imp-stats"><div><b>${p.rows}</b><span>KPI rows read</span></div><div class="good"><b>${n}</b><span>will change</span></div><div><b>${p.unchanged}</b><span>unchanged</span></div><div class="${p.errors.length ? "bad" : ""}"><b>${p.errors.length}</b><span>can't be imported</span></div></div>
      ${qMoves.length ? `<p class="small">Results now reach a later quarter: ${esc(qMoves.join(", "))}.</p>` : ""}
      ${n ? `<h3>Changes</h3><div class="imp-list"><table><thead><tr><th>Year</th><th>KPI</th><th>Change</th></tr></thead><tbody>${p.changes.slice(0, MAX).map((c) => `<tr><td>${esc(c.year)}</td><td><span class="tag">${esc(c.kpi)}</span> ${esc(c.name)}<div class="muted small">${esc(c.level)} · ${esc(c.owner)}</div></td><td class="small">${c.diffs.map(esc).join("<br>")}</td></tr>`).join("")}</tbody></table>${n > MAX ? `<p class="muted small">…and ${n - MAX} more.</p>` : ""}</div>` : hasKpiSheet ? `<p class="muted">No KPI values differ from the data you have now.</p>` : ""}
      ${p.errors.length ? `<h3>Can't be imported (these rows are skipped)</h3><ul class="small imp-errs">${p.errors.slice(0, MAX).map((x) => `<li>Row ${x.row}: ${esc(x.msg)}</li>`).join("")}${p.errors.length > MAX ? `<li>…and ${p.errors.length - MAX} more.</li>` : ""}</ul>` : ""}
      <div class="toolbar" style="justify-content:flex-end"><button class="btn ghost" id="ok">Cancel</button>${n || restore ? `<button class="btn" id="yes">${restore ? `Replace data${n ? ` and apply ${n} change${n > 1 ? "s" : ""}` : ""}` : `Apply ${n} change${n > 1 ? "s" : ""}`}</button>` : ""}</div>`;
    dlg.showModal();
    $("#ok").onclick = () => dlg.close();
    if ($("#yes")) $("#yes").onclick = () => {
      if (restore) replaceData(restore);
      X.apply(p);
      reloadWith(`${restore ? "Imported all data from Excel. " : ""}${n ? `Updated ${n} KPI${n > 1 ? "s" : ""}.` : ""}${p.errors.length ? ` ${p.errors.length} row${p.errors.length > 1 ? "s were" : " was"} skipped.` : ""}${qMoves.length ? " " + qMoves.join(", ") + "." : ""}`.trim());
    };
  }

  function askDelete(row) {
    const E = ENT[tab], deps = E.deps(row), dlg = $("#dlg"), label = row.name || row.id;
    dlg.innerHTML = deps.length
      ? `<h2>Can't delete yet</h2><p>${E.depsIntro ? esc(E.depsIntro(label)) : `“${esc(label)}” still has linked items. Delete or move these first so the cascade isn't broken:`}</p><ul class="small">${deps.map((d) => `<li>${esc(d)}</li>`).join("")}</ul><div class="toolbar" style="justify-content:flex-end"><button class="btn" id="ok">OK</button></div>`
      : `<h2>Delete ${E.one}?</h2><p>“${esc(label)}” will be removed from every page. You can bring back the sample data with “Reset to sample data”.</p><div class="toolbar" style="justify-content:flex-end"><button class="btn ghost" id="ok">Cancel</button><button class="btn danger" id="yes">Delete</button></div>`;
    dlg.showModal();
    $("#ok").onclick = () => dlg.close();
    if ($("#yes")) $("#yes").onclick = () => { E.remove(row); dlg.close(); commit(`Deleted ${E.one} “${label}”.`); };
  }

  A.pages.manage = function () {
    $("#app").innerHTML = `
      <div class="card mg">
        <div class="mg-main">
          <label class="mg-pick"><span class="small muted">What to manage</span><select id="tabSel"></select></label>
          <div class="small" id="crumb"></div>
          <div class="mg-titlebar"><h2 id="mgTitle" style="margin:2px 0 0"></h2><span class="small muted" id="mgSub"></span></div>
          <div class="toolbar" id="tools" style="margin:14px 0"></div>
          <p class="small muted" id="note" style="margin:-6px 0 12px"></p>
          <div class="table-wrap" id="list"></div>
        </div>
      </div>
      <div class="card" style="margin-top:16px"><div class="toolbar"><div><h3 style="margin:0">Data</h3><span class="muted small">Changes are saved in this browser only. Export everything to Excel to keep a copy, and import it back here. The KPI target and actual template is under Scorecard KPIs.</span></div>
        <span style="margin-left:auto"></span><button class="btn ghost" id="exp" title="Everything, one sheet per area">⬇ Export Excel</button><label class="btn ghost" style="cursor:pointer" title="A filled-in KPI template or a full export">⬆ Import Excel<input type="file" id="imp" accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" hidden></label><button class="btn ghost danger-text" id="rst">↺ Reset to sample data</button></div></div>
      <dialog id="dlg"></dialog><div id="toast" role="status"></div>`;
    const X = window.PMSExcel, noXL = () => (X && X.ready() ? false : (toast("The Excel library didn't load."), true));
    /* The menu is an app-style panel flush with the left edge of the window, outside the centred page. */
    const side = document.createElement("aside"); side.className = "mg-nav"; side.id = "tabs"; side.setAttribute("aria-label", "What to manage");
    document.querySelector("main").before(side);
    document.body.classList.add("mg-app");
    document.addEventListener("click", (e) => document.querySelectorAll(".xl-menu[open]").forEach((m) => !m.contains(e.target) && m.removeAttribute("open")));
    $("#exp").onclick = () => { if (!noXL()) { X.exportAll(); toast("Exported to Excel."); } };
    $("#imp").onchange = async (e) => {
      const file = e.target.files[0]; e.target.value = "";
      if (!file || noXL()) return;
      try { importReview(file.name, await X.read(file)); } catch (err) { toast(err.message || "That file couldn't be read as Excel."); }
    };
    $("#rst").onclick = () => { const dlg = $("#dlg"); dlg.innerHTML = `<h2>Reset to sample data?</h2><p>All your additions, edits and deletions in this browser will be lost.</p><div class="toolbar" style="justify-content:flex-end"><button class="btn ghost" id="ok">Cancel</button><button class="btn danger" id="yes">Reset</button></div>`; dlg.showModal(); $("#ok").onclick = () => dlg.close(); $("#yes").onclick = () => { A.reset(); dlg.close(); toast("Sample data restored."); draw(); }; };
    draw();
    if (A.qs("msg")) { toast(A.qs("msg")); history.replaceState(null, "", "?t=" + tab); }
    const ed = A.qs("edit");
    if (locked(tab)) { /* closed year: no editing */ }
    else if (ed) { const r = ENT[tab].rows().find((x) => ENT[tab].key(x) === ed); if (r) openForm(r); }
    else if (A.qs("add") && !ENT[tab].noAdd) openForm(null);
  };
})();
