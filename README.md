# PMS – Performance Management System mockup

A clickable, static HTML mockup of a Balanced Scorecard–style performance management system. It follows one line of sight from the **strategy map** down to each person's **individual scorecard**.

No build step and no dependencies: open `index.html` in a browser, or turn on GitHub Pages (Settings → Pages → deploy from `main`, root).

## Pages

| Area | Page | What it shows |
|---|---|---|
| Overview | `index.html` | Organisation and perspective scores, objective status, ranking of every director, department and unit scorecard, KPIs needing attention |
| Strategy | `strategic-plan.html` | Vision, mission, values, strategic themes and goals (scored from linked objectives), initiative roadmap |
| Strategy | `strategy-map.html?l=director&id=DCOM` | **Strategy maps at three levels**: corporate, director (one per directorate) and department / division. Each shows objectives in the four perspectives with cause-and-effect arrows, coloured by score; ↑ tags show the objective each one contributes to one level up. Click an objective for its KPIs on that level's scorecard, the parent objective and the objectives that support it below. Switch level and entity at the top |
| Scorecard 1 | `kpis.html` | **Corporate scorecard** |
| Scorecard 2 | `directors.html?d=DCOM` | **Director scorecard** (one per directorate) |
| Scorecard 3 | `departments.html?d=SAL` | **Department / division scorecard** |
| Scorecard 4 | `units.html?u=U-KA` | **Unit scorecard** |
| Scorecard 5 | `individual.html?e=E214` | **Individual scorecard**, plus competencies (30%), overall rating, review cycle and comments |
| Organisation | `org-structure.html` | Org chart across the five levels: CEO, directors, departments, units, people, each box coloured by its score |
| Alignment | `cascade.html` | Tree from perspective and objective down through every KPI level to individual KPIs |
| Administration | `manage.html` | Add, edit and delete the plan, objectives, directorates, departments, units, people and the KPIs of every level |

All five scorecards share one design (`scorecardPage` in `assets/app.js`): score ring with change vs last quarter, KPI status mix, momentum, KPIs needing attention, perspective cards, KPI cards with a target bullet bar and five-quarter sparkline (or a table), filters and sorting, a details panel per KPI with full trend chart, **line of sight** up to the strategy-map objective and what it **cascades to** on the next level, and cards linking to the scorecards one level down. A level switcher sits at the top right and under **Scorecards ▾** in the menu.

## The cascade

```
Corporate objective → Director objective → Department objective   (strategy maps, via objective.parent)
Strategic plan goal → Objective → Corporate KPI → Director KPI → Department KPI → Unit KPI → Individual KPI
```

Director and department KPIs also have `obj`, the objective they measure on their own strategy map. Every KPI below corporate has a `parent` pointing to a KPI one level up (individuals in no unit, like department heads, can point straight at a department KPI). A KPI's perspective comes from the objective at the top of its chain.

## Financial years

Pick the year in the top-right corner of any page. Each financial year keeps its own scorecards, strategy maps and organisation; the strategic plan (vision, values, themes, goals, initiatives) spans all years.

- **Active**: the current year. Only one year is active; making another year active closes the old one.
- **Planning**: next year's targets, set ahead. Actuals stay blank until results come in.
- **Closed**: final results, read-only. Reopen it from Manage if a correction is needed.

Manage › Setup › **Financial years** adds, edits and deletes years. **Roll over** starts a new year from an existing one: it copies the organisation, objectives and KPIs, moves the targets by a percentage you choose, and clears the actuals. The sample data has FY2025 (closed), FY2026 (active) and FY2027 (planning).

## KPI formulas

Every scorecard KPI uses one of five basic formulas, chosen in its Manage form:

| Formula | Calculation | Example |
|---|---|---|
| Count | A | Number of workplace accidents |
| Percentage | A ÷ B × 100 | % of customers who are satisfied |
| Sum / total | A | Total sales revenue invoiced |
| Average | A ÷ B | Average revenue per sales call |
| Ratio | A ÷ B | Revenue received ÷ revenue invoiced |

