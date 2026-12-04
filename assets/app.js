/* PMS mockup – shared helpers and page renderers (no dependencies). */
(function () {
  /* Edits made on the Manage page are kept in this browser and override data.js. */
  const STORE = "pms-data-v4"; /* bumped when the data shape changes */
  const VIEW_YEAR = "pms-view-year"; /* which financial year this browser is looking at */

  /* ---------- financial years ---------- */
  /* These keys are kept per financial year. The loaded year sits at the top level of PMS;
     every other year is parked in PMS.yearData[id], so all pages read the same fields as before. */
  const YEAR_KEYS = ["objectives", "kpis", "directorates", "departments", "units", "employees"];
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const rnd = (v, like) => (Number.isInteger(like) && Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
  const eachKpi = (snap, fn) => { (snap.kpis || []).forEach(fn); ["directorates", "departments", "units", "employees"].forEach((g) => (snap[g] || []).forEach((o) => (o.kpis || []).forEach(fn))); };
  /* A new year built from another one: same structure, targets moved by `pct` %, no actuals yet. */
  function rollYear(snap, pct) {
    const s = clone(snap);
    eachKpi(s, (k) => { const f = 1 + (k.polarity === "down" ? -pct : pct) / 100; k.target = rnd(k.target * f, k.target); k.actual = null; k.history = []; delete k.inA; delete k.inB; });
    return s;
  }
  /* Sample data: a closed prior year (final results) and a planning year (targets only). */
  function sampleYears(P) {
    const cur = {}; YEAR_KEYS.forEach((k) => (cur[k] = P[k]));
    const prior = clone(cur);
    eachKpi(prior, (k) => {
      const dn = k.polarity === "down", a = (k.history || [])[0] ?? k.actual;
      k.target = rnd(k.target * (dn ? 1.05 : 0.95), k.target);
      k.actual = rnd(a * (dn ? 1.02 : 0.97), k.actual);
      k.history = (dn ? [1.12, 1.08, 1.04] : [0.88, 0.92, 0.96]).map((m) => rnd(k.actual * m, k.actual));
      delete k.inA; delete k.inB;
    });
    return { FY2025: prior, FY2027: rollYear(cur, 5) };
  }
  if (window.PMS.years && !window.PMS.yearData) window.PMS.yearData = sampleYears(window.PMS);

  const DEFAULTS = JSON.parse(JSON.stringify(window.PMS));
  try { const saved = localStorage.getItem(STORE); if (saved) Object.assign(window.PMS, JSON.parse(saved)); } catch (e) { /* storage unavailable */ }
  const D = window.PMS;
  const yearOf = (id) => (D.years || []).find((y) => y.id === id);
  const activeYear = () => (D.years || []).find((y) => y.status === "Active") || (D.years || [])[0];
  const viewYear = () => yearOf(D.year) || activeYear();
  const syncPeriod = () => { const y = yearOf(D.year); if (y) D.period = `${y.id} · ${y.quarter}`; };
  function swapYear(id) {
    if (id === D.year || !D.yearData || !D.yearData[id]) return false;
    const cur = {}; YEAR_KEYS.forEach((k) => (cur[k] = D[k]));
    D.yearData[D.year] = cur; Object.assign(D, D.yearData[id]); delete D.yearData[id]; D.year = id; syncPeriod();
    return true;
  }
  /* Run fn with another year's data loaded, then put the viewed year back. */
  function withYear(id, fn) { const back = D.year; if (id === back) return fn(); if (!swapYear(id)) return null; try { return fn(); } finally { swapYear(back); } }
  const yearSnapshot = (id) => clone(id === D.year ? Object.fromEntries(YEAR_KEYS.map((k) => [k, D[k]])) : D.yearData[id]);
  const getPref = () => { try { return localStorage.getItem(VIEW_YEAR); } catch (e) { return null; } };
  function showYear(id) { try { localStorage.setItem(VIEW_YEAR, id); } catch (e) {} swapYear(id); }
  if (D.years) { const want = yearOf(getPref()) ? getPref() : activeYear().id; swapYear(want); syncPeriod(); }

  /* ---------- KPI formula types ---------- */
  /* Every KPI is one of five basic formulas. A and B are the inputs for the current quarter;
     when they are entered, the actual is calculated from them. */
  const FORMULAS = {
    count: { name: "Count", calc: "A", a: "Number counted", b: null,
      eg: "Number of satisfied customers · number of workplace accidents · number of sales",
      use: "The easiest way to put a quantity to what you observe. Works well when the population you observe stays about the same size over time.",
      watch: "When the population grows or shrinks, counts mislead. Use a percentage instead." },
    percent: { name: "Percentage", calc: "A ÷ B × 100", a: "Number with the result", b: "Total population",
      eg: "% of customers who are satisfied · % of employees injured at work · % of sales calls that resulted in a sale",
      use: "Shows how much of a population matches the result, so it stays fair when the population changes size.",
      watch: "Treats the result as yes or no. It doesn't show the degree, such as how satisfied or how badly injured." },
    sum: { name: "Sum / total", calc: "A", a: "Total", b: null,
      eg: "Total time spent on sales calls · total sales revenue invoiced",
      use: "A continuous measure (any value, including decimals) for amounts such as money, time or volume.",
      watch: "Like counts, totals mislead when the scope or opportunity changes size from period to period." },
    average: { name: "Average", calc: "A ÷ B", a: "Sum of values", b: "Number of items or people",
      eg: "Average customer satisfaction rating · average days lost to injury per employee · average revenue per sales call",
      use: "Shows the overall degree or extent of a result, not just whether it happens.",
      watch: "Volatile with small populations (2 or 3 values is next to useless), skewed by outliers and by lopsided distributions. Consider leaving outliers out with a footnote, or using a median." },
    ratio: { name: "Ratio", calc: "A ÷ B", a: "Numerator total (output)", b: "Denominator total (input)",
      eg: "Revenue received ÷ revenue invoiced · revenue ÷ hours spent on the sales calls that generated it",
      use: "Divides one total by another total from the same population, which makes it a good productivity measure (output ÷ input).",
      watch: "Unlike an average, the denominator is another measure, not a count of the population. Make sure both totals cover the same scope and period." }
  };
  function inferFormula(k) {
    const n = String(k.name || "");
    if (/\bper\b|\//i.test(n)) return k.unit === "%" ? "ratio" : "average";
    if (k.unit === "%") return "percent";
    if (k.unit === "#") return "count";
    if (k.unit === "pts") return "average";
    return "sum";
  }
  const formulaOf = (k) => (FORMULAS[k.formula] ? k.formula : inferFormula(k));
  /* The actual from inputs A and B, or null when they're not entered. Shown in the KPI's unit (×100 when the unit is %). */
  function calcFormula(type, a, b, unit) {
    const F = FORMULAS[type] || FORMULAS.sum;
    if (a == null || a === "" || isNaN(a)) return null;
    if (F.b && (b == null || b === "" || isNaN(b) || Number(b) === 0)) return null;
    let v = type === "count" || type === "sum" ? Number(a) : Number(a) / Number(b);
    if (type === "percent" || ((type === "ratio" || type === "average") && unit === "%")) v *= 100;
    return Math.round(v * 100) / 100;
  }
  const calcSteps = (type, unit) => { const F = FORMULAS[type]; return F.calc + ((type === "ratio" || type === "average") && unit === "%" ? " × 100" : ""); };
  /* Give every KPI a formula type (older data and the sample data don't have one). */
  [D, ...Object.values(D.yearData || {})].forEach((snap) => eachKpi(snap, (k) => { if (!FORMULAS[k.formula]) k.formula = inferFormula(k); }));
  const n1 = (v) => (v == null || isNaN(v) ? "–" : v.toFixed(1));
  const pc = (v) => (v == null || isNaN(v) ? "–" : v.toFixed(1) + "%");
  function save() { try { localStorage.setItem(STORE, JSON.stringify(D)); return true; } catch (e) { return false; } }
  function reset() { try { localStorage.removeItem(STORE); localStorage.removeItem(VIEW_YEAR); } catch (e) {} Object.keys(D).forEach((k) => delete D[k]); Object.assign(D, JSON.parse(JSON.stringify(DEFAULTS))); }
  function isEdited() { try { return !!localStorage.getItem(STORE); } catch (e) { return false; } }
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- scoring ---------- */
  const CAP = 120;
  function achievement(k) {
    if (!k.actual && k.actual !== 0) return null;
    const raw = k.polarity === "down" ? (k.target / k.actual) * 100 : (k.actual / k.target) * 100;
    return Math.max(0, Math.min(CAP, raw));
  }
  function weighted(items, scoreFn) {
    let w = 0, s = 0;
    items.forEach((it) => { const v = scoreFn(it); if (v != null) { w += it.weight || 1; s += v * (it.weight || 1); } });
    return w ? s / w : null;
  }
  const status = (v) => (v == null ? "" : v >= 100 ? "green" : v >= 90 ? "amber" : "red");
  const statusLabel = { green: "On track", amber: "At risk", red: "Off track" };
  const pill = (v, label) => `<span class="pill s-${status(v)}">${label || (v == null ? "–" : v.toFixed(0) + "%")}</span>`;
  const bar = (v) => `<div class="bar"><span class="s-${status(v)}" style="width:${Math.min(100, (v || 0) / CAP * 100)}%"></span></div>`;
  const fmt = (n, unit) => {
    if (n == null || n === "" || isNaN(n)) return "–";
    const v = Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 1 });
    if (unit === "$M") return "$" + v + "M";
    if (unit === "$") return "$" + v;
    if (unit === "%") return v + "%";
    if (unit === "#") return v;
    return v + " " + unit;
  };
  const arrow = (k) => (k.polarity === "down" ? "↓" : "↑");

  const kpisOf = (objId) => D.kpis.filter((k) => k.obj === objId);
  const objScore = (o) => weighted(kpisOf(o.id), achievement);
  const perspScore = (p) => avg(D.objectives.filter((o) => o.p === p.id).map(objScore));
  const orgScore = () => avg(D.perspectives.map(perspScore));
  const deptScore = (d) => weighted(d.kpis, achievement);
  const empKpiScore = (e) => weighted(e.kpis, achievement);
  const empCompScore = (e) => { const a = avg((e.competencies || []).map((c) => c[1])); return a == null ? null : a / 5 * 100; };
  const empOverall = (e) => { const k = empKpiScore(e); return k == null ? null : k * 0.7 + (empCompScore(e) || 0) * 0.3; };
  function avg(a) { const v = a.filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; }
  const rating = (v) => (v == null ? [0, "Not rated"] : v >= 110 ? [5, "Outstanding"] : v >= 100 ? [4, "Exceeds"] : v >= 90 ? [3, "Meets"] : v >= 75 ? [2, "Partially meets"] : [1, "Below"]);

  const byId = (arr, id) => arr.find((x) => x.id === id);
  const persp = (id) => byId(D.perspectives, id);
  const initials = (n) => n.split(" ").map((x) => x[0]).join("").slice(0, 2);
  const qs = (k) => new URLSearchParams(location.search).get(k);

  /* ---------- appearance (Manage › Setup › Appearance) ---------- */
  /* Settings left empty fall back to the theme in styles.css (which also has a dark mode). */
  const THEME_VARS = { accent: "--accent", green: "--green", amber: "--amber", red: "--red", yrActive: "--yr-active", yrPlanning: "--yr-planning", yrClosed: "--yr-closed" };
  function applyTheme() {
    const st = document.documentElement.style, s = D.settings || {};
    Object.entries(THEME_VARS).forEach(([k, v]) => (s[k] ? st.setProperty(v, s[k]) : st.removeProperty(v)));
    ["accent", "green", "amber", "red"].forEach((k) => (s[k] ? st.setProperty(`--${k}-soft`, `color-mix(in srgb, ${s[k]} 15%, var(--surface))`) : st.removeProperty(`--${k}-soft`)));
    let icon = document.querySelector("link[rel=icon]");
    if (s.logo) { if (!icon) { icon = document.createElement("link"); icon.rel = "icon"; document.head.append(icon); } icon.href = s.logo; } else if (icon) icon.remove();
  }
  const brandInitials = (name) => (String(name || "PMS").split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "PM");
  const brandHtml = () => `${D.settings && D.settings.logo ? `<img class="brand-logo" src="${esc(D.settings.logo)}" alt="">` : `<span class="brand-mark">${esc(brandInitials(D.company))}</span>`}<span class="brand-name">${esc(D.company)} PMS</span>`;
  function refreshBrand() { document.querySelectorAll(".brand").forEach((b) => (b.innerHTML = brandHtml())); applyTheme(); }
  applyTheme();

  /* ---------- shell ---------- */
  const PAGES = [
    ["index.html", "Dashboard"],
    ["strategic-plan.html", "Strategic plan"],
    ["strategy-map.html", "Strategy maps"],
    ["Scorecards", [["kpis.html", "Corporate"], ["directors.html", "Director"], ["departments.html", "Department / division"], ["units.html", "Unit"], ["individual.html", "Individual"]]],
    ["org-structure.html", "Org chart"],
    ["cascade.html", "Cascade"],
    ["manage.html", "⚙ Manage"]
  ];
  function shell() {
    const here = location.pathname.split("/").pop() || "index.html";
    const header = document.createElement("header");
    header.className = "topbar";
    header.innerHTML = `<div class="topbar-inner">
      <a class="brand" href="index.html">${brandHtml()}</a>
      <nav class="nav">${PAGES.map(([h, t]) => Array.isArray(t)
        ? `<details class="nav-menu"><summary class="${t.some(([x]) => x === here) ? "active" : ""}">${h} ▾</summary><div class="nav-pop">${t.map(([x, l], i) => `<a href="${x}" class="${x === here ? "active" : ""}"><span class="lvl-n">${i + 1}</span>${l}</a>`).join("")}</div></details>`
        : `<a href="${h}" class="${h === here ? "active" : ""}">${t}</a>`).join("")}</nav>
      ${D.years ? `<label class="period year-pick" title="Financial year"><span class="sr-only">Financial year</span><select id="yearSel">${D.years.map((y) => `<option value="${esc(y.id)}" ${y.id === D.year ? "selected" : ""}>${esc(y.id)} · ${esc(y.quarter)}${y.status === "Active" ? "" : " · " + y.status.toLowerCase()}</option>`).join("")}</select></label>` : `<span class="period">${esc(D.period)}</span>`}</div>`;
    document.body.prepend(header);
    if ($("#yearSel")) $("#yearSel").onchange = (e) => { showYear(e.target.value); location.reload(); };
    const vy = viewYear(), ay = activeYear();
    if (vy && vy.status === "Closed") document.body.classList.add("year-closed");
    if (vy && ay && vy.id !== ay.id) {
      const b = document.createElement("div");
      b.className = "year-banner yb-" + vy.status.toLowerCase();
      b.innerHTML = `<div class="year-banner-inner"><b>You're viewing ${esc(vy.id)}</b><span>${vy.status === "Closed" ? "This year is closed: results are final and read-only." : "This year is in planning: targets are set, actuals come in once it starts."}</span><button class="btn ghost sm" id="yearBack">Back to ${esc(ay.id)} (active)</button></div>`;
      header.after(b);
      $("#yearBack").onclick = () => { showYear(ay.id); location.reload(); };
    }
    document.addEventListener("click", (e) => document.querySelectorAll(".nav-menu[open]").forEach((m) => !m.contains(e.target) && m.removeAttribute("open")));
    const f = document.createElement("footer");
    f.innerHTML = (isEdited() ? 'Showing your edited data, saved in this browser · <a href="manage.html">Manage</a><br>' : "Static mockup with sample data · ") + "Scores: achievement capped at 120%, green ≥100%, amber ≥90%, red <90%.";
    document.body.append(f);
  }

  /* ---------- pages ---------- */
  const pages = {};

  pages.dashboard = function () {
    const org = orgScore();
    const objs = D.objectives.map((o) => ({ o, s: objScore(o) }));
    const counts = { green: 0, amber: 0, red: 0 };
    objs.forEach((x) => counts[status(x.s)]++);
    const atRisk = D.kpis.map((k) => ({ k, a: achievement(k) })).filter((x) => x.a < 100).sort((a, b) => a.a - b.a).slice(0, 6);
    const rankRows = ["director", "department", "unit"].flatMap((key) => LV[key].list().map((x) => ({ lv: LV[key], x, s: entScore(x) })).sort((a, b) => b.s - a.s));
    $("#app").innerHTML = `
      <a class="cs-banner" href="kpis.html"><span class="cs-banner-title">Corporate scorecard</span>
        ${["green", "amber", "red"].map((st) => `<span class="pill s-${st}">${D.kpis.filter((k) => status(achievement(k)) === st).length} ${statusLabel[st].toLowerCase()}</span>`).join("")}
        <span class="muted small">${D.kpis.length} KPIs across ${D.objectives.length} objectives</span><span class="go">Open scorecard →</span></a>
      <div class="grid grid-4">
        <div class="card"><div class="stat-label">Organisation score</div><div class="stat-value">${pc(org)}</div>${pill(org, statusLabel[status(org)])}</div>
        ${D.perspectives.map((p) => { const s = perspScore(p); return `<a class="card card-link" href="kpis.html?p=${p.id}" style="border-top:3px solid ${p.color}"><div class="stat-label">${p.name}</div><div class="stat-value">${pc(s)}</div>${bar(s)}</a>`; }).join("")}
      </div>
      <div class="grid grid-2" style="margin-top:16px">
        <div class="card"><h2>Strategic objectives</h2>
          <div class="toolbar small" style="margin-bottom:10px">${pill(100, counts.green + " on track")}${pill(95, counts.amber + " at risk")}${pill(0, counts.red + " off track")}</div>
          <div class="table-wrap"><table><thead><tr><th>Objective</th><th>Owner</th><th class="num">Score</th><th style="width:90px"></th></tr></thead><tbody>
          ${objs.map(({ o, s }) => `<tr><td><span class="tag">${o.id}</span> ${esc(o.name)}</td><td class="muted">${o.owner}</td><td class="num">${pill(s)}</td><td>${bar(s)}</td></tr>`).join("")}
          </tbody></table></div></div>
        <div class="stack">
          <div class="card"><h2>Scorecard ranking</h2><div class="table-wrap"><table><thead><tr><th>Scorecard</th><th>Level</th><th>Led by</th><th class="num">Score</th></tr></thead><tbody>
            ${rankRows.map(({ lv, x, s }) => `<tr><td><a href="${entHref(lv, x)}">${esc(x.name)}</a></td><td><span class="lvl-badge">${lv.short}</span></td><td class="muted">${esc(lv.head(x))}</td><td class="num">${pill(s)}</td></tr>`).join("")}
          </tbody></table></div></div>
          <div class="card"><h2>KPIs needing attention</h2><div class="table-wrap"><table><thead><tr><th>KPI</th><th class="num">Target</th><th class="num">Actual</th><th class="num">Ach.</th></tr></thead><tbody>
            ${atRisk.map(({ k, a }) => `<tr><td>${esc(k.name)} <span class="muted small">${arrow(k)}</span></td><td class="num">${fmt(k.target, k.unit)}</td><td class="num">${fmt(k.actual, k.unit)}</td><td class="num">${pill(a)}</td></tr>`).join("")}
          </tbody></table></div></div>
        </div>
      </div>`;
  };

  /* ---------- strategy maps (corporate, director, department / division) ---------- */
  const MAP_LEVELS = { corporate: "Corporate", director: "Director", department: "Department / division" };
  const mapEnts = (l) => (l === "corporate" ? [{ id: "CORP", name: D.company, head: D.ceo.name, objectives: D.objectives, kpis: D.kpis }] : l === "director" ? D.directorates || [] : D.departments || []);
  const mapObjScore = (l, ent, o) => (l === "corporate" ? objScore(o) : weighted((ent.kpis || []).filter((k) => k.obj === o.id), achievement));
  const mapKpis = (l, ent, o) => (l === "corporate" ? kpisOf(o.id) : (ent.kpis || []).filter((k) => k.obj === o.id));
  function mapParent(l, ent, o) {
    if (l === "director") { const p = byId(D.objectives, o.parent); return p && { l: "corporate", ent: mapEnts("corporate")[0], o: p }; }
    if (l === "department") { const r = directorateOf(ent), p = r && byId(r.objectives || [], o.parent); return p && { l: "director", ent: r, o: p }; }
    return null;
  }
  function mapChildren(l, ent, o) {
    const from = l === "corporate" ? (D.directorates || []).map((x) => ["director", x]) : l === "director" ? D.departments.filter((d) => d.directorate === ent.id).map((x) => ["department", x]) : [];
    return from.flatMap(([cl, x]) => (x.objectives || []).filter((c) => c.parent === o.id).map((c) => ({ l: cl, ent: x, o: c })));
  }
  const mapHref = (l, ent, o) => `strategy-map.html?l=${l}${l === "corporate" ? "" : "&id=" + encodeURIComponent(ent.id)}${o ? "&o=" + encodeURIComponent(o.id) : ""}`;
  const mapEntName = (l, ent) => (l === "corporate" ? "Corporate" : ent.name);
  const scHref = (l, ent) => entHref(LV[l], ent);

  pages.strategyMap = function () {
    const app = $("#app");
    const l = MAP_LEVELS[qs("l")] ? qs("l") : "corporate", ents = mapEnts(l);
    const ent = byId(ents, qs("id")) || ents[0];
    if (!ent) { app.innerHTML = `<div class="card muted">No ${MAP_LEVELS[l].toLowerCase()} strategy maps yet. <a href="manage.html">Add one in Manage</a>.</div>`; return; }
    const objs = ent.objectives || [], isCorp = l === "corporate";
    const parentMap = l === "director" ? { l: "corporate", ent: mapEnts("corporate")[0] } : l === "department" && directorateOf(ent) ? { l: "director", ent: directorateOf(ent) } : null;
    const owner = l === "director" ? ent.director : l === "department" ? ent.head : D.ceo.name;
    const mapScore = avg(D.perspectives.map((p) => avg(objs.filter((o) => o.p === p.id).map((o) => mapObjScore(l, ent, o)))));
    app.innerHTML = `
      <div class="card map-switch">
        <div class="seg" id="mlevel">${Object.entries(MAP_LEVELS).map(([k, t], i) => `<a href="${mapHref(k, mapEnts(k)[0])}" class="${k === l ? "on" : ""}"><span class="lvl-n">${i + 1}</span>${t}</a>`).join("")}</div>
        ${isCorp ? "" : `<select id="ment" aria-label="Choose ${MAP_LEVELS[l].toLowerCase()}">${ents.map((x) => `<option value="${esc(x.id)}" ${x.id === ent.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>`}
        <span class="map-score">Map score ${pill(mapScore)}</span>
        <a class="btn ghost" href="${scHref(l, ent)}">▦ ${MAP_LEVELS[l]} scorecard</a>
        <a class="btn ghost" href="manage.html?t=${isCorp ? "objectives" : l === "director" ? "dirObjs" : "deptObjs"}${isCorp ? "" : "&f=" + encodeURIComponent(ent.id)}">✎ Edit objectives</a>
      </div>
      <div class="grid grid-side">
      <div class="card">
        <div class="vision">${isCorp ? `<a href="strategic-plan.html" style="color:inherit">Vision: ${esc(D.vision)}</a>`
          : `<div class="map-title">${esc(ent.name)} <span class="muted">· ${MAP_LEVELS[l]} strategy map · ${esc(owner)}</span></div>${parentMap ? `<div class="small muted">Contributes to the <a href="${mapHref(parentMap.l, parentMap.ent)}">${esc(mapEntName(parentMap.l, parentMap.ent))} strategy map</a></div>` : ""}`}</div>
        <div class="smap" id="smap"><svg class="links" id="links"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--muted)"/></marker></defs></svg>
        ${D.perspectives.map((p) => { const po = objs.filter((o) => o.p === p.id); return `<div class="band"><div class="band-label" style="background:${p.color}">${p.name}</div><div class="band-objs">
          ${po.map((o) => { const sc = mapObjScore(l, ent, o), par = mapParent(l, ent, o); return `<div class="obj st-${status(sc)}" data-id="${esc(o.id)}" tabindex="0"><div class="obj-id">${esc(o.id)}${par ? ` <span class="obj-up" title="Contributes to ${esc(par.o.name)}">↑ ${esc(par.o.id)}</span>` : ""}</div><div class="obj-name">${esc(o.name)}</div>${pill(sc)}</div>`; }).join("") || '<span class="muted small band-empty">No objectives in this perspective</span>'}
        </div></div>`; }).join("")}
        </div>
        <div class="legend"><span>Arrows show cause and effect: a lower objective drives the one above it.</span>${isCorp ? "" : "<span>↑ shows the objective it contributes to one level up.</span>"}<span>Click an objective for its KPIs and links.</span></div>
      </div>
      <div class="card" id="panel"></div></div>`;
    const drawLinks = () => {
      const svg = $("#links"), box = $("#smap").getBoundingClientRect();
      svg.querySelectorAll("path.l").forEach((p) => p.remove());
      const sel = $(".obj.selected")?.dataset.id;
      objs.forEach((o) => (o.drivers || []).forEach((from) => {
        const ea = $(`.obj[data-id="${from}"]`), eb = $(`.obj[data-id="${o.id}"]`);
        if (!ea || !eb) return;
        const a = ea.getBoundingClientRect(), b = eb.getBoundingClientRect();
        const x1 = a.left + a.width / 2 - box.left, y1 = a.top - box.top, x2 = b.left + b.width / 2 - box.left, y2 = b.bottom - box.top;
        const my = (y1 + y2) / 2;
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("class", "l");
        p.setAttribute("d", y1 > y2 ? `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2 + 2}` : `M${a.right - box.left},${a.top + a.height / 2 - box.top} L${b.left - box.left - 2},${b.top + b.height / 2 - box.top}`);
        const hot = sel && (sel === o.id || sel === from);
        p.setAttribute("stroke", hot ? "var(--accent)" : "var(--muted)");
        p.setAttribute("stroke-opacity", sel && !hot ? ".2" : ".7");
        p.setAttribute("stroke-width", hot ? "2.5" : "1.5");
        p.setAttribute("fill", "none");
        p.setAttribute("marker-end", "url(#ah)");
        svg.append(p);
      }));
    };
    const select = (id) => {
      document.querySelectorAll(".obj").forEach((el) => el.classList.toggle("selected", el.dataset.id === id));
      const o = byId(objs, id); if (!o) return;
      const p = persp(o.p), sc = mapObjScore(l, ent, o), ks = mapKpis(l, ent, o), par = mapParent(l, ent, o), kids = mapChildren(l, ent, o);
      const lvNext = l === "corporate" ? "directors" : "departments / divisions";
      $("#panel").innerHTML = `<div class="breadcrumb"><span style="color:${p ? p.color : "inherit"}">●</span> ${p ? p.name : ""} · ${MAP_LEVELS[l]} map</div><h2><span class="tag">${esc(o.id)}</span> ${esc(o.name)}</h2>
        <p class="muted small">Owner: ${esc(o.owner || owner)} · Score ${pill(sc)}</p>
        ${par ? `<div class="map-link up"><span class="lvl-badge">Contributes to</span><a href="${mapHref(par.l, par.ent, par.o)}"><b>${esc(par.o.id)} ${esc(par.o.name)}</b></a><span class="muted small">${esc(mapEntName(par.l, par.ent))} map</span>${pill(mapObjScore(par.l, par.ent, par.o))}</div>` : ""}
        ${isCorp ? (D.goals || []).filter((g) => g.objectives.includes(o.id)).map((g) => `<div class="map-link up"><span class="lvl-badge">Plan goal</span><a href="strategic-plan.html#${g.id}"><b>${g.id} ${esc(g.name)}</b></a></div>`).join("") : ""}
        <h3 style="margin-top:14px">KPIs on the ${MAP_LEVELS[l].toLowerCase()} scorecard</h3>
        ${ks.map((k) => { const a = achievement(k); return `<a class="map-kpi" href="${scHref(l, ent)}${scHref(l, ent).includes("?") ? "&" : "?"}k=${encodeURIComponent(k.id)}"><div style="display:flex;justify-content:space-between;gap:8px"><span>${esc(k.name)} <span class="muted small">${arrow(k)} · w${k.weight}%</span></span>${pill(a)}</div>
          <div class="muted small">Target ${fmt(k.target, k.unit)} · Actual ${fmt(k.actual, k.unit)}</div>${bar(a)}</a>`; }).join("") || '<p class="muted small">No KPIs measure this objective yet.</p>'}
        ${l !== "department" ? `<h3 style="margin-top:14px">Supported by ${lvNext}</h3>${kids.length ? kids.map((c) => `<div class="map-link"><span class="lvl-badge">${esc(c.ent.name)}</span><a href="${mapHref(c.l, c.ent, c.o)}">${esc(c.o.id)} ${esc(c.o.name)}</a>${pill(mapObjScore(c.l, c.ent, c.o))}</div>`).join("") : `<p class="muted small">No ${lvNext} objectives linked yet.</p>`}` : ""}
        <p class="small" style="margin-top:16px">${isCorp ? `<a href="cascade.html?o=${o.id}">View full KPI cascade →</a>` : `<a href="${scHref(l, ent)}">Open ${esc(ent.name)} scorecard →</a>`}</p>`;
      history.replaceState(null, "", mapHref(l, ent, o));
      drawLinks();
    };
    document.querySelectorAll(".obj").forEach((el) => { el.onclick = () => select(el.dataset.id); el.onkeydown = (e) => e.key === "Enter" && select(el.dataset.id); });
    if ($("#ment")) $("#ment").onchange = (e) => (location.href = mapHref(l, byId(ents, e.target.value)));
    window.addEventListener("resize", drawLinks);
    const first = byId(objs, qs("o")) || objs[0];
    if (first) select(first.id); else { $("#panel").innerHTML = `<p class="muted">No objectives on this map yet. <a href="manage.html?t=${isCorp ? "objectives" : l === "director" ? "dirObjs" : "deptObjs"}&add=1">Add one</a>.</p>`; drawLinks(); }
  };

  /* ---------- levels & cascade ---------- */
  const LEVELS = [
    { key: "corporate", name: "Corporate", short: "Corporate", page: "kpis.html", param: "", manage: "kpis", list: () => [{ id: "CORP", name: D.company, head: D.ceo.name, title: D.ceo.title, kpis: D.kpis }], head: (x) => x.head, role: () => D.ceo.title },
    { key: "director", name: "Director", short: "Director", page: "directors.html", param: "d", manage: "dirKpis", list: () => D.directorates || [], head: (x) => x.director, role: (x) => x.title || "Director" },
    { key: "department", name: "Department / division", short: "Department", page: "departments.html", param: "d", manage: "deptKpis", list: () => D.departments || [], head: (x) => x.head, role: () => "Head of department" },
    { key: "unit", name: "Unit", short: "Unit", page: "units.html", param: "u", manage: "unitKpis", list: () => D.units || [], head: (x) => x.head, role: () => "Unit head" },
    { key: "individual", name: "Individual", short: "Individual", page: "individual.html", param: "e", manage: "indKpis", list: () => D.employees || [], head: (x) => x.name, role: (x) => x.title }
  ];
  const LV = Object.fromEntries(LEVELS.map((l, i) => [l.key, { ...l, i }]));
  const entHref = (lv, ent) => (lv.param ? `${lv.page}?${lv.param}=${encodeURIComponent(ent.id)}` : lv.page);
  const allKpis = () => LEVELS.flatMap((lv) => lv.list().flatMap((ent) => (ent.kpis || []).map((k) => ({ k, lv: LV[lv.key], ent }))));
  const findK = (id) => allKpis().find((x) => x.k.id === id);
  const childrenOf = (id) => allKpis().filter((x) => x.k.parent === id);
  function chain(k) { const out = []; let cur = k, n = 0; while (cur && cur.parent && n++ < 12) { const f = findK(cur.parent); if (!f) break; out.push(f); cur = f.k; } return out; }
  function objOf(k) { if (k.obj) { const o = byId(D.objectives, k.obj); if (o) return o; } const top = chain(k).pop(); return top && top.k.obj ? byId(D.objectives, top.k.obj) : null; }
  const perspOf = (k) => { const o = objOf(k); return o ? persp(o.p) : null; };
  const entScore = (ent) => weighted(ent.kpis || [], achievement);
  const directorateOf = (dept) => byId(D.directorates || [], dept && dept.directorate);
  const unitOf = (e) => byId(D.units || [], e.orgUnit);
  function orgPath(lvKey, ent) {
    const path = [["Corporate", "kpis.html"]];
    const add = (lv, x) => x && path.push([x.name, entHref(LV[lv], x)]);
    if (lvKey === "department") add("director", directorateOf(ent));
    if (lvKey === "unit") { const d = byId(D.departments, ent.dept); add("director", directorateOf(d)); add("department", d); }
    if (lvKey === "individual") { const d = byId(D.departments, ent.dept); add("director", directorateOf(d)); add("department", d); add("unit", unitOf(ent)); }
    return path;
  }
  function subScorecards(lvKey, ent) {
    const m = (lv, x) => ({ lv: LV[lv], x });
    if (lvKey === "corporate") return (D.directorates || []).map((x) => m("director", x));
    if (lvKey === "director") return D.departments.filter((d) => d.directorate === ent.id).map((x) => m("department", x));
    if (lvKey === "department") return [...(D.units || []).filter((u) => u.dept === ent.id).map((x) => m("unit", x)), ...D.employees.filter((e) => e.dept === ent.id && !e.orgUnit).map((x) => m("individual", x))];
    if (lvKey === "unit") return D.employees.filter((e) => e.orgUnit === ent.id).map((x) => m("individual", x));
    return [];
  }

  /* ---------- shared scorecard dashboard (all five levels) ---------- */
  const hist = (k) => [...(k.history || []), ...(k.actual == null ? [] : [k.actual])];
  const prevVal = (k) => (k.history && k.history.length ? k.history[k.history.length - 1] : null);
  const achAt = (k, v) => (v == null ? null : achievement({ ...k, actual: v }));
  const kpiDelta = (k) => { const pv = prevVal(k); return pv == null ? null : achievement(k) - achAt(k, pv); };
  const quarterLabels = (n) => Array.from({ length: n }, (_, i) => { const q = nowQuarter() - (n - 1 - i), y = D.plan.start + Math.floor(q / 4); return `Q${((q % 4) + 4) % 4 + 1} ’${String(y).slice(2)}`; });
  const prevObjScore = (o) => weighted(kpisOf(o.id), (k) => achAt(k, prevVal(k)));
  const prevPerspScore = (p) => avg(D.objectives.filter((o) => o.p === p.id).map(prevObjScore));
  const prevOrgScore = () => avg(D.perspectives.map(prevPerspScore));
  const entPrev = (ent) => weighted(ent.kpis || [], (k) => achAt(k, prevVal(k)));
  const deltaHtml = (d, suffix = " pts vs last quarter") => d == null || isNaN(d) ? '<span class="cs-delta">No history</span>'
    : `<span class="cs-delta ${d > 0.05 ? "good" : d < -0.05 ? "bad" : ""}">${d > 0.05 ? "▲" : d < -0.05 ? "▼" : "■"} ${Math.abs(d).toFixed(1)}${suffix}</span>`;
  function ring(v, size = 120, stroke = 12) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = Math.min(1, (v || 0) / CAP), st = status(v) || "none";
    return `<svg class="cs-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" class="ring-${st}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
  }
  function spark(k, w = 220, h = 56, big = false) {
    const vals = hist(k), labels = quarterLabels(vals.length);
    if (vals.length < 2) return `<div class="cs-nospark">No history yet</div>`;
    const padX = big ? 36 : 4, padY = big ? 18 : 6, all = [...vals, k.target], min = Math.min(...all), max = Math.max(...all), span = max - min || 1;
    const X = (i) => padX + (i * (w - padX * 2)) / (vals.length - 1), Y = (v) => h - padY - ((v - min) / span) * (h - padY * 2);
    const pts = vals.map((v, i) => `${X(i)},${Y(v)}`).join(" "), st = status(achievement(k)) || "none";
    const area = `${X(0)},${h - padY} ${pts} ${X(vals.length - 1)},${h - padY}`;
    return `<svg class="cs-spark ${big ? "big" : ""}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(k.name)} over the last ${vals.length} quarters">
      <polygon points="${area}" class="area-${st}"/>
      <line x1="${padX}" x2="${w - padX}" y1="${Y(k.target)}" y2="${Y(k.target)}" class="target-line"/>
      ${big ? `<text x="${w - padX + 4}" y="${Y(k.target) + 4}" class="cs-axis">Target</text>` : ""}
      <polyline points="${pts}" class="line-${st}" fill="none" vector-effect="non-scaling-stroke"/>
      ${vals.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="${big ? 4.5 : i === vals.length - 1 ? 3 : 0}" class="dot-${st}"><title>${labels[i]}: ${fmt(v, k.unit)}</title></circle>`).join("")}
      ${big ? vals.map((v, i) => `<text x="${X(i)}" y="${h - 2}" text-anchor="middle" class="cs-axis">${labels[i]}</text><text x="${X(i)}" y="${Y(v) - 9}" text-anchor="middle" class="cs-val">${fmt(v, k.unit)}</text>`).join("") : ""}</svg>`;
  }
  function bullet(k) {
    const a = achievement(k) || 0;
    return `<div class="cs-bullet" title="${pc(a)} of target"><span class="fill s-${status(a)}" style="width:${(a / CAP) * 100}%"></span><span class="mark" style="left:${(100 / CAP) * 100}%"></span></div>`;
  }
  function supports(k) {
    const co = k.obj && byId(D.objectives, k.obj); if (co) return `${co.id} ${co.name}`;
    const p = findK(k.parent); return p ? `↳ ${p.lv.short}: ${p.k.name}` : "Not linked";
  }
  function kpiCard(k) {
    const a = achievement(k), d = kpiDelta(k), pv = prevVal(k);
    return `<button class="cs-card st-${status(a)}" data-kpi="${esc(k.id)}">
      <div class="cs-card-top"><span class="tag">${esc(k.id)}</span><span class="cs-obj" title="${esc(supports(k))}">${esc(supports(k))}</span>${pill(a)}</div>
      <div class="cs-card-name">${esc(k.name)}</div>
      <div class="cs-card-nums"><span class="cs-actual">${fmt(k.actual, k.unit)}</span><span class="muted small">target ${fmt(k.target, k.unit)} ${arrow(k)}</span></div>
      ${bullet(k)}
      ${spark(k)}
      <div class="cs-card-foot">${deltaHtml(d, " pts")}<span class="muted small">${pv != null ? "was " + fmt(pv, k.unit) + " · " : ""}${k.freq ? k.freq + " · " : ""}w${k.weight}%</span></div>
    </button>`;
  }
  function formulaBox(k) {
    const t = formulaOf(k), F = FORMULAS[t], hasIn = k.inA != null && k.inA !== "";
    const calc = hasIn ? calcFormula(t, k.inA, k.inB, k.unit) : null;
    return `<div class="fx-box"><div class="fx-head"><span class="fx-badge">${esc(F.name)}</span><b>How it's measured</b><code class="fx-calc">${esc(calcSteps(t, k.unit))}</code></div>
      ${hasIn ? `<div class="fx-inputs"><span><span class="muted small">A · ${esc(k.aLabel || F.a)}</span><b>${fmt(Number(k.inA), "#")}</b></span>${F.b ? `<span class="fx-op">÷</span><span><span class="muted small">B · ${esc(k.bLabel || F.b)}</span><b>${fmt(Number(k.inB), "#")}</b></span>` : ""}<span class="fx-op">=</span><span><span class="muted small">This quarter</span><b>${calc == null ? "–" : fmt(calc, k.unit)}</b></span></div>`
        : `<p class="muted small" style="margin:6px 0">A: ${esc(k.aLabel || F.a)}${F.b ? ` · B: ${esc(k.bLabel || F.b)}` : ""}. No inputs entered for this quarter; the actual was entered directly.</p>`}
      <p class="small" style="margin:6px 0 2px"><b>Use it when:</b> ${esc(F.use)}</p><p class="small muted" style="margin:0"><b>Watch out:</b> ${esc(F.watch)}</p></div>`;
  }

  function kpiDrawer(k, lv, ent) {
    const o = objOf(k), p = o && persp(o.p), a = achievement(k), up = chain(k), kids = childrenOf(k.id), next = LEVELS[lv.i + 1];
    const gap = k.polarity === "down" ? k.actual - k.target : k.target - k.actual;
    const row = (x) => `<a class="cs-person" href="${entHref(x.lv, x.ent)}"><span class="lvl-badge">${x.lv.short}</span><span><b>${esc(x.lv.key === "corporate" ? "Corporate" : x.ent.name)}</b><br><span class="muted small">${esc(x.k.name)} · ${fmt(x.k.actual, x.k.unit)} / ${fmt(x.k.target, x.k.unit)}</span></span>${pill(achievement(x.k))}</a>`;
    return `<div class="cs-drawer-head"><div><div class="breadcrumb">${p ? `<span style="color:${p.color}">●</span> ${p.name} › ` : ""}${o ? `<a href="strategy-map.html?o=${o.id}">${o.id} ${esc(o.name)}</a>` : "Not linked to an objective"}</div>
        <h2 style="margin:4px 0 0"><span class="tag">${esc(k.id)}</span> ${esc(k.name)}</h2><div class="muted small">${lv.short} scorecard · ${esc(lv.key === "corporate" ? D.company : ent.name)}</div></div><button class="icon-btn" id="dclose" aria-label="Close">✕</button></div>
      <div class="cs-drawer-stats">
        <div><span class="stat-label">Actual</span><b>${fmt(k.actual, k.unit)}</b></div>
        <div><span class="stat-label">Target</span><b>${fmt(k.target, k.unit)}</b></div>
        <div><span class="stat-label">Achievement</span><b>${pill(a)}</b></div>
        <div><span class="stat-label">${gap > 0 ? "Gap to target" : "Ahead of target"}</span><b>${fmt(Math.round(Math.abs(gap) * 10) / 10, k.unit)}</b></div>
      </div>
      <div class="cs-drawer-chart">${spark(k, 560, 200, true)}</div>
      ${(() => { const lo = !byId(D.objectives, k.obj || "") && (ent.objectives || []).find((x) => x.id === k.obj); return lo ? `<div class="map-link up" style="margin-bottom:10px"><span class="lvl-badge">Measures</span><a href="${mapHref(lv.key, ent, lo)}"><b>${esc(lo.id)} ${esc(lo.name)}</b></a><span class="muted small">${esc(ent.name)} strategy map</span></div>` : ""; })()}
      <p class="muted small">${k.polarity === "down" ? "↓ Lower is better" : "↑ Higher is better"}${k.freq ? " · Measured " + k.freq.toLowerCase() : ""} · Weight ${k.weight}% of this scorecard</p>
      ${formulaBox(k)}
      ${up.length ? `<h3>Line of sight (contributes to)</h3><div class="cs-people">${up.map(row).join("")}${o ? `<a class="cs-person" href="strategy-map.html?o=${o.id}"><span class="lvl-badge">Objective</span><span><b>${o.id} ${esc(o.name)}</b><br><span class="muted small">${p ? p.name : ""} · owner ${esc(o.owner)}</span></span>${pill(objScore(o))}</a>` : ""}</div>` : ""}
      ${next ? `<h3 style="margin-top:14px">Cascaded to</h3>${kids.length ? `<div class="cs-people">${kids.map(row).join("")}</div>` : `<p class="muted small">Not cascaded to the ${next.name.toLowerCase()} level yet.</p>`}` : ""}
      <div class="toolbar" style="margin-top:18px"><a class="btn" href="manage.html?t=${lv.manage}&edit=${encodeURIComponent(k.id)}">✎ Edit KPI, target or history</a>${next ? `<a class="btn ghost" href="manage.html?t=${next.manage}&add=1">+ Cascade to ${next.name.toLowerCase()}</a>` : ""}</div>`;
  }

  function scorecardPage(lvKey, extras) {
    const lv = LV[lvKey], list = lv.list(), isCorp = lvKey === "corporate";
    const ent = isCorp ? list[0] : byId(list, qs(lv.param)) || (lvKey === "individual" ? list[1] : null) || list[0];
    if (!ent) { $("#app").innerHTML = `<div class="card muted">No ${lv.name.toLowerCase()} scorecards yet. <a href="manage.html">Add one in Manage</a>.</div>`; return; }
    const kpis = ent.kpis || [];
    const VIEW = "pms-cs-view";
    const state = { p: qs("p") || "", st: "", q: "", sort: "perspective", view: (() => { try { return localStorage.getItem(VIEW) || "cards"; } catch (e) { return "cards"; } })() };
    const score = isCorp ? orgScore() : entScore(ent), prev = isCorp ? prevOrgScore() : entPrev(ent);
    const kp = (p) => kpis.filter((k) => perspOf(k)?.id === p.id);
    const pScore = (p) => (isCorp ? perspScore(p) : weighted(kp(p), achievement));
    const pPrev = (p) => (isCorp ? prevPerspScore(p) : weighted(kp(p), (k) => achAt(k, prevVal(k))));
    const counts = { green: 0, amber: 0, red: 0 }; kpis.forEach((k) => counts[status(achievement(k))]++);
    const mom = { up: 0, down: 0, flat: 0 }; kpis.forEach((k) => { const d = kpiDelta(k); mom[d == null || Math.abs(d) < 0.05 ? "flat" : d > 0 ? "up" : "down"]++; });
    const worst = kpis.map((k) => ({ k, a: achievement(k) })).sort((x, y) => x.a - y.a).slice(0, 3);
    const total = kpis.length || 1, subs = subScorecards(lvKey, ent), base = lv.param ? `${lv.param}=${encodeURIComponent(ent.id)}` : "";
    const headName = lv.head(ent), path = orgPath(lvKey, ent), scoreLabel = lvKey === "individual" ? "KPI score" : `${lv.short} score`;
    const head = isCorp ? "" : `<div class="card sc-head">
        <div class="profile"><div class="avatar">${initials(headName || "?")}</div><div>
          <div class="breadcrumb">${path.map(([t, h]) => `<a href="${h}">${esc(t)}</a>`).join(" › ")}</div>
          <h2 class="sc-name">${esc(ent.name)}${lvKey !== "individual" ? ` <span class="muted sc-lvl">${lv.name} scorecard</span>` : ""}</h2>
          <div class="muted small">${lvKey === "individual" ? `${esc(ent.title)} · reports to ${esc(ent.manager)}` : `${esc(lv.role(ent))}: <b>${esc(headName)}</b>`} · <span class="tag">${esc(ent.id)}</span> · ${kpis.length} KPIs</div></div></div>
        <div class="sc-actions"><select id="esel" aria-label="Choose ${lv.name.toLowerCase()}">${list.map((x) => `<option value="${esc(x.id)}" ${x.id === ent.id ? "selected" : ""}>${esc(x.name)}${lvKey === "individual" ? ", " + esc(x.title) : ""}</option>`).join("")}</select>
          <a class="btn ghost" href="manage.html?t=${lv.manage}&f=${encodeURIComponent(ent.id)}">✎ Edit KPIs</a></div></div>`;
    $("#app").innerHTML = `${head}
      <div class="cs-hero">
        <div class="card cs-score">${ring(score, 132, 13)}<div class="cs-score-txt"><span class="stat-label">${scoreLabel}</span><b>${pc(score)}</b>${pill(score, statusLabel[status(score)] || (score == null ? "No results yet" : "–"))}${deltaHtml(score == null || prev == null ? null : score - prev)}</div></div>
        <div class="card"><span class="stat-label">KPI status</span>
          <div class="cs-stack">${["green", "amber", "red"].map((st) => `<span class="s-${st}" style="flex:${counts[st]}" title="${counts[st]} ${statusLabel[st]}"></span>`).join("")}</div>
          <div class="cs-legend">${["green", "amber", "red"].map((st) => `<button class="cs-leg" data-st="${st}"><i class="s-${st}"></i><b>${counts[st]}</b> ${statusLabel[st]}<span class="muted">${Math.round((counts[st] / total) * 100)}%</span></button>`).join("")}</div></div>
        <div class="card"><span class="stat-label">Momentum vs last quarter</span>
          <div class="cs-mom"><div><b class="good">▲ ${mom.up}</b><span class="muted small">improving</span></div><div><b class="bad">▼ ${mom.down}</b><span class="muted small">declining</span></div><div><b>■ ${mom.flat}</b><span class="muted small">no change</span></div></div></div>
        <div class="card"><span class="stat-label">Needs attention</span>
          <ul class="cs-worst">${worst.map(({ k, a }) => `<li><button data-kpi="${esc(k.id)}">${esc(k.name)}</button>${pill(a)}</li>`).join("") || '<li class="muted small">No KPIs yet</li>'}</ul></div>
      </div>
      <div class="cs-persp">${D.perspectives.map((p) => { const sc = pScore(p), n = isCorp ? D.kpis.filter((k) => byId(D.objectives, k.obj)?.p === p.id).length : kp(p).length; return `<button class="card cs-pcard ${n ? "" : "empty"}" data-p="${p.id}" style="--pc:${p.color}">
        ${ring(sc, 64, 8)}<div><span class="cs-pname">${esc(p.name)}</span><b>${pc(sc)}</b>${n ? deltaHtml(sc == null ? null : sc - pPrev(p), " pts") : ""}
        <span class="muted small">${n} KPI${n === 1 ? "" : "s"}${isCorp ? ` · ${D.objectives.filter((o) => o.p === p.id).length} objectives` : ""}</span></div></button>`; }).join("")}</div>
      <div class="card cs-controls">
        <div class="seg" id="fp"><button data-v="">All</button>${D.perspectives.map((p) => `<button data-v="${p.id}">${esc(p.name)}</button>`).join("")}</div>
        <div class="seg" id="fs"><button data-v="">Any status</button>${["green", "amber", "red"].map((st) => `<button data-v="${st}"><i class="dot s-${st}"></i>${statusLabel[st]}</button>`).join("")}</div>
        <input id="fq" type="search" placeholder="Search KPIs…">
        <select id="fsort" aria-label="Sort"><option value="perspective">Group by perspective</option><option value="worst">Lowest achievement first</option><option value="best">Highest achievement first</option><option value="trend">Biggest decline first</option></select>
        <div class="seg" id="fview"><button data-v="cards">▦ Cards</button><button data-v="table">☰ Table</button></div>
        ${MAP_LEVELS[lvKey] ? `<a class="btn ghost" href="${mapHref(lvKey, isCorp ? mapEnts("corporate")[0] : ent)}">◈ Strategy map</a>` : ""}
        <a class="btn" href="manage.html?t=${lv.manage}${isCorp ? "" : "&f=" + encodeURIComponent(ent.id)}&add=1">+ Add KPI</a>
      </div>
      <div id="cs-list"></div>
      ${subs.length ? `<section class="cs-group"><h2 class="cs-group-title">${lvKey === "corporate" ? "Director scorecards" : lvKey === "director" ? "Department / division scorecards" : lvKey === "department" ? "Unit and team scorecards" : "Individual scorecards"}</h2>
        <div class="sub-grid">${subs.map(({ lv: sl, x }) => { const s = sl.key === "individual" ? empKpiScore(x) : entScore(x); return `<a class="card sub-card" href="${entHref(sl, x)}">${ring(s, 56, 7)}<div><span class="lvl-badge">${sl.short}</span><b>${esc(x.name)}</b><span class="muted small">${esc(sl.key === "individual" ? x.title : sl.role(x) + ": " + sl.head(x))}</span></div>${pill(s)}</a>`; }).join("")}</div></section>` : ""}
      <div id="extras">${extras ? extras(ent) : ""}</div>
      <div class="cs-scrim" id="scrim" hidden></div><aside class="cs-drawer" id="drawer" aria-hidden="true"></aside>`;

    const match = (k) => { const p = perspOf(k); return (!state.p || p?.id === state.p) && (!state.st || status(achievement(k)) === state.st) && (!state.q || (k.name + " " + k.id + " " + supports(k)).toLowerCase().includes(state.q)); };
    const sortList = (l) => [...l].sort((a, b) => state.sort === "best" ? achievement(b) - achievement(a) : state.sort === "trend" ? (kpiDelta(a) ?? 0) - (kpiDelta(b) ?? 0) : state.sort === "worst" ? achievement(a) - achievement(b) : 0);
    const draw = () => {
      ["fp", "fs", "fview"].forEach((id) => document.querySelectorAll(`#${id} button`).forEach((b) => b.classList.toggle("on", b.dataset.v === state[{ fp: "p", fs: "st", fview: "view" }[id]])));
      document.querySelectorAll(".cs-pcard").forEach((b) => b.classList.toggle("on", b.dataset.p === state.p));
      const shown = kpis.filter(match);
      let html = "";
      if (!kpis.length) html = `<div class="card muted">No KPIs on this scorecard yet. <a href="manage.html?t=${lv.manage}&f=${encodeURIComponent(ent.id)}&add=1">Add the first one</a>.</div>`;
      else if (!shown.length) html = `<div class="card muted">No KPIs match these filters.</div>`;
      else if (state.view === "table") {
        html = `<div class="card"><div class="table-wrap"><table class="cs-table"><thead><tr><th>KPI</th><th>${isCorp ? "Objective" : "Supports"}</th><th class="num">Target</th><th class="num">Actual</th><th style="width:140px">Achievement</th><th>Last 5 quarters</th><th>Trend</th><th class="num">Weight</th></tr></thead><tbody>
          ${sortList(shown).map((k) => `<tr data-kpi="${esc(k.id)}" class="clickable"><td><span class="tag">${esc(k.id)}</span> <b>${esc(k.name)}</b> <span class="muted small">${arrow(k)}</span></td><td class="muted small">${esc(supports(k))}</td><td class="num">${fmt(k.target, k.unit)}</td><td class="num"><b>${fmt(k.actual, k.unit)}</b></td><td><div style="display:flex;gap:8px;align-items:center">${pill(achievement(k))}${bullet(k)}</div></td><td style="width:130px">${spark(k, 120, 30)}</td><td>${deltaHtml(kpiDelta(k), " pts")}</td><td class="num">${k.weight}%</td></tr>`).join("")}
        </tbody></table></div></div>`;
      } else if (state.sort === "perspective") {
        D.perspectives.forEach((p) => {
          const ks = shown.filter((k) => perspOf(k)?.id === p.id);
          if (!ks.length) return;
          html += `<section class="cs-group" style="--pc:${p.color}"><h2 class="cs-group-title"><span class="cs-swatch"></span>${esc(p.name)} ${pill(pScore(p))}
            ${isCorp ? `<span class="cs-objchips">${D.objectives.filter((o) => o.p === p.id).map((o) => `<a href="strategy-map.html?o=${o.id}" class="cs-objchip" title="${esc(o.owner)}"><span class="tag">${o.id}</span> ${esc(o.name)} ${pill(objScore(o))}</a>`).join("")}</span>` : ""}</h2>
            <div class="cs-grid">${ks.map(kpiCard).join("")}</div></section>`;
        });
        const orphan = shown.filter((k) => !perspOf(k));
        if (orphan.length) html += `<section class="cs-group"><h2 class="cs-group-title"><span class="cs-swatch"></span>Not linked to strategy</h2><div class="cs-grid">${orphan.map(kpiCard).join("")}</div></section>`;
      } else html = `<div class="cs-grid">${sortList(shown).map(kpiCard).join("")}</div>`;
      $("#cs-list").innerHTML = html;
      document.querySelectorAll("#cs-list [data-kpi]").forEach((el) => (el.onclick = () => openDrawer(el.dataset.kpi)));
    };
    const url = (extra) => { const q = [base, extra].filter(Boolean).join("&"); return q ? "?" + q : location.pathname.split("/").pop(); };
    const openDrawer = (id) => { const k = kpis.find((x) => x.id === id); if (!k) return; const d = $("#drawer"); d.innerHTML = kpiDrawer(k, lv, ent); d.classList.add("open"); d.setAttribute("aria-hidden", "false"); $("#scrim").hidden = false; $("#dclose").onclick = closeDrawer; $("#dclose").focus(); history.replaceState(null, "", url("k=" + encodeURIComponent(id))); };
    const closeDrawer = () => { $("#drawer").classList.remove("open"); $("#drawer").setAttribute("aria-hidden", "true"); $("#scrim").hidden = true; history.replaceState(null, "", url("")); };
    $("#scrim").onclick = closeDrawer;
    document.addEventListener("keydown", (e) => e.key === "Escape" && closeDrawer());
    const seg = (id, key, after) => document.querySelectorAll(`#${id} button`).forEach((b) => (b.onclick = () => { state[key] = b.dataset.v; after && after(); draw(); }));
    seg("fp", "p"); seg("fs", "st"); seg("fview", "view", () => { try { localStorage.setItem(VIEW, state.view); } catch (e) {} });
    document.querySelectorAll(".cs-pcard").forEach((b) => (b.onclick = () => { state.p = state.p === b.dataset.p ? "" : b.dataset.p; draw(); }));
    document.querySelectorAll(".cs-leg").forEach((b) => (b.onclick = () => { state.st = state.st === b.dataset.st ? "" : b.dataset.st; draw(); }));
    $("#fq").oninput = (e) => { state.q = e.target.value.toLowerCase(); draw(); };
    $("#fsort").onchange = (e) => { state.sort = e.target.value; draw(); };
    if ($("#esel")) $("#esel").onchange = (e) => (location.search = "?" + lv.param + "=" + encodeURIComponent(e.target.value));
    draw();
    document.querySelectorAll(".cs-worst [data-kpi]").forEach((el) => (el.onclick = () => openDrawer(el.dataset.kpi)));
    if (qs("k")) openDrawer(qs("k"));
  }

  pages.kpis = () => scorecardPage("corporate");
  pages.directors = () => scorecardPage("director");
  pages.departments = () => scorecardPage("department");
  pages.units = () => scorecardPage("unit");
  pages.individual = () => scorecardPage("individual", (e) => {
    const ks = empKpiScore(e), cs = empCompScore(e), ov = empOverall(e), [stars, rlabel] = rating(ov);
    return `<h2 class="cs-group-title" style="margin-top:8px">Performance review</h2>
      <div class="grid grid-side">
        <div class="stack">
          <div class="card"><h2>Part B · Competencies (30%)</h2><div class="table-wrap"><table>
            <thead><tr><th>Competency</th><th>Manager rating (1–5)</th><th class="num">Score</th></tr></thead>
            <tbody>${(e.competencies || []).map(([n, r]) => `<tr><td>${esc(n)}</td><td><span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= r ? "on" : ""}"></i>`).join("")}</span></td><td class="num">${r}/5</td></tr>`).join("")}</tbody>
            <tfoot><tr><td>Competency score</td><td></td><td class="num">${pc(cs)}</td></tr></tfoot></table></div></div>
          <div class="card"><h2>Comments</h2>
            <label class="small muted">Employee self-assessment</label><textarea rows="3" style="width:100%;margin:4px 0 12px" placeholder="Summarise your results this period…"></textarea>
            <label class="small muted">Manager feedback</label><textarea rows="3" style="width:100%;margin:4px 0 12px" placeholder="Add feedback…"></textarea>
            <div class="toolbar"><button class="btn">Submit for review</button><button class="btn ghost">Save draft</button><button class="btn ghost" onclick="window.print()" style="margin-left:auto">Print</button></div></div>
        </div>
        <div class="stack">
          <div class="card" style="text-align:center"><h2>Overall result</h2>
            <div class="gauge">${ring(ov, 140, 12)}<div class="gv"><b>${pc(ov)}</b><span class="muted small">of target</span></div></div>
            <p style="margin:8px 0 0"><strong>${"★".repeat(stars)}${"☆".repeat(5 - stars)}</strong><br>${rlabel}</p>
            <table class="small" style="margin-top:12px"><tr><td>Part A · KPI score × 70%</td><td class="num">${n1(ks == null ? null : ks * 0.7)}</td></tr><tr><td>Part B · Competencies × 30%</td><td class="num">${n1(cs == null ? null : cs * 0.3)}</td></tr><tr><td><b>Overall</b></td><td class="num"><b>${n1(ov)}</b></td></tr></table>
            <a class="btn ghost" style="margin-top:12px" href="manage.html?t=people&edit=${encodeURIComponent(e.id)}">✎ Edit profile</a></div>
          <div class="card"><h2>Review cycle</h2><ul class="timeline small">
            <li class="done"><span class="tick"></span><div><b>Goal setting</b><br><span class="muted">Approved 15 Jan 2026</span></div></li>
            <li class="done"><span class="tick"></span><div><b>Mid-year check-in</b><br><span class="muted">Completed 8 Jul 2026</span></div></li>
            <li class="now"><span class="tick"></span><div><b>Q3 self-assessment</b><br><span class="muted">Due 15 Dec 2026</span></div></li>
            <li><span class="tick"></span><div><b>Year-end calibration</b><br><span class="muted">Jan 2027</span></div></li></ul></div>
        </div>
      </div>`;
  });

  /* ---------- strategic plan ---------- */
  const qIndex = (q) => { const [y, n] = String(q).split("-Q").map(Number); return (y - D.plan.start) * 4 + (n - 1); };
  const nowQuarter = () => qIndex(((D.period.match(/(\d{4})/) || [])[1] || D.plan.start) + "-Q" + ((D.period.match(/Q(\d)/) || [])[1] || 1));
  const goalScore = (g) => avg(g.objectives.map((id) => byId(D.objectives, id)).filter(Boolean).map(objScore));
  const goalInits = (g) => D.initiatives.filter((i) => i.goal === g.id);
  const initStatus = (i) => {
    const total = qIndex(i.end) - qIndex(i.start) + 1, nowQ = nowQuarter();
    const expected = Math.max(0, Math.min(100, ((nowQ - qIndex(i.start) + 1) / total) * 100));
    return i.progress >= 100 ? ["green", "Done"] : i.progress >= expected - 10 ? ["green", "On track"] : i.progress >= expected - 25 ? ["amber", "Behind"] : ["red", "Late"];
  };
  pages.strategicPlan = function () {
    const P = D.plan, years = []; for (let y = P.start; y <= P.end; y++) years.push(y);
    const nQ = years.length * 4;
    const nowQ = nowQuarter();
    const budget = D.initiatives.reduce((a, i) => a + (Number(i.budget) || 0), 0);
    const planScore = avg(D.goals.map(goalScore));
    $("#ptitle").textContent = P.title;
    $("#app").innerHTML = `
      <div class="toolbar" style="margin:-8px 0 16px"><span class="muted small">${esc(P.approved || "")} · ${P.start}–${P.end}</span><a class="btn ghost" style="margin-left:auto" href="manage.html?t=plan">✎ Edit plan</a></div>
      <div class="grid grid-2" style="margin-bottom:16px">
        <div class="card plan-statement"><div class="stat-label">Vision</div><p>${esc(D.vision)}</p></div>
        <div class="card plan-statement"><div class="stat-label">Mission</div><p>${esc(P.mission)}</p></div>
      </div>
      <div class="card" style="margin-bottom:16px"><h2>Our values</h2><div class="values">${D.values.map((v) => `<div class="value"><b>${esc(v.name)}</b><span class="muted small">${esc(v.desc)}</span></div>`).join("")}</div></div>
      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="card"><div class="stat-label">Plan progress (linked objectives)</div><div class="stat-value">${pc(planScore)}</div>${pill(planScore, statusLabel[status(planScore)])}</div>
        <div class="card"><div class="stat-label">Strategic themes</div><div class="stat-value">${D.themes.length}</div><span class="muted small">${D.goals.length} goals</span></div>
        <div class="card"><div class="stat-label">Initiatives</div><div class="stat-value">${D.initiatives.length}</div><span class="muted small">${D.initiatives.filter((i) => initStatus(i)[0] !== "green").length} behind schedule</span></div>
        <div class="card"><div class="stat-label">Initiative budget</div><div class="stat-value">$${budget.toFixed(1)}M</div><span class="muted small">over ${years.length} years</span></div>
      </div>
      <h2>Strategic themes and goals</h2>
      <div class="themes">${D.themes.map((t) => `<div class="card theme"><h3>${esc(t.name)}</h3><p class="muted small" style="margin-top:0">${esc(t.desc)}</p>
        ${D.goals.filter((g) => g.theme === t.id).map((g) => { const s = goalScore(g); return `<div class="goal" id="${g.id}">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><b><span class="tag">${g.id}</span> ${esc(g.name)}</b>${pill(s)}</div>
          <div class="muted small">Target ${esc(g.target)} by ${g.year} · ${esc(g.owner)}</div>${bar(s)}
          <div class="small" style="margin-top:6px">Objectives: ${g.objectives.map((id) => { const o = byId(D.objectives, id); return o ? `<a href="strategy-map.html?o=${id}" title="${esc(o.name)}">${id}</a>` : ""; }).join(", ") || "–"}
          · Initiatives: ${goalInits(g).length}</div></div>`; }).join("") || '<p class="muted small">No goals yet.</p>'}
      </div>`).join("")}</div>
      <div class="card" style="margin-top:16px"><h2>Initiative roadmap</h2><div class="table-wrap"><table class="roadmap">
        <thead><tr><th>Initiative</th><th>Goal</th><th>Owner</th><th class="num">Budget</th><th class="num">Done</th>${years.map((y) => `<th colspan="4" class="yr">${y}</th>`).join("")}</tr></thead>
        <tbody>${D.initiatives.map((i) => { const a = qIndex(i.start), b = qIndex(i.end), [st, sl] = initStatus(i);
          return `<tr><td>${esc(i.name)} <span class="pill s-${st}">${sl}</span></td><td><span class="tag">${i.goal}</span></td><td class="muted">${esc(i.owner)}</td><td class="num">$${Number(i.budget).toFixed(1)}M</td><td class="num">${i.progress}%</td>
          ${Array.from({ length: nQ }, (_, q) => `<td class="qcell ${q === nowQ ? "now" : ""} ${q % 4 === 0 ? "ystart" : ""}">${q >= a && q <= b ? `<span class="gbar s-${st} ${q === a ? "first" : ""} ${q === b ? "last" : ""}" style="--fill:${q < a + Math.round((b - a + 1) * i.progress / 100) ? 1 : .35}"></span>` : ""}</td>`).join("")}</tr>`; }).join("")}</tbody>
      </table></div><p class="muted small" style="margin-bottom:0">Solid bars show work done, faded bars show work remaining. The highlighted column is the current quarter (${esc(D.period)}).</p></div>`;
  };

  pages.orgStructure = function () {
    const card = (cls, name, role, score, href, extra = "") => `<a class="org-node ${cls} st-${status(score)}" href="${href}">
      <span class="avatar sm">${initials(name || "?")}</span><span class="org-text"><b>${esc(name)}</b><span class="muted small">${esc(role)}</span>${extra}<span class="org-score">${score != null ? pill(score) : ""}</span></span></a>`;
    const label = (lvKey, x) => `<span class="small org-ent"><span class="lvl-badge">${LV[lvKey].short}</span> ${esc(x.name)}</span>`;
    const person = (e) => `<li>${card("person", e.name, e.title, empOverall(e), entHref(LV.individual, e))}</li>`;
    const ul = (items) => (items.length ? `<ul>${items.join("")}</ul>` : "");
    const unitLi = (u) => { const members = D.employees.filter((e) => e.orgUnit === u.id && e.name !== u.head);
      return `<li>${card("unit", u.head, "Unit head", entScore(u), entHref(LV.unit, u), label("unit", u))}${ul(members.map(person))}</li>`; };
    const deptLi = (d) => { const loose = D.employees.filter((e) => e.dept === d.id && !e.orgUnit && e.name !== d.head);
      return `<li>${card("dept", d.head, "Head of department", entScore(d), entHref(LV.department, d), label("department", d))}${ul([...(D.units || []).filter((u) => u.dept === d.id).map(unitLi), ...loose.map(person)])}</li>`; };
    const dirLi = (r) => `<li>${card("dir", r.director, r.title || "Director", entScore(r), entHref(LV.director, r), label("director", r))}${ul(D.departments.filter((d) => d.directorate === r.id).map(deptLi))}</li>`;
    const orphanDepts = D.departments.filter((d) => !directorateOf(d));
    const names = new Set([D.ceo.name, ...(D.directorates || []).map((r) => r.director), ...D.departments.map((d) => d.head), ...(D.units || []).map((u) => u.head), ...D.employees.map((e) => e.name)]);
    $("#app").innerHTML = `
      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="card"><div class="stat-label">Directorates</div><div class="stat-value">${(D.directorates || []).length}</div></div>
        <div class="card"><div class="stat-label">Departments / divisions</div><div class="stat-value">${D.departments.length}</div></div>
        <div class="card"><div class="stat-label">Units</div><div class="stat-value">${(D.units || []).length}</div></div>
        <div class="card"><div class="stat-label">People shown</div><div class="stat-value">${names.size}</div><span class="muted small">${D.employees.length} with individual scorecards</span></div>
      </div>
      <div class="card">
        <div class="toolbar" style="margin-bottom:8px"><span class="legend"><span>Five levels: CEO (corporate), directors, departments / divisions, units and individuals. Colour shows each box's scorecard score.</span><span>Click a box to open its scorecard.</span></span></div>
        <div class="org-scroll"><div class="org"><ul><li>${card("ceo", D.ceo.name, D.ceo.title, orgScore(), "kpis.html", '<span class="small"><span class="lvl-badge">Corporate</span></span>')}
          ${ul([...(D.directorates || []).map(dirLi), ...orphanDepts.map(deptLi)])}
        </li></ul></div></div>
      </div>`;
    const sc = $(".org-scroll"); sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2;
  };

  pages.cascade = function () {
    const focus = qs("o");
    const node = (lvl, label, v, extra = "") => `<div class="node"><span class="lvl">${lvl}</span><span class="grow">${label}</span>${extra}${v != null ? pill(v) : ""}</div>`;
    const sub = (x, depth) => { const kids = childrenOf(x.k.id); const next = LEVELS[x.lv.i + 1];
      const lbl = x.lv.key === "corporate" ? esc(x.k.name) : `<a href="${entHref(x.lv, x.ent)}">${esc(x.ent.name)}</a>: ${esc(x.k.name)}`;
      const n = node(x.lv.short, lbl, achievement(x.k), `<span class="muted small">${fmt(x.k.actual, x.k.unit)} / ${fmt(x.k.target, x.k.unit)}</span>`);
      if (!next) return `<li>${n}</li>`;
      return `<li><details ${depth < 3 ? "open" : ""}><summary>${n}</summary><ul>${kids.map((c) => sub(c, depth + 1)).join("") || `<li class="muted small">Not cascaded to the ${next.name.toLowerCase()} level</li>`}</ul></details></li>`; };
    const tree = D.perspectives.map((p) => `<li><details open><summary>${node("Perspective", `<b style="color:${p.color}">${p.name}</b>`, perspScore(p))}</summary><ul>
      ${D.objectives.filter((o) => o.p === p.id).map((o) => `<li><details ${!focus || focus === o.id ? "open" : ""}><summary>${node("Objective", `<span class="tag">${o.id}</span> ${esc(o.name)}`, objScore(o), `<span class="muted small">${o.owner}</span>`)}</summary><ul>
        ${kpisOf(o.id).map((k) => sub({ k, lv: LV.corporate, ent: LV.corporate.list()[0] }, 0)).join("")}
      </ul></details></li>`).join("")}
    </ul></details></li>`).join("");
    $("#app").innerHTML = `<div class="card"><div class="toolbar" style="margin-bottom:12px"><button class="btn ghost" id="ex">Expand all</button><button class="btn ghost" id="co">Collapse all</button><span class="muted small" style="margin-left:auto">Corporate → Director → Department / division → Unit → Individual</span></div><div class="tree"><ul>${tree}</ul></div></div>`;
    $("#ex").onclick = () => document.querySelectorAll(".tree details").forEach((d) => (d.open = true));
    $("#co").onclick = () => document.querySelectorAll(".tree details").forEach((d) => (d.open = d.parentElement.parentElement.parentElement.classList.contains("tree")));
    if (focus) setTimeout(() => [...document.querySelectorAll(".tag")].find((t) => t.textContent === focus)?.scrollIntoView({ block: "center" }), 0);
  };

  window.PMSApp = { FORMULAS, formulaOf, calcFormula, calcSteps, inferFormula, applyTheme, refreshBrand, brandHtml, brandInitials, ring, YEAR_KEYS, yearOf, activeYear, viewYear, swapYear, withYear, yearSnapshot, rollYear, showYear, syncPeriod, allKpis, orgScore, clone,
    mapEnts, LEVELS, LV, findK, childrenOf, entScore, qIndex, D, pages, $, esc, pill, achievement, fmt, byId, persp, save, reset, isEdited, qs, statusLabel, status, n1 };

  document.addEventListener("DOMContentLoaded", () => {
    shell();
    const fn = pages[document.body.dataset.page];
    if (fn) fn();
  });
})();
