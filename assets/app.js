/* PMS mockup – shared helpers and page renderers (no dependencies). */
(function () {
  /* Edits made on the Manage page are kept in this browser and override data.js. */
  const STORE = "pms-data-v1";
  const DEFAULTS = JSON.parse(JSON.stringify(window.PMS));
  try { const saved = localStorage.getItem(STORE); if (saved) Object.assign(window.PMS, JSON.parse(saved)); } catch (e) { /* storage unavailable */ }
  const D = window.PMS;
  const n1 = (v) => (v == null || isNaN(v) ? "–" : v.toFixed(1));
  function save() { try { localStorage.setItem(STORE, JSON.stringify(D)); return true; } catch (e) { return false; } }
  function reset() { try { localStorage.removeItem(STORE); } catch (e) {} Object.keys(D).forEach((k) => delete D[k]); Object.assign(D, JSON.parse(JSON.stringify(DEFAULTS))); }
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
  const allDeptKpis = () => D.departments.flatMap((d) => d.kpis.map((k) => ({ ...k, dept: d })));
  const findDeptKpi = (id) => allDeptKpis().find((k) => k.id === id);
  const persp = (id) => byId(D.perspectives, id);
  const initials = (n) => n.split(" ").map((x) => x[0]).join("").slice(0, 2);
  const qs = (k) => new URLSearchParams(location.search).get(k);

  /* ---------- shell ---------- */
  const PAGES = [
    ["index.html", "Dashboard"],
    ["strategic-plan.html", "Strategic plan"],
    ["strategy-map.html", "Strategy map"],
    ["kpis.html", "Corporate scorecard"],
    ["departments.html", "Departments"],
    ["individual.html", "Individuals"],
    ["org-structure.html", "Org chart"],
    ["cascade.html", "Cascade"],
    ["manage.html", "⚙ Manage"]
  ];
  function shell() {
    const here = location.pathname.split("/").pop() || "index.html";
    const header = document.createElement("header");
    header.className = "topbar";
    header.innerHTML = `<div class="topbar-inner">
      <a class="brand" href="index.html"><span class="brand-mark">PM</span>${esc(D.company)} PMS</a>
      <nav class="nav">${PAGES.map(([h, t]) => `<a href="${h}" class="${h === here ? "active" : ""}">${t}</a>`).join("")}</nav>
      <span class="period">${esc(D.period)}</span></div>`;
    document.body.prepend(header);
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
    const depts = D.departments.map((d) => ({ d, s: deptScore(d) })).sort((a, b) => b.s - a.s);
    $("#app").innerHTML = `
      <a class="cs-banner" href="kpis.html"><span class="cs-banner-title">Corporate scorecard</span>
        ${["green", "amber", "red"].map((st) => `<span class="pill s-${st}">${D.kpis.filter((k) => status(achievement(k)) === st).length} ${statusLabel[st].toLowerCase()}</span>`).join("")}
        <span class="muted small">${D.kpis.length} KPIs across ${D.objectives.length} objectives</span><span class="go">Open scorecard →</span></a>
      <div class="grid grid-4">
        <div class="card"><div class="stat-label">Organisation score</div><div class="stat-value">${n1(org)}%</div>${pill(org, statusLabel[status(org)])}</div>
        ${D.perspectives.map((p) => { const s = perspScore(p); return `<a class="card card-link" href="kpis.html?p=${p.id}" style="border-top:3px solid ${p.color}"><div class="stat-label">${p.name}</div><div class="stat-value">${n1(s)}%</div>${bar(s)}</a>`; }).join("")}
      </div>
      <div class="grid grid-2" style="margin-top:16px">
        <div class="card"><h2>Strategic objectives</h2>
          <div class="toolbar small" style="margin-bottom:10px">${pill(100, counts.green + " on track")}${pill(95, counts.amber + " at risk")}${pill(0, counts.red + " off track")}</div>
          <div class="table-wrap"><table><thead><tr><th>Objective</th><th>Owner</th><th class="num">Score</th><th style="width:90px"></th></tr></thead><tbody>
          ${objs.map(({ o, s }) => `<tr><td><span class="tag">${o.id}</span> ${esc(o.name)}</td><td class="muted">${o.owner}</td><td class="num">${pill(s)}</td><td>${bar(s)}</td></tr>`).join("")}
          </tbody></table></div></div>
        <div class="stack">
          <div class="card"><h2>Department ranking</h2><div class="table-wrap"><table><thead><tr><th>Department</th><th>Head</th><th class="num">Score</th></tr></thead><tbody>
            ${depts.map(({ d, s }) => `<tr><td><a href="departments.html?d=${d.id}">${esc(d.name)}</a></td><td class="muted">${esc(d.head)}</td><td class="num">${pill(s)}</td></tr>`).join("")}
          </tbody></table></div></div>
          <div class="card"><h2>KPIs needing attention</h2><div class="table-wrap"><table><thead><tr><th>KPI</th><th class="num">Target</th><th class="num">Actual</th><th class="num">Ach.</th></tr></thead><tbody>
            ${atRisk.map(({ k, a }) => `<tr><td>${esc(k.name)} <span class="muted small">${arrow(k)}</span></td><td class="num">${fmt(k.target, k.unit)}</td><td class="num">${fmt(k.actual, k.unit)}</td><td class="num">${pill(a)}</td></tr>`).join("")}
          </tbody></table></div></div>
        </div>
      </div>`;
  };

  pages.strategyMap = function () {
    const app = $("#app");
    app.innerHTML = `<div class="grid grid-side">
      <div class="card"><div class="vision"><a href="strategic-plan.html" style="color:inherit">Vision: ${esc(D.vision)}</a></div>
        <div class="smap" id="smap"><svg class="links" id="links"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--muted)"/></marker></defs></svg>
        ${D.perspectives.map((p) => `<div class="band"><div class="band-label" style="background:${p.color}">${p.name}</div><div class="band-objs">
          ${D.objectives.filter((o) => o.p === p.id).map((o) => { const s = objScore(o); return `<div class="obj" data-id="${o.id}" tabindex="0"><div class="obj-id">${o.id}</div><div class="obj-name">${esc(o.name)}</div>${pill(s)}</div>`; }).join("")}
        </div></div>`).join("")}
        </div>
        <div class="legend"><span>Arrows show cause and effect: a lower objective drives the one above it.</span><span>Click an objective to see its KPIs and cascade.</span></div>
      </div>
      <div class="card" id="panel"></div></div>`;
    const drawLinks = () => {
      const svg = $("#links"), box = $("#smap").getBoundingClientRect();
      svg.querySelectorAll("path.l").forEach((p) => p.remove());
      const sel = $(".obj.selected")?.dataset.id;
      D.objectives.forEach((o) => o.drivers.forEach((from) => {
        const ea = $(`.obj[data-id="${from}"]`), eb = $(`.obj[data-id="${o.id}"]`);
        if (!ea || !eb) return;
        const a = ea.getBoundingClientRect(), b = eb.getBoundingClientRect();
        const x1 = a.left + a.width / 2 - box.left, y1 = a.top - box.top, x2 = b.left + b.width / 2 - box.left, y2 = b.bottom - box.top;
        const my = (y1 + y2) / 2;
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("class", "l");
        p.setAttribute("d", `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2 + 2}`);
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
      const o = byId(D.objectives, id), p = persp(o.p), s = objScore(o);
      const ks = kpisOf(id);
      const depts = allDeptKpis().filter((dk) => ks.some((k) => k.id === dk.parent));
      $("#panel").innerHTML = `<div class="breadcrumb">${p.name}</div><h2><span class="tag">${o.id}</span> ${esc(o.name)}</h2>
        <p class="muted small">Owner: ${o.owner} · Score ${pill(s)}</p>
        ${(D.goals || []).filter((g) => g.objectives.includes(o.id)).map((g) => `<p class="small" style="margin:0 0 6px">Delivers plan goal <a href="strategic-plan.html#${g.id}"><span class="tag">${g.id}</span> ${esc(g.name)}</a></p>`).join("")}
        <h3>Corporate KPIs</h3>
        ${ks.map((k) => { const a = achievement(k); return `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:8px"><span>${esc(k.name)} <span class="muted small">${arrow(k)} · w${k.weight}%</span></span>${pill(a)}</div>
          <div class="muted small">Target ${fmt(k.target, k.unit)} · Actual ${fmt(k.actual, k.unit)} · ${k.freq}</div>${bar(a)}</div>`; }).join("")}
        <h3 style="margin-top:16px">Cascaded to departments</h3>
        ${depts.length ? depts.map((dk) => `<div class="small" style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px"><span><a href="departments.html?d=${dk.dept.id}">${esc(dk.dept.name)}</a>: ${esc(dk.name)}</span>${pill(achievement(dk))}</div>`).join("") : '<p class="muted small">Not cascaded yet.</p>'}
        <p class="small" style="margin-top:16px"><a href="cascade.html?o=${o.id}">View full cascade →</a></p>`;
      drawLinks();
    };
    document.querySelectorAll(".obj").forEach((el) => { el.onclick = () => select(el.dataset.id); el.onkeydown = (e) => e.key === "Enter" && select(el.dataset.id); });
    window.addEventListener("resize", drawLinks);
    const first = byId(D.objectives, qs("o")) || D.objectives[0];
    if (first) select(first.id); else $("#panel").innerHTML = '<p class="muted">No objectives yet. <a href="manage.html?t=objectives">Add one</a>.</p>';
  };

  /* ---------- corporate scorecard dashboard ---------- */
  const hist = (k) => [...(k.history || []), k.actual];
  const prevVal = (k) => (k.history && k.history.length ? k.history[k.history.length - 1] : null);
  const achAt = (k, v) => (v == null ? null : achievement({ ...k, actual: v }));
  const kpiDelta = (k) => { const pv = prevVal(k); return pv == null ? null : achievement(k) - achAt(k, pv); };
  const quarterLabels = (n) => Array.from({ length: n }, (_, i) => { const q = nowQuarter() - (n - 1 - i), y = D.plan.start + Math.floor(q / 4); return `Q${((q % 4) + 4) % 4 + 1} ’${String(y).slice(2)}`; });
  const prevObjScore = (o) => weighted(kpisOf(o.id), (k) => achAt(k, prevVal(k)));
  const prevPerspScore = (p) => avg(D.objectives.filter((o) => o.p === p.id).map(prevObjScore));
  const prevOrgScore = () => avg(D.perspectives.map(prevPerspScore));
  const deltaHtml = (d, suffix = " pts vs last quarter") => d == null || isNaN(d) ? '<span class="cs-delta">No history</span>'
    : `<span class="cs-delta ${d > 0.05 ? "good" : d < -0.05 ? "bad" : ""}">${d > 0.05 ? "▲" : d < -0.05 ? "▼" : "■"} ${Math.abs(d).toFixed(1)}${suffix}</span>`;
  function ring(v, size = 120, stroke = 12) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = Math.min(1, (v || 0) / CAP), st = status(v) || "none";
    return `<svg class="cs-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" class="ring-${st}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>`;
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
    return `<div class="cs-bullet" title="${n1(a)}% of target"><span class="fill s-${status(a)}" style="width:${(a / CAP) * 100}%"></span><span class="mark" style="left:${(100 / CAP) * 100}%"></span></div>`;
  }
  function kpiCard(k) {
    const o = byId(D.objectives, k.obj), a = achievement(k), d = kpiDelta(k), pv = prevVal(k);
    return `<button class="cs-card st-${status(a)}" data-kpi="${k.id}">
      <div class="cs-card-top"><span class="tag">${k.id}</span><span class="cs-obj">${esc(o ? o.name : "")}</span>${pill(a)}</div>
      <div class="cs-card-name">${esc(k.name)}</div>
      <div class="cs-card-nums"><span class="cs-actual">${fmt(k.actual, k.unit)}</span><span class="muted small">target ${fmt(k.target, k.unit)} ${arrow(k)}</span></div>
      ${bullet(k)}
      ${spark(k)}
      <div class="cs-card-foot">${deltaHtml(d, " pts")}<span class="muted small">${pv != null ? "was " + fmt(pv, k.unit) + " · " : ""}${k.freq} · w${k.weight}%</span></div>
    </button>`;
  }
  function kpiDrawer(k) {
    const o = byId(D.objectives, k.obj), p = o && persp(o.p), a = achievement(k), dk = allDeptKpis().filter((x) => x.parent === k.id);
    const people = D.employees.flatMap((e) => e.kpis.filter((ik) => dk.some((x) => x.id === ik.parent)).map((ik) => ({ ...ik, e })));
    const gap = k.polarity === "down" ? k.actual - k.target : k.target - k.actual;
    return `<div class="cs-drawer-head"><div><div class="breadcrumb">${p ? `<span style="color:${p.color}">●</span> ${p.name} › ` : ""}${o ? `<a href="strategy-map.html?o=${o.id}">${o.id} ${esc(o.name)}</a>` : ""}</div>
        <h2 style="margin:4px 0 0"><span class="tag">${k.id}</span> ${esc(k.name)}</h2></div><button class="icon-btn" id="dclose" aria-label="Close">✕</button></div>
      <div class="cs-drawer-stats">
        <div><span class="stat-label">Actual</span><b>${fmt(k.actual, k.unit)}</b></div>
        <div><span class="stat-label">Target</span><b>${fmt(k.target, k.unit)}</b></div>
        <div><span class="stat-label">Achievement</span><b>${pill(a)}</b></div>
        <div><span class="stat-label">${gap > 0 ? "Gap to target" : "Ahead of target"}</span><b>${fmt(Math.round(Math.abs(gap) * 10) / 10, k.unit)}</b></div>
      </div>
      <div class="cs-drawer-chart">${spark(k, 560, 200, true)}</div>
      <p class="muted small">${k.polarity === "down" ? "↓ Lower is better" : "↑ Higher is better"} · Measured ${k.freq.toLowerCase()} · Weight ${k.weight}% of ${o ? o.id : "objective"} · Owner ${esc(o ? o.owner : "–")}</p>
      <h3>Cascaded to departments</h3>
      ${dk.length ? `<div class="table-wrap"><table class="small"><tbody>${dk.map((x) => `<tr><td><a href="departments.html?d=${x.dept.id}">${esc(x.dept.name)}</a></td><td>${esc(x.name)}</td><td class="num">${fmt(x.actual, x.unit)} / ${fmt(x.target, x.unit)}</td><td class="num">${pill(achievement(x))}</td></tr>`).join("")}</tbody></table></div>` : '<p class="muted small">Not cascaded to a department yet.</p>'}
      ${people.length ? `<h3 style="margin-top:14px">People contributing</h3><div class="cs-people">${people.map((ik) => `<a href="individual.html?e=${ik.e.id}" class="cs-person"><span class="avatar sm">${initials(ik.e.name)}</span><span><b>${esc(ik.e.name)}</b><br><span class="muted small">${esc(ik.name)}</span></span>${pill(achievement(ik))}</a>`).join("")}</div>` : ""}
      <div class="toolbar" style="margin-top:18px"><a class="btn" href="manage.html?t=kpis&edit=${encodeURIComponent(k.id)}">✎ Edit KPI, target or history</a><a class="btn ghost" href="manage.html?t=deptKpis&add=1">+ Cascade to a department</a></div>`;
  }

  pages.kpis = function () {
    const VIEW = "pms-cs-view";
    let state = { p: qs("p") || "", st: "", q: "", sort: "perspective", view: (() => { try { return localStorage.getItem(VIEW) || "cards"; } catch (e) { return "cards"; } })() };
    const org = orgScore(), orgPrev = prevOrgScore();
    const counts = { green: 0, amber: 0, red: 0 }; D.kpis.forEach((k) => counts[status(achievement(k))]++);
    const mom = { up: 0, down: 0, flat: 0 }; D.kpis.forEach((k) => { const d = kpiDelta(k); mom[d == null || Math.abs(d) < 0.05 ? "flat" : d > 0 ? "up" : "down"]++; });
    const worst = D.kpis.map((k) => ({ k, a: achievement(k) })).sort((x, y) => x.a - y.a).slice(0, 3);
    const total = D.kpis.length || 1;
    $("#app").innerHTML = `
      <div class="cs-hero">
        <div class="card cs-score">${ring(org, 132, 13)}<div class="cs-score-txt"><span class="stat-label">Corporate score</span><b>${n1(org)}%</b>${pill(org, statusLabel[status(org)] || "–")}${deltaHtml(org - orgPrev)}</div></div>
        <div class="card"><span class="stat-label">KPI status</span>
          <div class="cs-stack">${["green", "amber", "red"].map((st) => `<span class="s-${st}" style="flex:${counts[st]}" title="${counts[st]} ${statusLabel[st]}"></span>`).join("")}</div>
          <div class="cs-legend">${["green", "amber", "red"].map((st) => `<button class="cs-leg" data-st="${st}"><i class="s-${st}"></i><b>${counts[st]}</b> ${statusLabel[st]}<span class="muted">${Math.round((counts[st] / total) * 100)}%</span></button>`).join("")}</div></div>
        <div class="card"><span class="stat-label">Momentum vs last quarter</span>
          <div class="cs-mom"><div><b class="good">▲ ${mom.up}</b><span class="muted small">improving</span></div><div><b class="bad">▼ ${mom.down}</b><span class="muted small">declining</span></div><div><b>■ ${mom.flat}</b><span class="muted small">no change</span></div></div></div>
        <div class="card"><span class="stat-label">Needs attention</span>
          <ul class="cs-worst">${worst.map(({ k, a }) => `<li><button data-kpi="${k.id}">${esc(k.name)}</button>${pill(a)}</li>`).join("")}</ul></div>
      </div>
      <div class="cs-persp">${D.perspectives.map((p) => { const sc = perspScore(p); return `<button class="card cs-pcard" data-p="${p.id}" style="--pc:${p.color}">
        ${ring(sc, 64, 8)}<div><span class="cs-pname">${esc(p.name)}</span><b>${n1(sc)}%</b>${deltaHtml(sc - prevPerspScore(p), " pts")}
        <span class="muted small">${D.objectives.filter((o) => o.p === p.id).length} objectives · ${D.kpis.filter((k) => byId(D.objectives, k.obj)?.p === p.id).length} KPIs</span></div></button>`; }).join("")}</div>
      <div class="card cs-controls">
        <div class="seg" id="fp"><button data-v="">All</button>${D.perspectives.map((p) => `<button data-v="${p.id}">${esc(p.name)}</button>`).join("")}</div>
        <div class="seg" id="fs"><button data-v="">Any status</button>${["green", "amber", "red"].map((st) => `<button data-v="${st}"><i class="dot s-${st}"></i>${statusLabel[st]}</button>`).join("")}</div>
        <input id="fq" type="search" placeholder="Search KPIs…">
        <select id="fsort" aria-label="Sort"><option value="perspective">Group by perspective</option><option value="worst">Lowest achievement first</option><option value="best">Highest achievement first</option><option value="trend">Biggest decline first</option></select>
        <div class="seg" id="fview"><button data-v="cards">▦ Cards</button><button data-v="table">☰ Table</button></div>
        <a class="btn" href="manage.html?t=kpis&add=1">+ Add KPI</a>
      </div>
      <div id="cs-list"></div>
      <div class="cs-scrim" id="scrim" hidden></div><aside class="cs-drawer" id="drawer" aria-hidden="true"></aside>`;

    const match = (k) => { const o = byId(D.objectives, k.obj); return (!state.p || o?.p === state.p) && (!state.st || status(achievement(k)) === state.st) && (!state.q || (k.name + " " + k.id + " " + (o?.name || "")).toLowerCase().includes(state.q)); };
    const draw = () => {
      ["fp", "fs", "fview"].forEach((id) => document.querySelectorAll(`#${id} button`).forEach((b) => b.classList.toggle("on", b.dataset.v === state[{ fp: "p", fs: "st", fview: "view" }[id]])));
      document.querySelectorAll(".cs-pcard").forEach((b) => b.classList.toggle("on", b.dataset.p === state.p));
      const list = D.kpis.filter(match);
      let html = "";
      if (!list.length) html = `<div class="card muted">No KPIs match these filters.</div>`;
      else if (state.view === "table") {
        const sorted = sortList(list);
        html = `<div class="card"><div class="table-wrap"><table class="cs-table"><thead><tr><th>KPI</th><th>Objective</th><th class="num">Target</th><th class="num">Actual</th><th style="width:140px">Achievement</th><th>Last 5 quarters</th><th>Trend</th><th class="num">Weight</th></tr></thead><tbody>
          ${sorted.map((k) => { const a = achievement(k), o = byId(D.objectives, k.obj); return `<tr data-kpi="${k.id}" class="clickable"><td><span class="tag">${k.id}</span> <b>${esc(k.name)}</b> <span class="muted small">${arrow(k)}</span></td><td class="muted small">${o ? o.id + " " + esc(o.name) : ""}</td><td class="num">${fmt(k.target, k.unit)}</td><td class="num"><b>${fmt(k.actual, k.unit)}</b></td><td><div style="display:flex;gap:8px;align-items:center">${pill(a)}${bullet(k)}</div></td><td style="width:130px">${spark(k, 120, 30)}</td><td>${deltaHtml(kpiDelta(k), " pts")}</td><td class="num">${k.weight}%</td></tr>`; }).join("")}
        </tbody></table></div></div>`;
      } else if (state.sort === "perspective") {
        D.perspectives.forEach((p) => {
          const ks = list.filter((k) => byId(D.objectives, k.obj)?.p === p.id);
          if (!ks.length) return;
          html += `<section class="cs-group" style="--pc:${p.color}"><h2 class="cs-group-title"><span class="cs-swatch"></span>${esc(p.name)} ${pill(perspScore(p))}
            <span class="cs-objchips">${D.objectives.filter((o) => o.p === p.id).map((o) => `<a href="strategy-map.html?o=${o.id}" class="cs-objchip" title="${esc(o.owner)}"><span class="tag">${o.id}</span> ${esc(o.name)} ${pill(objScore(o))}</a>`).join("")}</span></h2>
            <div class="cs-grid">${ks.map(kpiCard).join("")}</div></section>`;
        });
      } else html = `<div class="cs-grid">${sortList(list).map(kpiCard).join("")}</div>`;
      $("#cs-list").innerHTML = html;
      document.querySelectorAll("[data-kpi]").forEach((el) => (el.onclick = () => openDrawer(el.dataset.kpi)));
    };
    const sortList = (l) => [...l].sort((a, b) => state.sort === "best" ? achievement(b) - achievement(a) : state.sort === "trend" ? (kpiDelta(a) ?? 0) - (kpiDelta(b) ?? 0) : state.sort === "worst" ? achievement(a) - achievement(b) : 0);
    const openDrawer = (id) => { const k = byId(D.kpis, id); if (!k) return; const d = $("#drawer"); d.innerHTML = kpiDrawer(k); d.classList.add("open"); d.setAttribute("aria-hidden", "false"); $("#scrim").hidden = false; $("#dclose").onclick = closeDrawer; $("#dclose").focus(); history.replaceState(null, "", "?k=" + id + (state.p ? "&p=" + state.p : "")); };
    const closeDrawer = () => { $("#drawer").classList.remove("open"); $("#drawer").setAttribute("aria-hidden", "true"); $("#scrim").hidden = true; history.replaceState(null, "", state.p ? "?p=" + state.p : location.pathname.split("/").pop()); };
    $("#scrim").onclick = closeDrawer;
    document.addEventListener("keydown", (e) => e.key === "Escape" && closeDrawer());
    const seg = (id, key, after) => document.querySelectorAll(`#${id} button`).forEach((b) => (b.onclick = () => { state[key] = b.dataset.v; after && after(); draw(); }));
    seg("fp", "p"); seg("fs", "st"); seg("fview", "view", () => { try { localStorage.setItem(VIEW, state.view); } catch (e) {} });
    document.querySelectorAll(".cs-pcard").forEach((b) => (b.onclick = () => { state.p = state.p === b.dataset.p ? "" : b.dataset.p; draw(); }));
    document.querySelectorAll(".cs-leg").forEach((b) => (b.onclick = () => { state.st = state.st === b.dataset.st ? "" : b.dataset.st; draw(); }));
    $("#fq").oninput = (e) => { state.q = e.target.value.toLowerCase(); draw(); };
    $("#fsort").onchange = (e) => { state.sort = e.target.value; draw(); };
    draw();
    document.querySelectorAll(".cs-worst [data-kpi]").forEach((el) => (el.onclick = () => openDrawer(el.dataset.kpi)));
    if (qs("k")) openDrawer(qs("k"));
  };

  pages.departments = function () {
    const d = byId(D.departments, qs("d")) || D.departments[0];
    if (!d) { $("#app").innerHTML = '<div class="card muted">No departments yet. <a href="manage.html?t=departments">Add one</a>.</div>'; return; }
    const s = deptScore(d);
    const team = D.employees.filter((e) => e.dept === d.id);
    const tw = d.kpis.reduce((a, k) => a + k.weight, 0);
    $("#app").innerHTML = `
      <div class="toolbar" style="margin-bottom:16px"><label class="muted small" for="dsel">Department</label>
        <select id="dsel">${D.departments.map((x) => `<option value="${x.id}" ${x.id === d.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
        <a class="btn ghost" style="margin-left:auto" href="manage.html?t=deptKpis&f=${d.id}">✎ Edit department KPIs</a><a class="btn" href="manage.html?t=deptKpis&f=${d.id}&add=1">+ Add KPI</a></div>
      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="card"><div class="stat-label">Department score</div><div class="stat-value">${n1(s)}%</div>${pill(s, statusLabel[status(s)])}</div>
        <div class="card"><div class="stat-label">Head of department</div><div class="stat-value" style="font-size:18px">${esc(d.head)}</div><span class="muted small">${team.length} people with scorecards</span></div>
        <div class="card"><div class="stat-label">KPIs</div><div class="stat-value">${d.kpis.length}</div><span class="muted small">Weights total ${tw}%</span></div>
        <div class="card"><div class="stat-label">Corporate objectives supported</div><div class="stat-value">${new Set(d.kpis.map((k) => byId(D.kpis, k.parent).obj)).size}</div><span class="muted small">of ${D.objectives.length}</span></div>
      </div>
      <div class="card"><h2>${esc(d.name)} scorecard</h2><div class="table-wrap"><table>
        <thead><tr><th>Department KPI</th><th>Supports (corporate KPI › objective)</th><th class="num">Weight</th><th class="num">Target</th><th class="num">Actual</th><th class="num">Achievement</th><th class="num">Weighted</th></tr></thead>
        <tbody>${d.kpis.map((k) => { const a = achievement(k), pk = byId(D.kpis, k.parent), o = byId(D.objectives, pk.obj), p = persp(o.p);
          return `<tr><td><span class="tag">${k.id}</span> ${esc(k.name)} <span class="muted small">${arrow(k)}</span></td>
          <td class="small"><span style="color:${p.color}">●</span> ${esc(pk.name)} › <a href="strategy-map.html?o=${o.id}">${o.id} ${esc(o.name)}</a></td>
          <td class="num">${k.weight}%</td><td class="num">${fmt(k.target, k.unit)}</td><td class="num">${fmt(k.actual, k.unit)}</td><td class="num">${pill(a)}</td><td class="num">${n1((a * k.weight / tw))}</td></tr>`; }).join("")}</tbody>
        <tfoot><tr><td colspan="2">Total</td><td class="num">${tw}%</td><td colspan="3"></td><td class="num">${n1(s)}</td></tr></tfoot>
      </table></div></div>
      <div class="card" style="margin-top:16px"><h2>Team scorecards</h2>
        ${team.length ? `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Role</th><th class="num">KPI score</th><th class="num">Overall</th><th>Rating</th></tr></thead><tbody>
        ${team.map((e) => { const o = empOverall(e); return `<tr><td><a href="individual.html?e=${e.id}">${esc(e.name)}</a></td><td class="muted">${esc(e.title)}</td><td class="num">${pill(empKpiScore(e))}</td><td class="num">${n1(o)}%</td><td>${rating(o)[1]}</td></tr>`; }).join("")}
        </tbody></table></div>` : '<p class="muted">No individual scorecards yet.</p>'}</div>`;
    $("#dsel").onchange = (e) => (location.search = "?d=" + e.target.value);
  };

  pages.individual = function () {
    const e = byId(D.employees, qs("e")) || D.employees[1] || D.employees[0];
    if (!e) { $("#app").innerHTML = '<div class="card muted">No people yet. <a href="manage.html?t=people">Add one</a>.</div>'; return; }
    const d = byId(D.departments, e.dept);
    const ks = empKpiScore(e), cs = empCompScore(e), ov = empOverall(e), [stars, rlabel] = rating(ov);
    const tw = e.kpis.reduce((a, k) => a + k.weight, 0);
    const R = 52, C = 2 * Math.PI * R, frac = Math.min(1, ov / CAP);
    $("#app").innerHTML = `
      <div class="toolbar" style="margin-bottom:16px"><label class="muted small" for="esel">Employee</label>
        <select id="esel">${D.employees.map((x) => `<option value="${x.id}" ${x.id === e.id ? "selected" : ""}>${esc(x.name)}, ${esc(x.title)}</option>`).join("")}</select>
        <a class="btn ghost" style="margin-left:auto" href="manage.html?t=indKpis&f=${e.id}">✎ Edit KPIs</a><a class="btn ghost" href="manage.html?t=people&edit=${e.id}">✎ Edit profile</a>
        <button class="btn ghost" onclick="window.print()">Print</button></div>
      <div class="grid grid-side">
        <div class="stack">
          <div class="card"><div class="profile"><div class="avatar">${initials(e.name)}</div><div>
            <h1>${esc(e.name)}</h1><div class="muted">${esc(e.title)} · <a href="departments.html?d=${d.id}">${esc(d.name)}</a> · Reports to ${esc(e.manager)} · <span class="tag">${e.id}</span></div></div></div></div>
          <div class="card"><h2>Part A · KPI objectives (70%)</h2><div class="table-wrap"><table>
            <thead><tr><th>My KPI</th><th>Line of sight</th><th class="num">Weight</th><th class="num">Target</th><th class="num">Actual</th><th class="num">Achievement</th></tr></thead>
            <tbody>${e.kpis.map((k) => { const a = achievement(k), dk = findDeptKpi(k.parent), ck = byId(D.kpis, dk.parent), o = byId(D.objectives, ck.obj), p = persp(o.p);
              return `<tr><td>${esc(k.name)} <span class="muted small">${arrow(k)}</span></td>
              <td class="small muted">${esc(dk.name)} › ${esc(ck.name)} › <span style="color:${p.color}">●</span> <a href="strategy-map.html?o=${o.id}">${o.id}</a></td>
              <td class="num">${k.weight}%</td><td class="num">${fmt(k.target, k.unit)}</td><td class="num">${fmt(k.actual, k.unit)}</td><td class="num">${pill(a)}</td></tr>`; }).join("")}</tbody>
            <tfoot><tr><td>KPI score</td><td></td><td class="num">${tw}%</td><td colspan="2"></td><td class="num">${n1(ks)}%</td></tr></tfoot>
          </table></div></div>
          <div class="card"><h2>Part B · Competencies (30%)</h2><div class="table-wrap"><table>
            <thead><tr><th>Competency</th><th>Manager rating (1–5)</th><th class="num">Score</th></tr></thead>
            <tbody>${e.competencies.map(([n, r]) => `<tr><td>${esc(n)}</td><td><span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= r ? "on" : ""}"></i>`).join("")}</span></td><td class="num">${r}/5</td></tr>`).join("")}</tbody>
            <tfoot><tr><td>Competency score</td><td></td><td class="num">${n1(cs)}%</td></tr></tfoot>
          </table></div></div>
          <div class="card"><h2>Comments</h2>
            <label class="small muted">Employee self-assessment</label><textarea rows="3" style="width:100%;margin:4px 0 12px">Exceeded revenue on assigned accounts; new-logo pipeline slipped due to two delayed tenders moving into Q4.</textarea>
            <label class="small muted">Manager feedback</label><textarea rows="3" style="width:100%;margin:4px 0 12px" placeholder="Add feedback…"></textarea>
            <div class="toolbar"><button class="btn">Submit for review</button><button class="btn ghost">Save draft</button></div></div>
        </div>
        <div class="stack">
          <div class="card" style="text-align:center"><h2>Overall result</h2>
            <div class="gauge"><svg width="140" height="140" viewBox="0 0 140 140"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--surface-2)" stroke-width="12"/>
              <circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--${status(ov) === "green" ? "green" : status(ov) === "amber" ? "amber" : "red"})" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * frac} ${C}" transform="rotate(-90 70 70)"/></svg>
              <div class="gv"><b>${n1(ov)}%</b><span class="muted small">of target</span></div></div>
            <p style="margin:8px 0 0"><strong>${"★".repeat(stars)}${"☆".repeat(5 - stars)}</strong><br>${rlabel}</p>
            <table class="small" style="margin-top:12px"><tr><td>KPI score × 70%</td><td class="num">${n1((ks * 0.7))}</td></tr><tr><td>Competencies × 30%</td><td class="num">${n1((cs * 0.3))}</td></tr><tr><td><b>Overall</b></td><td class="num"><b>${n1(ov)}</b></td></tr></table></div>
          <div class="card"><h2>Review cycle</h2><ul class="timeline small">
            <li class="done"><span class="tick"></span><div><b>Goal setting</b><br><span class="muted">Approved 15 Jan 2026</span></div></li>
            <li class="done"><span class="tick"></span><div><b>Mid-year check-in</b><br><span class="muted">Completed 8 Jul 2026</span></div></li>
            <li class="now"><span class="tick"></span><div><b>Q3 self-assessment</b><br><span class="muted">Due 15 Dec 2026</span></div></li>
            <li><span class="tick"></span><div><b>Year-end calibration</b><br><span class="muted">Jan 2027</span></div></li></ul></div>
          <div class="card"><h2>Rating scale</h2><table class="small"><tbody>
            <tr><td>5 Outstanding</td><td class="num">≥110%</td></tr><tr><td>4 Exceeds</td><td class="num">100–109%</td></tr><tr><td>3 Meets</td><td class="num">90–99%</td></tr><tr><td>2 Partially meets</td><td class="num">75–89%</td></tr><tr><td>1 Below</td><td class="num">&lt;75%</td></tr></tbody></table></div>
        </div>
      </div>`;
    $("#esel").onchange = (ev) => (location.search = "?e=" + ev.target.value);
  };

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
        <div class="card"><div class="stat-label">Plan progress (linked objectives)</div><div class="stat-value">${n1(planScore)}%</div>${pill(planScore, statusLabel[status(planScore)])}</div>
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
      <span class="avatar sm">${initials(name)}</span><span class="org-text"><b>${esc(name)}</b><span class="muted small">${esc(role)}</span>${extra}</span>
      ${score != null ? pill(score) : ""}</a>`;
    const divisions = [...new Set(D.departments.map((d) => d.division))];
    const people = D.employees.length + D.departments.filter((d) => !D.employees.some((e) => e.name === d.head)).length + 1;
    const team = (d) => D.employees.filter((e) => e.dept === d.id && e.name !== d.head);
    const headEmp = (d) => D.employees.find((e) => e.name === d.head);
    const deptLi = (d) => { const he = headEmp(d), t = team(d);
      return `<li>${card("dept", d.head, "Head of department", deptScore(d), `departments.html?d=${d.id}`, `<span class="small"><span class="tag">${d.id}</span> ${esc(d.name)}</span>`)}
        ${t.length ? `<ul>${t.map((e) => `<li>${card("person", e.name, e.title, empOverall(e), `individual.html?e=${e.id}`)}</li>`).join("")}</ul>` : ""}</li>`; };
    $("#app").innerHTML = `
      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="card"><div class="stat-label">Divisions</div><div class="stat-value">${divisions.length}</div></div>
        <div class="card"><div class="stat-label">Departments</div><div class="stat-value">${D.departments.length}</div></div>
        <div class="card"><div class="stat-label">People shown</div><div class="stat-value">${people}</div><span class="muted small">${D.employees.length} with individual scorecards</span></div>
        <div class="card"><div class="stat-label">Organisation score</div><div class="stat-value">${n1(orgScore())}%</div>${pill(orgScore(), statusLabel[status(orgScore())])}</div>
      </div>
      <div class="card">
        <div class="toolbar" style="margin-bottom:8px"><span class="legend"><span>Colour shows each unit's score: department scorecard for heads, overall rating for individuals.</span><span>Click a box to open its scorecard.</span></span></div>
        <div class="org-scroll"><div class="org"><ul><li>${card("ceo", D.ceo.name, D.ceo.title, orgScore(), "index.html")}
          <ul>${divisions.map((v) => `<li><div class="org-div">${esc(v)}</div><ul>${D.departments.filter((d) => d.division === v).map(deptLi).join("")}</ul></li>`).join("")}</ul>
        </li></ul></div></div>
      </div>`;
  };

  pages.cascade = function () {
    const focus = qs("o");
    const node = (lvl, label, v, extra = "") => `<div class="node"><span class="lvl">${lvl}</span><span class="grow">${label}</span>${extra}${v != null ? pill(v) : ""}</div>`;
    const tree = D.perspectives.map((p) => `<li><details open><summary>${node("Perspective", `<b style="color:${p.color}">${p.name}</b>`, perspScore(p))}</summary><ul>
      ${D.objectives.filter((o) => o.p === p.id).map((o) => `<li><details ${!focus || focus === o.id ? "open" : ""}><summary>${node("Objective", `<span class="tag">${o.id}</span> ${esc(o.name)}`, objScore(o), `<span class="muted small">${o.owner}</span>`)}</summary><ul>
        ${kpisOf(o.id).map((k) => { const dks = allDeptKpis().filter((dk) => dk.parent === k.id);
          return `<li><details open><summary>${node("Corp. KPI", esc(k.name), achievement(k), `<span class="muted small">${fmt(k.actual, k.unit)} / ${fmt(k.target, k.unit)}</span>`)}</summary><ul>
          ${dks.map((dk) => { const iks = D.employees.flatMap((e) => e.kpis.filter((ik) => ik.parent === dk.id).map((ik) => ({ ...ik, e })));
            return `<li><details open><summary>${node("Dept. KPI", `<a href="departments.html?d=${dk.dept.id}">${esc(dk.dept.name)}</a>: ${esc(dk.name)}`, achievement(dk))}</summary><ul>
            ${iks.map((ik) => `<li>${node("Individual", `<a href="individual.html?e=${ik.e.id}">${esc(ik.e.name)}</a>: ${esc(ik.name)}`, achievement(ik))}</li>`).join("") || '<li class="muted small">No individual KPIs linked</li>'}
            </ul></details></li>`; }).join("") || '<li class="muted small">Not cascaded to a department</li>'}
          </ul></details></li>`; }).join("")}
      </ul></details></li>`).join("")}
    </ul></details></li>`).join("");
    $("#app").innerHTML = `<div class="card"><div class="toolbar" style="margin-bottom:12px"><button class="btn ghost" id="ex">Expand all</button><button class="btn ghost" id="co">Collapse all</button></div><div class="tree"><ul>${tree}</ul></div></div>`;
    $("#ex").onclick = () => document.querySelectorAll(".tree details").forEach((d) => (d.open = true));
    $("#co").onclick = () => document.querySelectorAll(".tree details").forEach((d, i) => (d.open = d.parentElement.parentElement.parentElement.classList.contains("tree")));
    if (focus) setTimeout(() => [...document.querySelectorAll(".tag")].find((t) => t.textContent === focus)?.scrollIntoView({ block: "center" }), 0);
  };

  window.PMSApp = { qIndex, D, pages, $, esc, pill, achievement, fmt, byId, persp, save, reset, isEdited, qs, statusLabel, status, n1 };

  document.addEventListener("DOMContentLoaded", () => {
    shell();
    const fn = pages[document.body.dataset.page];
    if (fn) fn();
  });
})();