Name inputs A and B for each KPI and enter them for the current quarter to have the actual calculated, or leave A blank and type the actual. The form and the KPI details panel explain when each formula fits and what to watch out for. The Excel KPI template carries the formula, the A/B names and the current-quarter A and B.

## Appearance

**⚙ Manage › Setup › Appearance** sets the company name and a logo icon (shown in the top bar of every page and as the browser tab icon), the theme colour (eight presets or any custom colour), and the colours for every status: on track, at risk and off track (scores, rings, bars, charts, strategy maps and initiatives), plus active, planning and closed years. Changes apply straight away, with a live preview, and **Reset appearance to default** puts the colours back. Appearance is included in the full Excel export.

## Excel import and export

**Scorecard KPI template.** On each level under **⚙ Manage › Scorecard KPIs**, **⬇ Excel template** downloads the scorecard KPIs only: that level or all five levels, for the year you're viewing or all years. Each row is one KPI in one year: year, level, owner, KPI ID and name, unit, direction, weight, target and an actual for Q1–Q4. Fill it in and use **⬆ Import KPI data** on the same page.

**Full data.** In **⚙ Manage › Data**:

- **⬇ Export Excel** downloads everything: the same KPI data sheet plus sheets for financial years, objectives, organisation, people and the strategic plan. A hidden `_pms` sheet holds an exact copy so the file can be imported back without loss.
- **⬆ Import Excel** reads a full export (or a KPI template). Before anything is saved, every import shows how many rows change, every change (old → new) and any rows that can't be imported (unknown year or KPI, closed year, numbers missing or out of order). Rows with problems are skipped.

Excel support uses [SheetJS](https://sheetjs.com) 0.18.5, included in `assets/vendor/` so the mockup also works offline.

## Scoring rules used in the mockup

- **Achievement** = actual ÷ target (higher-is-better) or target ÷ actual (lower-is-better), capped at 120%.
- **Status**: green ≥ 100%, amber ≥ 90%, red < 90%.
- **Objective / department / individual KPI score** = weighted average of KPI achievements.
- **Perspective score** = average of its objectives; **organisation score** = average of perspectives.
- **Individual overall** = 70% KPI score + 30% competency score (average rating ÷ 5).
- **Goal score** = average score of the strategy map objectives it's linked to. **Initiative status** compares % done with the share of its time that has passed (On track / Behind / Late).
- **Trends** compare the current quarter's actual with the last value in a KPI's `history` (previous quarters, in `assets/data.js`).
- **Rating**: 5 Outstanding ≥ 110%, 4 Exceeds ≥ 100%, 3 Meets ≥ 90%, 2 Partially meets ≥ 75%, 1 Below.

## Files

```
index.html, strategic-plan.html, strategy-map.html, kpis.html, directors.html, departments.html,
units.html, individual.html, org-structure.html, cascade.html, manage.html
assets/data.js    sample data: plan, objectives, corporate KPIs, directorates, departments, units, people
assets/app.js     scoring helpers and page renderers (incl. strategic plan)
assets/admin.js   Manage page (add / edit / delete forms)
assets/excel.js   Excel export, KPI data template and import (Manage page)
assets/styles.css styles (light and dark mode)
```

## Adding, editing and deleting

Use **⚙ Manage** in the top menu. Each level of the cascade has its own tab with **+ Add**, **✎ Edit** and **🗑 Delete**. Every scorecard page also has edit buttons, and each KPI details panel links straight to its edit form.

- Changes are saved in your browser (localStorage) and every page updates straight away. The footer shows when you're looking at edited data.
- You can't delete an item that other items still link to (for example, an objective that has KPIs). The dialog lists what to move or delete first, so the cascade never breaks.
- IDs are fixed once created because other levels point to them.
- **Export JSON** downloads your data, **Import JSON** loads it back, and **Reset to sample data** clears your edits.

All sample numbers come from `assets/data.js`. Edit it to try your own objectives, KPIs, departments and people; every page recalculates. Each KPI's `parent` builds the cascade (see above).
