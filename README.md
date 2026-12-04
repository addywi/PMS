# PMS – Performance Management System mockup

A clickable, static HTML mockup of a Balanced Scorecard–style performance management system. It follows one line of sight from the **strategy map** down to each person's **individual scorecard**.

No build step and no dependencies: open `index.html` in a browser, or turn on GitHub Pages (Settings → Pages → deploy from `main`, root).

## Pages

| Level | Page | What it shows |
|---|---|---|
| Organisation | `balanced-scorecard.html` | Balanced Scorecard dashboard: one headline measure per perspective with target, current (green / amber / red) and trend arrow, plus revenue, sales growth and customer satisfaction tiles with charts. Pick each perspective's measure from its menu. Also summarised as a banner on the main dashboard |
| 0 · Strategy | `strategic-plan.html` | Strategic plan: vision, mission, values, strategic themes, goals (each linked to strategy map objectives and scored from them) and an initiative roadmap with budget, progress and schedule status |
| Organisation | `index.html` | Organisation and perspective scores, objective status, department ranking, KPIs needing attention |
| 1 · Corporate | `strategy-map.html` | Objectives in four perspectives (Financial, Customer, Internal Process, Learning & Growth) with cause-and-effect arrows. Click an objective for its KPIs and the departments it cascades to |
| 2 · Corporate KPIs | `kpis.html` | Corporate scorecard: KPIs per objective with weight, target, actual, polarity, frequency. Filter by perspective, status or name |
| 3 · Department | `departments.html?d=SAL` | Department scorecard, each KPI linked to the corporate KPI and objective it supports, plus the team's results |
| 4 · Individual | `individual.html?e=E214` | Personal KPIs with line of sight to strategy (70%), competency ratings (30%), overall rating, review cycle and comments |
| Organisation | `org-structure.html` | Org chart: CEO → divisions → departments → team members, each box coloured by its score and linking to its scorecard |
| Administration | `manage.html` | Edit the balanced scorecard (perspective names, headline measures, side tiles, KPI quarterly history); add, edit and delete the plan statement, values, themes, goals, initiatives, objectives, corporate KPIs, departments, department KPIs, people and individual KPIs. Also export, import and reset the data |
| Alignment | `cascade.html` | Collapsible tree: perspective → objective → corporate KPI → department KPI → individual KPI |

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
index.html, balanced-scorecard.html, strategic-plan.html, strategy-map.html, kpis.html, departments.html, individual.html, org-structure.html, cascade.html
assets/data.js    sample data: perspectives, objectives, KPIs, departments, employees
assets/app.js     scoring helpers and page renderers (incl. strategic plan)
assets/admin.js   Manage page (add / edit / delete forms)
assets/styles.css styles (light and dark mode)
```

## Adding, editing and deleting

Use **⚙ Manage** in the top menu. Each level of the cascade has its own tab with **+ Add**, **✎ Edit** and **🗑 Delete**. The department and individual scorecards also have quick edit buttons.

- Changes are saved in your browser (localStorage) and every page updates straight away. The footer shows when you're looking at edited data.
- You can't delete an item that other items still link to (for example, an objective that has KPIs). The dialog lists what to move or delete first, so the cascade never breaks.
- IDs are fixed once created because other levels point to them.
- **Export JSON** downloads your data, **Import JSON** loads it back, and **Reset to sample data** clears your edits.

All sample numbers come from `assets/data.js`. Edit it to try your own objectives, KPIs, departments and people; every page recalculates. Each department KPI has a `parent` (corporate KPI id) and each individual KPI a `parent` (department KPI id), which is what builds the cascade.
