/* PMS mockup – Manage page: add, edit and delete every level of the cascade.
   Changes are saved to localStorage and picked up by every other page. */
(function () {
  const A = window.PMSApp, D = A.D, { $, esc, pill, achievement, fmt, byId } = A;

  const UNITS = [["%", "%"], ["#", "Count (#)"], ["$", "$"], ["$M", "$ millions"], ["pts", "Points"], ["h", "Hours"]];
  const POL = [["up", "↑ Higher is better"], ["down", "↓ Lower is better"]];
  const FREQ = ["Weekly", "Monthly", "Quarterly", "Annual"].map((x) => [x, x]);
  const deptKpis = () => D.departments.flatMap((d) => d.kpis.map((k) => ({ ...k, _d: d })));
  const people = () => D.employees.flatMap((e) => e.kpis.map((k, i) => ({ ...k, _e: e, _i: i })));
  const measure = [
    { k: "unit", label: "Unit", type: "select", options: () => UNITS },
    { k: "polarity", label: "Polarity", type: "select", options: () => POL },
    { k: "target", label: "Target", type: "number" },
    { k: "actual", label: "Actual", type: "number" },
    { k: "weight", label: "Weight (%)", type: "number" }
  ];
  const ach = (r) => pill(achievement(r));
  const nextId = (prefix, list) => { let n = list.length + 1; while (list.some((x) => x.id === prefix + n)) n++; return prefix + n; };

  /* Each entity: how to list rows, which fields the form has, and how to save / delete / check dependents. */
  const ENT = {
    objectives: {
      title: "Strategic objectives", one: "objective",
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
      deps: (r) => D.kpis.filter((k) => k.obj === r.id).map((k) => "corporate KPI " + k.name),
      remove: (r) => { D.objectives.splice(D.objectives.indexOf(byId(D.objectives, r.id)), 1); D.objectives.forEach((o) => (o.drivers = o.drivers.filter((x) => x !== r.id))); D.goals.forEach((g) => (g.objectives = g.objectives.filter((x) => x !== r.id))); }
    },
    kpis: {
      title: "Corporate KPIs", one: "corporate KPI",
      rows: () => D.kpis,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["KPI", (r) => esc(r.name)], ["Objective", (r) => r.obj], ["Target", (r) => fmt(r.target, r.unit), 1], ["Actual", (r) => fmt(r.actual, r.unit), 1], ["Weight", (r) => r.weight + "%", 1], ["Ach.", ach, 1]],
      fields: [
        { k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "KPI name", req: 1 },
        { k: "obj", label: "Objective", type: "select", options: () => D.objectives.map((o) => [o.id, o.id + " " + o.name]) },
        ...measure, { k: "freq", label: "Frequency", type: "select", options: () => FREQ },
        { k: "history", label: "Previous quarters' actuals, oldest first (for trends and charts)", type: "list", full: 1 }
      ],
      blank: () => ({ id: nextId("K-", D.kpis), name: "", obj: D.objectives[0]?.id, unit: "%", polarity: "up", target: 100, actual: 0, weight: 100, freq: "Monthly" }),
      key: (r) => r.id,
      add: (v) => D.kpis.push(v),
      update: (r, v) => Object.assign(byId(D.kpis, r.id), v),
      deps: (r) => deptKpis().filter((k) => k.parent === r.id).map((k) => `${k._d.name} KPI ${k.name}`),
      remove: (r) => D.kpis.splice(D.kpis.indexOf(byId(D.kpis, r.id)), 1)
    },
    departments: {
      title: "Departments", one: "department",
      rows: () => D.departments,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["Department", (r) => `<a href="departments.html?d=${r.id}">${esc(r.name)}</a>`], ["Division", (r) => esc(r.division || "–")], ["Head", (r) => esc(r.head)], ["KPIs", (r) => r.kpis.length, 1]],
      fields: [{ k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "Department name", req: 1 }, { k: "division", label: "Division", req: 1, list: () => [...new Set(D.departments.map((d) => d.division))] }, { k: "head", label: "Head of department", req: 1 }],
      blank: () => ({ id: nextId("D", D.departments), name: "", division: "", head: "", kpis: [] }),
      key: (r) => r.id,
      add: (v) => D.departments.push({ ...v, kpis: [] }),
      update: (r, v) => Object.assign(byId(D.departments, r.id), v),
      deps: (r) => [...r.kpis.map((k) => "department KPI " + k.name), ...D.employees.filter((e) => e.dept === r.id).map((e) => "person " + e.name)],
      remove: (r) => D.departments.splice(D.departments.indexOf(byId(D.departments, r.id)), 1)
    },
    deptKpis: {
      title: "Department KPIs", one: "department KPI", filter: () => D.departments.map((d) => [d.id, d.name]), filterKey: (r) => r._d.id,
      rows: deptKpis,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["Department", (r) => esc(r._d.name)], ["KPI", (r) => esc(r.name)], ["Supports", (r) => byId(D.kpis, r.parent)?.name || "–"], ["Target", (r) => fmt(r.target, r.unit), 1], ["Actual", (r) => fmt(r.actual, r.unit), 1], ["Weight", (r) => r.weight + "%", 1], ["Ach.", ach, 1]],
      fields: [
        { k: "_dept", label: "Department", type: "select", options: () => D.departments.map((d) => [d.id, d.name]) },
        { k: "id", label: "ID", req: 1, idField: 1 }, { k: "name", label: "KPI name", req: 1 },
        { k: "parent", label: "Supports corporate KPI", type: "select", options: () => D.kpis.map((k) => [k.id, k.id + " " + k.name]) }, ...measure
      ],
      blank: (f) => ({ _dept: f || D.departments[0]?.id, id: nextId("D-", deptKpis()), name: "", parent: D.kpis[0]?.id, unit: "%", polarity: "up", target: 100, actual: 0, weight: 25 }),
      key: (r) => r.id,
      toForm: (r) => ({ ...r, _dept: r._d.id }),
      add: (v) => { const { _dept, ...k } = v; byId(D.departments, _dept).kpis.push(k); },
      update: (r, v) => { const { _dept, ...k } = v; r._d.kpis.splice(r._d.kpis.findIndex((x) => x.id === r.id), 1); byId(D.departments, _dept).kpis.push(k); },
      deps: (r) => people().filter((k) => k.parent === r.id).map((k) => `${k._e.name}'s KPI ${k.name}`),
      remove: (r) => r._d.kpis.splice(r._d.kpis.findIndex((x) => x.id === r.id), 1)
    },
    people: {
      title: "People", one: "person",
      rows: () => D.employees,
      cols: [["ID", (r) => `<span class="tag">${r.id}</span>`], ["Name", (r) => `<a href="individual.html?e=${r.id}">${esc(r.name)}</a>`], ["Role", (r) => esc(r.title)], ["Department", (r) => byId(D.departments, r.dept)?.name || "–"], ["Reports to", (r) => esc(r.manager)], ["KPIs", (r) => r.kpis.length, 1]],
      fields: [
        { k: "id", label: "Employee ID", req: 1, idField: 1 }, { k: "name", label: "Full name", req: 1 }, { k: "title", label: "Job title", req: 1 },
        { k: "dept", label: "Department", type: "select", options: () => D.departments.map((d) => [d.id, d.name]) },
        { k: "manager", label: "Reports to", req: 1, list: () => [D.ceo.name, ...D.departments.map((d) => d.head), ...D.employees.map((e) => e.name)] }
      ],
      blank: () => ({ id: nextId("E", D.employees), name: "", title: "", dept: D.departments[0]?.id, manager: "" }),
      key: (r) => r.id,
      add: (v) => D.employees.push({ ...v, kpis: [], competencies: [["Collaboration", 3], ["Customer focus", 3], ["Problem solving", 3]] }),
      update: (r, v) => Object.assign(byId(D.employees, r.id), v),
      deps: () => [],
      remove: (r) => D.employees.splice(D.employees.indexOf(byId(D.employees, r.id)), 1)
    },
    indKpis: {
      title: "Individual KPIs", one: "individual KPI", filter: () => D.employees.map((e) => [e.id, e.name]), filterKey: (r) => r._e.id,
      rows: people,
      cols: [["Person", (r) => `<a href="individual.html?e=${r._e.id}">${esc(r._e.name)}</a>`], ["KPI", (r) => esc(r.name)], ["Supports", (r) => deptKpis().find((k) => k.id === r.parent)?.name || "–"], ["Target", (r) => fmt(r.target, r.unit), 1], ["Actual", (r) => fmt(r.actual, r.unit), 1], ["Weight", (r) => r.weight + "%", 1], ["Ach.", ach, 1]],
      fields: [
        { k: "_emp", label: "Person", type: "select", options: () => D.employees.map((e) => [e.id, e.name]) },
        { k: "name", label: "KPI name", req: 1 },
        { k: "parent", label: "Supports department KPI", type: "select", options: () => deptKpis().map((k) => [k.id, `${k._d.name}: ${k.name}`]) }, ...measure
      ],
      blank: (f) => ({ _emp: f || D.employees[0]?.id, name: "", parent: deptKpis()[0]?.id, unit: "%", polarity: "up", target: 100, actual: 0, weight: 25 }),
      key: (r) => r._e.id + ":" + r._i,
      toForm: (r) => ({ ...r, _emp: r._e.id }),
      add: (v) => { const { _emp, ...k } = v; byId(D.employees, _emp).kpis.push(k); },
      update: (r, v) => { const { _emp, ...k } = v; if (_emp === r._e.id) r._e.kpis[r._i] = k; else { r._e.kpis.splice(r._i, 1); byId(D.employees, _emp).kpis.push(k); } },
      deps: () => [],
      remove: (r) => r._e.kpis.splice(r._i, 1)
    }
  };
  const quarters = () => { const o = []; for (let y = D.plan.start; y <= D.plan.end; y++) for (let q = 1; q <= 4; q++) o.push([`${y}-Q${q}`, `${y} Q${q}`]); return o; };
  Object.assign(ENT, {
    scorecard: {
      title: "Balanced scorecard perspectives", one: "perspective", noAdd: 1, noDelete: 1,
      rows: () => D.perspectives,
      cols: [["Perspective", (r) => `<b style="color:${r.color}">${esc(r.name)}</b>`], ["Headline measure", (r) => esc(byId(D.kpis, r.headline)?.name || "–")],
        ["Target", (r) => { const k = byId(D.kpis, r.headline); return k ? fmt(k.target, k.unit) : "–"; }, 1], ["Current", (r) => { const k = byId(D.kpis, r.headline); return k ? pill(achievement(k), fmt(k.actual, k.unit)) : "–"; }, 1],
        ["History", (r) => { const k = byId(D.kpis, r.headline); return k?.history?.length ? k.history.join(", ") : '<span class="muted">none</span>'; }]],
      fields: [
        { k: "name", label: "Perspective name", req: 1 },
        { k: "headline", label: "Headline measure on the dashboard", type: "select", options: (r) => D.kpis.filter((k) => byId(D.objectives, k.obj)?.p === r.id).map((k) => [k.id, k.id + " " + k.name]) }
      ],
      key: (r) => r.id,
      update: (r, v) => Object.assign(byId(D.perspectives, r.id), v),
      note: () => `Side tiles: <b>${esc(byId(D.kpis, D.bsc?.revenue)?.name || "–")}</b> and <b>${esc(byId(D.kpis, D.bsc?.satisfaction)?.name || "–")}</b> · <button class="icon-btn" id="tiles">✎ Change tiles</button> · Edit a KPI's quarterly history on the <a href="?t=kpis">Corporate KPIs</a> tab.`
    },
    tiles: {
      hidden: 1, title: "Dashboard tiles", one: "dashboard tiles", noAdd: 1, noDelete: 1,
      rows: () => [{ id: "TILES", ...(D.bsc || {}) }], cols: [],
      fields: [
        { k: "revenue", label: "Revenue / sales growth tile", type: "select", options: () => D.kpis.map((k) => [k.id, k.id + " " + k.name]) },
        { k: "satisfaction", label: "Customer satisfaction tile", type: "select", options: () => D.kpis.map((k) => [k.id, k.id + " " + k.name]) }
      ],
      key: (r) => r.id,
      update: (r, v) => { D.bsc = { ...(D.bsc || {}), ...v }; }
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
  const TABS = [["scorecard", "Scorecard"], ["plan", "Plan"], ["values", "Values"], ["themes", "Themes"], ["goals", "Goals"], ["initiatives", "Initiatives"], ["objectives", "Objectives"], ["kpis", "Corporate KPIs"], ["departments", "Departments"], ["deptKpis", "Department KPIs"], ["people", "People"], ["indKpis", "Individual KPIs"]];

  let tab = ENT[A.qs("t")] ? A.qs("t") : "plan";
  let filter = A.qs("f") || "";
  let query = "";

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 2200);
  }
  function commit(msg) { if (!A.save()) msg += " (could not save: browser storage is off)"; toast(msg); draw(); }

  function draw() {
    const E = ENT[tab];
    let rows = E.rows();
    if (E.filter && filter) rows = rows.filter((r) => E.filterKey(r) === filter);
    if (query) rows = rows.filter((r) => JSON.stringify(r, (k, v) => (k.startsWith("_") ? undefined : v)).toLowerCase().includes(query));
    $("#tabs").innerHTML = TABS.map(([k, l]) => `<button class="tab ${k === tab ? "active" : ""}" data-t="${k}">${l} <span class="count">${ENT[k].rows().length}</span></button>`).join("");
    $("#tools").innerHTML = `
      ${E.filter ? `<select id="flt"><option value="">All ${E.filter === ENT.deptKpis.filter ? "departments" : "people"}</option>${E.filter().map(([v, l]) => `<option value="${v}" ${v === filter ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>` : ""}
      <input id="q" placeholder="Search ${E.title.toLowerCase()}…" value="${esc(query)}">
      ${E.noAdd ? "" : `<button class="btn" id="add" style="margin-left:auto">+ Add ${E.one}</button>`}`;
    $("#note").innerHTML = E.note ? E.note() : "";
    if ($("#tiles")) $("#tiles").onclick = () => openForm(ENT.tiles.rows()[0], "tiles");
    $("#list").innerHTML = `<table><thead><tr>${E.cols.map(([h, , n]) => `<th class="${n ? "num" : ""}">${h}</th>`).join("")}<th class="num">Actions</th></tr></thead><tbody>
      ${rows.map((r) => `<tr>${E.cols.map(([, f, n]) => `<td class="${n ? "num" : ""}">${f(r)}</td>`).join("")}
        <td class="num"><div class="row-actions"><button class="icon-btn" data-edit="${esc(E.key(r))}" title="Edit">✎ Edit</button>${E.noDelete ? "" : `<button class="icon-btn danger" data-del="${esc(E.key(r))}" title="Delete">🗑 Delete</button>`}</div></td></tr>`).join("") || `<tr><td colspan="${E.cols.length + 1}" class="muted">Nothing here yet. Use “+ Add ${E.one}”.</td></tr>`}
      </tbody></table>`;
    document.querySelectorAll(".tab").forEach((b) => (b.onclick = () => { tab = b.dataset.t; filter = ""; query = ""; history.replaceState(null, "", "?t=" + tab); draw(); }));
    if ($("#add")) $("#add").onclick = () => openForm(null);
    $("#q").oninput = (e) => { query = e.target.value.toLowerCase(); const pos = e.target.selectionStart; draw(); $("#q").focus(); $("#q").setSelectionRange(pos, pos); };
    if ($("#flt")) $("#flt").onchange = (e) => { filter = e.target.value; draw(); };
    const find = (key) => E.rows().find((r) => E.key(r) === key);
    document.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => openForm(find(b.dataset.edit))));
    document.querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => askDelete(find(b.dataset.del))));
  }

  function field(f, v, rec, editing) {
    const id = "f_" + f.k, req = f.req ? "required" : "";
    if (f.type === "select") return `<label>${f.label}<select id="${id}">${f.options(rec).map(([o, l]) => `<option value="${esc(o)}" ${o === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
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
      <div class="form-grid">${E.fields.map((f) => field(f, rec[f.k], rec, editing)).join("")}</div>
      <p class="form-err" id="err"></p>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn ghost" id="cancel">Cancel</button><button class="btn" type="submit">${editing ? "Save changes" : "Add " + E.one}</button></div></form>`;
    dlg.showModal();
    $("#cancel").onclick = () => dlg.close();
    $("#frm").onsubmit = (ev) => {
      ev.preventDefault();
      const v = {};
      E.fields.forEach((f) => {
        if (f.type === "multi") v[f.k] = [...document.querySelectorAll(`[name="f_${f.k}"]:checked`)].map((c) => c.value);
        else if (f.type === "list") { const raw = $("#f_" + f.k).value.trim(); v[f.k] = raw ? raw.split(/[,;\s]+/).filter(Boolean).map(Number) : []; }
        else { const raw = $("#f_" + f.k).value.trim(); v[f.k] = f.type === "number" ? Number(raw) : raw; }
      });
      if (!editing && v.id !== undefined && E.rows().some((r) => r.id === v.id)) { $("#err").textContent = `ID ${v.id} is already used.`; return; }
      if (E.fields.some((f) => f.type === "list" && v[f.k].some(isNaN))) { $("#err").textContent = "History must be numbers separated by commas."; return; }
      if (E.fields.some((f) => f.type === "number" && isNaN(v[f.k]))) { $("#err").textContent = "Target, actual and weight must be numbers."; return; }
      const bad = E.validate && E.validate(v); if (bad) { $("#err").textContent = bad; return; }
      if (v.target === 0 && v.polarity === "up") { $("#err").textContent = "Target can't be 0."; return; }
      if (v.actual === 0 && v.polarity === "down") { $("#err").textContent = "For lower-is-better KPIs, actual can't be 0."; return; }
      editing ? E.update(row, v) : E.add(v);
      dlg.close();
      const nm = v.name || v.title || v.id; commit(`${editing ? "Updated" : "Added"} ${E.one}${nm ? ` “${nm}”` : ""}.`);
    };
  }

  function askDelete(row) {
    const E = ENT[tab], deps = E.deps(row), dlg = $("#dlg"), label = row.name || row.id;
    dlg.innerHTML = deps.length
      ? `<h2>Can't delete yet</h2><p>“${esc(label)}” still has linked items. Delete or move these first so the cascade isn't broken:</p><ul class="small">${deps.map((d) => `<li>${esc(d)}</li>`).join("")}</ul><div class="toolbar" style="justify-content:flex-end"><button class="btn" id="ok">OK</button></div>`
      : `<h2>Delete ${E.one}?</h2><p>“${esc(label)}” will be removed from every page. You can bring back the sample data with “Reset to sample data”.</p><div class="toolbar" style="justify-content:flex-end"><button class="btn ghost" id="ok">Cancel</button><button class="btn danger" id="yes">Delete</button></div>`;
    dlg.showModal();
    $("#ok").onclick = () => dlg.close();
    if ($("#yes")) $("#yes").onclick = () => { E.remove(row); dlg.close(); commit(`Deleted ${E.one} “${label}”.`); };
  }

  A.pages.manage = function () {
    $("#app").innerHTML = `
      <div class="card">
        <div class="tabs" id="tabs" role="tablist"></div>
        <div class="toolbar" id="tools" style="margin:14px 0"></div>
        <p class="small muted" id="note" style="margin:-6px 0 12px"></p>
        <div class="table-wrap" id="list"></div>
      </div>
      <div class="card" style="margin-top:16px"><div class="toolbar"><div><h3 style="margin:0">Data</h3><span class="muted small">Changes are saved in this browser only. Export to keep a copy, or reset to start over.</span></div>
        <span style="margin-left:auto"></span><button class="btn ghost" id="exp">⬇ Export JSON</button><label class="btn ghost" style="cursor:pointer">⬆ Import JSON<input type="file" id="imp" accept=".json,application/json" hidden></label><button class="btn ghost danger-text" id="rst">↺ Reset to sample data</button></div></div>
      <dialog id="dlg"></dialog><div id="toast" role="status"></div>`;
    $("#exp").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 2)], { type: "application/json" })); a.download = "pms-data.json"; a.click(); };
    $("#imp").onchange = async (e) => { try { const d = JSON.parse(await e.target.files[0].text()); if (!d.objectives || !d.kpis || !d.departments || !d.employees) throw 0; Object.assign(D, d); commit("Imported data."); } catch (_) { toast("That file isn't PMS data."); } };
    $("#rst").onclick = () => { const dlg = $("#dlg"); dlg.innerHTML = `<h2>Reset to sample data?</h2><p>All your additions, edits and deletions in this browser will be lost.</p><div class="toolbar" style="justify-content:flex-end"><button class="btn ghost" id="ok">Cancel</button><button class="btn danger" id="yes">Reset</button></div>`; dlg.showModal(); $("#ok").onclick = () => dlg.close(); $("#yes").onclick = () => { A.reset(); dlg.close(); toast("Sample data restored."); draw(); }; };
    draw();
    const ed = A.qs("edit");
    if (ed) { const r = ENT[tab].rows().find((x) => ENT[tab].key(x) === ed); if (r) openForm(r); }
    else if (A.qs("add") && !ENT[tab].noAdd) openForm(null);
  };
})();
