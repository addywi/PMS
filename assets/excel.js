/* PMS mockup – Excel export, KPI data template and Excel import (uses SheetJS, vendored in assets/vendor).
   A full export holds a readable sheet per entity plus a hidden "_pms" sheet with the exact data,
   so it can be imported back without loss. The "KPI data" sheet (also the template) is how targets
   and quarterly actuals are entered in Excel: one row per KPI per financial year. */
(function () {
  const A = window.PMSApp, D = A.D;
  const KPI_SHEET = "KPI data", RAW_SHEET = "_pms", CHUNK = 30000;
  const QS = ["Q1 actual", "Q2 actual", "Q3 actual", "Q4 actual"];
  const COLS = ["Year", "Year status", "Level", "Owner ID", "Owner", "KPI ID", "KPI", "Unit", "Direction", "Formula", "Calculation", "A is", "B is", "Weight %", "Target", ...QS, "Current quarter A", "Current quarter B"];
  const fxName = (t) => A.FORMULAS[t].name;
  const fxKey = (v) => { const x = String(v || "").trim().toLowerCase(); return Object.keys(A.FORMULAS).find((k) => k === x || A.FORMULAS[k].name.toLowerCase() === x || A.FORMULAS[k].name.toLowerCase().split(" ")[0] === x) || null; };
  const qn = (q) => Number(String(q).replace(/\D/g, "")) || 1;
  const today = () => new Date().toISOString().slice(0, 10);

  /* Split a KPI's numbers into this year's quarters. history is oldest first and ends just before the current quarter. */
  function quartersOf(k, cur) {
    const h = k.history || [], inYear = cur > 1 ? h.slice(-(cur - 1)) : [];
    const vals = [...Array(cur - 1 - inYear.length).fill(null), ...inYear, k.actual ?? null];
    while (vals.length < 4) vals.push(null);
    return vals;
  }
  /* Scorecard KPI rows only; optionally one level and/or one year. */
  function kpiRows({ level, year } = {}) {
    const rows = [];
    D.years.filter((y) => !year || y.id === year).forEach((y) => A.withYear(y.id, () => A.allKpis().filter((x) => !level || x.lv.key === level).forEach(({ k, lv, ent }) => {
      const q = quartersOf(k, qn(y.quarter));
      const t = A.formulaOf(k), F = A.FORMULAS[t];
      rows.push([y.id, y.status, lv.name, lv.key === "corporate" ? "CORP" : ent.id, ent.name, k.id, k.name, k.unit, k.polarity === "down" ? "Lower is better" : "Higher is better",
        fxName(t), A.calcSteps(t, k.unit), k.aLabel || F.a, F.b ? k.bLabel || F.b : "", k.weight, k.target, ...q, k.inA ?? null, F.b ? k.inB ?? null : null]);
    })));
    return rows;
  }
  function sheet(rows, widths) {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = (widths || rows[0].map(() => 16)).map((w) => ({ wch: w }));
    if (rows.length > 1) ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length - 1, c: rows[0].length - 1 } }) };
    return ws;
  }
  const KPI_WIDTHS = [9, 11, 20, 10, 24, 12, 34, 6, 16, 12, 14, 30, 24, 9, 10, 10, 10, 10, 10, 16, 16];
  const kpiSheet = (scope) => sheet([COLS, ...kpiRows(scope)], KPI_WIDTHS);
  const howTo = (title) => [
    [title], [],
    ["How to use the KPI data sheet"],
    ["1. Each row is one KPI in one financial year, for all five levels (Corporate, Director, Department / division, Unit, Individual)."],
    ["2. Change Target, Weight % and the quarterly actuals (Q1–Q4). Leave a quarter blank if there is no result yet."],
    ["3. Fill quarters in order: a later quarter can't have a value while an earlier one is blank."],
    ["4. Year, Level, Owner, KPI ID, KPI, Unit and Direction identify the KPI. They are not changed by an import."],
    ["   Formula is one of: Count (A) · Percentage (A ÷ B × 100) · Sum / total (A) · Average (A ÷ B) · Ratio (A ÷ B). You can change it, and rename “A is” / “B is”."],
    ["   Optional: fill “Current quarter A” (and B) to have the current quarter's actual calculated from them instead of typing it."],
    ["5. Closed years are read-only. Reopen a year in Manage › Financial years before importing changes to it."],
    ["6. To add a new KPI, add it in Manage first, then download a new template."],
    ["7. In Manage, use “⬆ Import Excel”. You see every change and any problems before anything is saved."],
    [],
    ["Direction: “Higher is better” KPIs score actual ÷ target; “Lower is better” KPIs score target ÷ actual. Scores are capped at 120%."],
    ["Units: % percent · # count · $ dollars · $M millions of dollars · pts points · h hours"],
    [], ["Company", D.company], ["Created", today()], ["Financial years", D.years.map((y) => `${y.id} (${y.status.toLowerCase()}, current quarter ${y.quarter})`).join(" · ")]
  ];
  const save = (wb, name) => XLSX.writeFile(wb, name, { compression: true });

  /* Scorecard KPI template: the KPI data sheet first, then the instructions. */
  function downloadTemplate(scope = {}) {
    const lv = scope.level && A.LV[scope.level], wb = XLSX.utils.book_new();
    const what = `${lv ? lv.name + " KPIs" : "Scorecard KPIs, all levels"} · ${scope.year || "all financial years"}`;
    XLSX.utils.book_append_sheet(wb, kpiSheet(scope), KPI_SHEET);
    XLSX.utils.book_append_sheet(wb, sheet(howTo(`${D.company} PMS · scorecard KPI template · ${what}`), [120, 60]), "Instructions");
    save(wb, `pms-kpi-template-${lv ? lv.key : "all-levels"}-${scope.year || "all-years"}.xlsx`);
    return what;
  }

  function exportAll() {
    const wb = XLSX.utils.book_new(), add = (name, rows, w) => XLSX.utils.book_append_sheet(wb, sheet(rows, w), name);
    add("About", howTo(`${D.company} PMS · full export`), [120, 60]);
    XLSX.utils.book_append_sheet(wb, kpiSheet(), KPI_SHEET);
    add("Financial years", [["Year", "Status", "Starts", "Ends", "Current quarter"], ...D.years.map((y) => [y.id, y.status, y.start, y.end, y.quarter])]);
    const objs = [["Year", "Level", "Owner ID", "Owner", "Objective ID", "Objective", "Perspective", "Contributes to", "Driven by", "Objective owner"]];
    const org = [["Year", "Type", "ID", "Name", "Belongs to", "Head", "Title"]], people = [["Year", "ID", "Name", "Job title", "Department", "Unit", "Manager", "Competencies"]];
    D.years.forEach((y) => A.withYear(y.id, () => {
      const P = (id) => A.persp(id)?.name || "";
      D.objectives.forEach((o) => objs.push([y.id, "Corporate", "CORP", D.company, o.id, o.name, P(o.p), "", (o.drivers || []).join(", "), o.owner || ""]));
      [["Director", D.directorates], ["Department / division", D.departments]].forEach(([lv, list]) => (list || []).forEach((e) => (e.objectives || []).forEach((o) => objs.push([y.id, lv, e.id, e.name, o.id, o.name, P(o.p), o.parent || "", (o.drivers || []).join(", "), o.owner || ""]))));
      (D.directorates || []).forEach((x) => org.push([y.id, "Directorate", x.id, x.name, "", x.director, x.title || "Director"]));
      D.departments.forEach((x) => org.push([y.id, "Department", x.id, x.name, x.directorate || "", x.head, "Head of department"]));
      (D.units || []).forEach((x) => org.push([y.id, "Unit", x.id, x.name, x.dept, x.head, "Unit head"]));
      D.employees.forEach((e) => people.push([y.id, e.id, e.name, e.title, e.dept, e.orgUnit || "", e.manager || "", (e.competencies || []).map(([c, s]) => `${c} ${s}/5`).join(", ")]));
    }));
    add("Objectives", objs, [9, 20, 10, 22, 12, 36, 18, 14, 14, 18]);
    add("Organisation", org, [9, 12, 10, 26, 12, 20, 22]);
    add("People", people, [9, 8, 20, 26, 12, 10, 18, 60]);
    add("Strategic plan", [["Field", "Value"], ["Title", D.plan.title], ["Vision", D.vision], ["Mission", D.plan.mission], ["Start year", D.plan.start], ["End year", D.plan.end], ["Approval", D.plan.approved || ""]], [14, 100]);
    add("Values", [["ID", "Value", "What it means"], ...D.values.map((v) => [v.id, v.name, v.desc])], [6, 22, 80]);
    add("Themes", [["ID", "Theme", "Description"], ...D.themes.map((t) => [t.id, t.name, t.desc])], [6, 28, 80]);
    add("Goals", [["ID", "Goal", "Theme", "Target", "By year", "Owner", "Objectives"], ...D.goals.map((g) => [g.id, g.name, g.theme, g.target, g.year, g.owner, g.objectives.join(", ")])], [6, 40, 8, 20, 8, 20, 20]);
    add("Initiatives", [["ID", "Initiative", "Goal", "Owner", "Start", "End", "Budget $M", "Progress %"], ...D.initiatives.map((i) => [i.id, i.name, i.goal, i.owner, i.start, i.end, i.budget, i.progress])], [7, 40, 6, 20, 10, 10, 10, 10]);
    /* Exact copy for a lossless import; hidden so people work in the readable sheets. */
    const json = JSON.stringify(D), raw = [["PMS data – do not edit"]];
    for (let i = 0; i < json.length; i += CHUNK) raw.push([json.slice(i, i + CHUNK)]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(raw), RAW_SHEET);
    wb.Workbook = { Sheets: wb.SheetNames.map((n) => ({ name: n, Hidden: n === RAW_SHEET ? 1 : 0 })) };
    save(wb, `pms-data-${today()}.xlsx`);
  }

  /* ---------- import ---------- */
  const num = (v) => (v === "" || v == null ? null : typeof v === "number" ? v : Number(String(v).replace(/[,$%\s]/g, "")));
  const show = (v, u) => (v == null ? "blank" : A.fmt(v, u));

  /* Compare the KPI data sheet with the data in memory: what would change, and what can't be applied. */
  function plan(rows) {
    const out = { changes: [], errors: [], unchanged: 0, rows: 0, quarters: {} }, seen = new Set();
    const head = (rows[0] || []).map((h) => String(h).trim().toLowerCase()), col = (n) => head.indexOf(n.toLowerCase());
    const need = ["Year", "KPI ID", "Target", ...QS];
    const missing = need.filter((n) => col(n) < 0);
    if (missing.length) { out.errors.push({ row: 1, msg: `The “${KPI_SHEET}” sheet is missing these columns: ${missing.join(", ")}. Download a fresh template.` }); return out; }
    const get = (r, n) => (col(n) < 0 ? null : r[col(n)]);
    /* First pass: how far each open year's results now go (rows with problems don't count),
       so every KPI in a year lines up on the same quarter. */
    const reach = {};
    rows.slice(1).forEach((r) => {
      const y = A.yearOf(String(get(r, "Year") ?? "").trim()); if (!y || y.status === "Closed") return;
      const vals = QS.map((q) => num(get(r, q))); if (vals.some((v) => v != null && isNaN(v))) return;
      const first = vals.findIndex((v) => v != null), last = vals.map((v) => v != null).lastIndexOf(true);
      if (first >= 0 && vals.slice(first, last + 1).some((v) => v == null)) return;
      if (last >= 0) reach[y.id] = Math.max(reach[y.id] || 0, last + 1);
    });
    rows.slice(1).forEach((r, i) => {
      const line = i + 2, yid = String(get(r, "Year") ?? "").trim(), kid = String(get(r, "KPI ID") ?? "").trim();
      if (!yid && !kid) return;
      out.rows++;
      const err = (msg) => out.errors.push({ row: line, msg: `${yid || "?"} · ${kid || "?"}: ${msg}` });
      const y = A.yearOf(yid);
      if (!y) return err(`there is no financial year called “${yid}”.`);
      if (seen.has(yid + "|" + kid)) return err("this KPI appears twice for the same year; only the first row is used.");
      seen.add(yid + "|" + kid);
      const f = A.withYear(yid, () => A.findK(kid));
      if (!f) return err(`this KPI isn't in ${yid}. Add it in Manage first, then download a new template.`);
      const k = f.k, oldT = A.formulaOf(k), fxCell = get(r, "Formula"), t = col("Formula") < 0 || fxCell === "" ? oldT : fxKey(fxCell);
      if (!t) return err(`Formula “${fxCell}” isn't one of Count, Percentage, Sum / total, Average or Ratio.`);
      const F = A.FORMULAS[t], inA = num(get(r, "Current quarter A")), inB = F.b ? num(get(r, "Current quarter B")) : null;
      const aLabel = col("A is") < 0 ? k.aLabel : String(get(r, "A is") ?? "").trim(), bLabel = col("B is") < 0 || !F.b ? k.bLabel : String(get(r, "B is") ?? "").trim();
      if ((inA != null && isNaN(inA)) || (inB != null && isNaN(inB))) return err("Current quarter A and B must be numbers.");
      if (inA != null && F.b && (inB == null || inB === 0)) return err(`${F.name} needs B (${bLabel || F.b}), and it can't be 0.`);
      const target = num(get(r, "Target")), weight = col("Weight %") < 0 ? k.weight : num(get(r, "Weight %")), vals = QS.map((q) => num(get(r, q)));
      if (target == null || isNaN(target) || target === 0) return err("Target must be a number other than 0.");
      if (weight == null || isNaN(weight) || weight < 0 || weight > 100) return err("Weight % must be a number from 0 to 100.");
      const badQ = QS.find((q, j) => vals[j] != null && isNaN(vals[j])); if (badQ) return err(`${badQ} must be a number.`);
      /* Inputs A and B, when given, decide the current quarter's actual. */
      if (inA != null) { const cq = Math.max(qn(y.quarter), reach[yid] || 0); vals[cq - 1] = A.calcFormula(t, inA, inB, k.unit); }
      if (k.polarity === "down" && vals.some((v) => v === 0)) return err("for “lower is better” KPIs an actual can't be 0.");
      const first = vals.findIndex((v) => v != null), last = vals.map((v) => v != null).lastIndexOf(true);
      if (first >= 0 && vals.slice(first, last + 1).some((v) => v == null)) return err(`fill quarters in order: ${QS[vals.slice(first, last + 1).findIndex((v) => v == null) + first].replace(" actual", "")} is blank but a later quarter has a value.`);
      const curQ = qn(y.quarter), newQ = Math.max(curQ, reach[yid] || 0);
      /* Rebuild history: earlier years' quarters are kept, this year's come from the sheet. */
      const h = k.history || [], prior = h.slice(0, h.length - Math.min(h.length, curQ - 1));
      const upto = vals.slice(0, newQ), filled = upto.filter((v) => v != null), endsNow = upto[newQ - 1] != null;
      const history = [...(first <= 0 ? prior : []), ...(endsNow ? filled.slice(0, -1) : filled)], actual = endsNow ? upto[newQ - 1] : null;
      const before = quartersOf(k, curQ), diffs = [];
      if (target !== k.target) diffs.push(`target ${show(k.target, k.unit)} → ${show(target, k.unit)}`);
      if (weight !== k.weight) diffs.push(`weight ${k.weight}% → ${weight}%`);
      if (t !== oldT) diffs.push(`formula ${A.FORMULAS[oldT].name} → ${F.name}`);
      const defA = (x) => (x && x !== A.FORMULAS[oldT].a && x !== F.a ? x : ""), defB = (x) => (x && x !== A.FORMULAS[oldT].b && x !== F.b ? x : "");
      if (defA(aLabel) !== defA(k.aLabel || "")) diffs.push(`A is “${aLabel}”`);
      if (F.b && defB(bLabel) !== defB(k.bLabel || "")) diffs.push(`B is “${bLabel}”`);
      if ((inA ?? null) !== (k.inA ?? null)) diffs.push(`A ${show(k.inA, "#")} → ${show(inA, "#")}`);
      if (F.b && (inB ?? null) !== (k.inB ?? null)) diffs.push(`B ${show(k.inB, "#")} → ${show(inB, "#")}`);
      QS.forEach((q, j) => { if (before[j] !== vals[j]) diffs.push(`${q.replace(" actual", "")} ${show(before[j], k.unit)} → ${show(vals[j], k.unit)}`); });
      if (!diffs.length) { out.unchanged++; return; }
      if (y.status === "Closed") return err(`${yid} is closed, so it can't be changed. Reopen it in Manage › Financial years first.`);
      if (newQ !== curQ) out.quarters[yid] = "Q" + newQ;
      out.changes.push({ year: yid, kpi: kid, name: k.name, level: f.lv.short, owner: f.ent.name, diffs, set: { target, weight, history, actual, formula: t, aLabel: defA(aLabel) || undefined, bLabel: F.b ? defB(bLabel) || undefined : undefined, inA: inA ?? undefined, inB: inB ?? undefined } });
    });
    return out;
  }

  function apply(p) {
    p.changes.forEach((c) => A.withYear(c.year, () => { const f = A.findK(c.kpi); if (!f) return; Object.entries(c.set).forEach(([key, v]) => (v === undefined ? delete f.k[key] : (f.k[key] = v))); }));
    Object.entries(p.quarters).forEach(([id, q]) => { A.yearOf(id).quarter = q; });
    A.syncPeriod();
  }

  /* Read a workbook. A full export also carries the exact data, which replaces everything before KPI changes are compared. */
  async function read(file) {
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
    let restore = null;
    if (wb.Sheets[RAW_SHEET]) {
      try { restore = JSON.parse(XLSX.utils.sheet_to_json(wb.Sheets[RAW_SHEET], { header: 1 }).slice(1).map((r) => r[0] || "").join("")); }
      catch (e) { throw new Error("The hidden _pms sheet in this file is damaged. Import the KPI data sheet from a template instead."); }
      if (!restore.objectives || !restore.kpis || !restore.departments || !restore.employees) throw new Error("This file's _pms sheet isn't PMS data.");
    }
    const name = wb.SheetNames.find((n) => n.trim().toLowerCase() === KPI_SHEET.toLowerCase());
    if (!name && !restore) throw new Error(`This workbook has no “${KPI_SHEET}” sheet. Download the KPI template to see the layout.`);
    const rows = name ? XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: "", raw: true }) : [];
    return { restore, rows, hasKpiSheet: !!name };
  }

  window.PMSExcel = { exportAll, downloadTemplate, read, plan, apply, ready: () => typeof XLSX !== "undefined" };
})();
