/**
 * MatPlan — Wrestling Program Management
 * Single-file React recreation of the Next.js + Prisma app.
 * Server actions/Prisma are replaced by a client store persisted with window.storage.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { supabase, supabaseEnabled } from "./lib/supabaseClient.js";
import { useAuth, InviteCoach } from "./Auth.jsx";

/* ============================== STYLES (ported from globals.css) ============================== */

const CSS = `
.mp {
  --accent: #d81e2c;
  --accent-ink: #fff;
  --steel: #8a8f94;
  --text: #e9e9e6;
  --bg: #101010;
  --panel: #1a1a1a;
  --panel2: #212121;
  --raised: #333333;
  --line: #2c2c2c;
  --muted: #8a8f94;
  --font-brand: Anton, Impact, "Haettenschweiler", "Arial Narrow", sans-serif;
  --font-heading: Oswald, "Segoe UI", system-ui, sans-serif;
  --texture: repeating-linear-gradient(115deg, rgba(255,255,255,.018) 0px, rgba(255,255,255,.018) 1px, transparent 1px, transparent 40px),
             repeating-linear-gradient(25deg, rgba(255,255,255,.012) 0px, rgba(255,255,255,.012) 1px, transparent 1px, transparent 60px);
  --tone-red-bg: rgba(216,30,44,.14);
  --tone-red-color: #ff6b76;
  --tone-red-border: rgba(216,30,44,.45);
  --tone-orange-bg: rgba(217,119,6,.14);
  --tone-orange-color: #ffb454;
  --tone-orange-border: rgba(217,119,6,.4);
  --tone-amber-bg: rgba(202,138,4,.14);
  --tone-amber-color: #f2c94c;
  --tone-amber-border: rgba(202,138,4,.4);
  --tone-emerald-bg: rgba(16,150,72,.14);
  --tone-emerald-color: #4ade80;
  --tone-emerald-border: rgba(16,150,72,.4);
  --tone-blue-bg: rgba(96,165,250,.14);
  --tone-blue-color: #7dd3fc;
  --tone-blue-border: rgba(96,165,250,.4);
  --tone-slate-bg: rgba(255,255,255,.06);
  --tone-slate-color: #b8bcc0;
  --tone-slate-border: rgba(255,255,255,.16);
  /* Elevation + shape tokens — cards read as raised panels instead of flat
     outlined boxes, and corners are soft/rounded instead of the old hard
     angular notch. Kept as tokens (not baked into .card directly) so any
     component can opt into the same depth language. */
  --shadow-sm: 0 1px 3px rgba(0,0,0,.35), 0 1px 2px rgba(0,0,0,.22);
  --shadow-md: 0 6px 16px rgba(0,0,0,.4), 0 2px 6px rgba(0,0,0,.28);
  --shadow-lg: 0 16px 40px rgba(0,0,0,.5), 0 6px 16px rgba(0,0,0,.32);
  --radius-card: 14px;
  --radius-sm: 8px;
  /* Same red identity as --accent, just given depth via a gradient instead
     of a flat fill — the brand color doesn't change, only how it's rendered. */
  --grad-accent: linear-gradient(135deg, #ef2233, #a3141f);
  --grad-warm: linear-gradient(135deg, #ffb454, #d97706);
  --grad-cool: linear-gradient(135deg, #7dd3fc, #2563a8);
  --grad-gold: linear-gradient(135deg, #f2c94c, #c9a227);
  --grad-violet: linear-gradient(135deg, #c4b5fd, #7c3aed);
  --grad-teal: linear-gradient(135deg, #5eead4, #0d9488);
  --grad-emerald: linear-gradient(135deg, #6ee7b7, #059669);
  --grad-slate: linear-gradient(135deg, #94a3b8, #475569);
  /* A solid color per gradient above, for a box-shadow ring — box-shadow
     can't take a gradient, so each tab's active-state glow pairs its
     gradient's own darker stop here instead of falling back to one shared
     color for every tab. */
  --ring-violet: #7c3aed;
  --ring-warm: #d97706;
  --ring-teal: #0d9488;
  --ring-cool: #2563a8;
  --ring-gold: #c9a227;
  --ring-emerald: #059669;
  --ring-slate: #475569;
  background: var(--bg);
  color: var(--text);
  min-height: 100vh;
  font-size: 15px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
.mp * { box-sizing: border-box; }
.mp p, .mp h1, .mp h2, .mp h3, .mp ul { margin: 0; }
.print-footer { display: none; }
/* Chromium's actual print-to-PDF pipeline (not just @media print on
   screen) renders <select>/<input> text using native OS widget styling
   regardless of CSS color/appearance — they print in the platform's
   control-text blue no matter what. The only reliable fix is to never
   let a live form control reach the printed page at all: pair it with a
   plain-text .print-only twin for the same value. */
.print-only { display: none; }

/* Capped well above the old 1100px (which clipped content) but short of
   the full window on a wide monitor — edge-to-edge left everything from
   card grids to the syllabus browser looking sparse and oversized. */
.wrap { max-width: 1600px; margin: 0 auto; padding: 16px; }

.card {
  background-color: var(--panel);
  background-image: var(--texture);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-md);
}

/* Trophy-case treatment for the Hall of Fame — these cards hold actual
   championship records, so a gold accent sets them apart from every
   other plain card in the app. */
.hof-card { border-top: 3px solid transparent; border-image: var(--grad-gold) 1; }
.hof-card .hdr { background: linear-gradient(180deg, rgba(201,162,39,.14), transparent); border-radius: var(--radius-card) var(--radius-card) 0 0; }
.hof-icon { color: #c9a227; flex-shrink: 0; }

/* A subtle gradient top-bar on a page's lead .card, keying its section to a
   color without recoloring the whole page — matched 1:1 to that page's own
   tab color: Playbook violet, Practice Plans warm/orange, Squad teal,
   Weigh-In cool/blue, Competitions emerald, Hall of Fame gold, Command
   Center the everyday red accent. Goes on the .card itself (whatever's
   first inside it — a sub-nav, a .hdr) so it always lines up with the
   card's own top corners. Purely decorative, applied by className on a
   handful of page headers. */
.hdr-accent { position: relative; }
.hdr-accent::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 3px; border-radius: var(--radius-card) var(--radius-card) 0 0; }
.hdr-accent-warm::before { background: var(--grad-warm); }
.hdr-accent-cool::before { background: var(--grad-cool); }
.hdr-accent-gold::before { background: var(--grad-gold); }
.hdr-accent-violet::before { background: var(--grad-violet); }
.hdr-accent-teal::before { background: var(--grad-teal); }
.hdr-accent-emerald::before { background: var(--grad-emerald); }
.hdr-accent-slate::before { background: var(--grad-slate); }

.row { display: flex; align-items: center; }
.wrapf { flex-wrap: wrap; }
.gap2 { gap: .5rem; }
.gap3 { gap: .75rem; }
.between { justify-content: space-between; }
.right { margin-left: auto; }
.mb5 { margin-bottom: 1.25rem; }
.mt1 { margin-top: .25rem; }

.grid { display: grid; gap: .75rem; }
.g2 { grid-template-columns: repeat(2, 1fr); }
.g3 { grid-template-columns: repeat(3, 1fr); }
.g4 { grid-template-columns: repeat(4, 1fr); }
@media (max-width: 820px) { .g3, .g4 { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 560px) { .g2, .g3, .g4 { grid-template-columns: 1fr; } }

/* Practice Flow table: Category | Skill/Concept | Teaching Cues | Duration,
   one compact row per item instead of a tall stacked card — the column
   labels live once in .pflow-head-row rather than repeated per row. */
.pflow-head-row {
  display: grid; grid-template-columns: 120px 1.1fr 1.3fr 80px; gap: 12px;
  padding: 6px 12px; border-bottom: 1px solid var(--line);
}
.pflow-head-row span {
  font-family: var(--font-heading); font-size: 11px; text-transform: uppercase;
  letter-spacing: .05em; color: var(--muted); font-weight: 700;
}
.prow-grid { display: grid; grid-template-columns: 120px 1.1fr 1.3fr 80px; gap: 12px; align-items: start; }
.prow-dur { text-align: right; white-space: nowrap; }
.fixbtn { padding: 2px 6px; margin-left: 6px; vertical-align: middle; opacity: .45; }
.prow:hover .fixbtn, .fixbtn:focus-visible { opacity: 1; }
.fixbtn svg { width: 12px; height: 12px; }
.prow-dur .inp { width: 52px; text-align: right; display: inline-block; }
@media (max-width: 760px) {
  .pflow-head-row { display: none; }
  .prow-grid { grid-template-columns: 1fr; }
  .prow-dur { text-align: left; }
}

/* Sheet-style practice header: Team | Practice #, Start | End, Duration full width. */
.thead { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.thead > div { border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: 6px 8px; min-width: 0; }
.thead > div:nth-child(2n) { border-right: none; }
.thead > .thead-wide { grid-column: 1 / -1; border-right: none; border-bottom: none; text-align: center; }
.thead .seclbl { display: block; margin-bottom: 2px; }
.thead .inp { width: 100%; }

/* Roster row: Name | Team | Weight | Level | actions, each in its own
   column so they line up down the list instead of bunching to the left. */
.wrow { display: grid; grid-template-columns: 1.3fr 1.3fr 110px 130px auto; gap: 10px; align-items: center; }
@media (max-width: 720px) { .wrow { grid-template-columns: 1fr; gap: 4px; } }

.muted { color: var(--muted); }
.tiny { font-size: 12px; }
.xs { font-size: 13px; }
.b { font-weight: 700; }
.sb { font-weight: 600; }
.eb { font-weight: 800; }
.upper { text-transform: uppercase; letter-spacing: .06em; }
.link { color: var(--accent); text-decoration: none; font-weight: 600; background: none; border: none; padding: 0; }
.link:hover { text-decoration: underline; }
.inp.numsm { width: 64px; text-align: center; }

.hdr { padding: 12px 16px; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .5rem; }
.pad { padding: 12px; }

.undo-toast {
  position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 1000;
  display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: var(--radius-sm);
  background: var(--panel2); border: 1px solid var(--line); box-shadow: var(--shadow-lg);
  font-size: 14px; max-width: calc(100vw - 32px);
}

.inp {
  width: 100%; background: var(--panel2); border: 1px solid var(--line); border-radius: var(--radius-sm);
  padding: .4rem .6rem; font-size: .9375rem; color: var(--text); outline: none; font-family: inherit;
  transition: border-color .15s, box-shadow .15s;
}
.inp:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(216,30,44,.18); }
.mp textarea.inp { resize: none; overflow: hidden; min-height: 44px; }
.mp select.inp { cursor: pointer; }
.fld > span { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); display: block; margin-bottom: 4px; }
.fld { display: block; }

.mp button { font-family: inherit; cursor: pointer; }
.btn {
  display: inline-flex; align-items: center; gap: .35rem; padding: .35rem .75rem; border-radius: var(--radius-sm);
  font-size: .875rem; font-weight: 700; font-family: var(--font-heading); letter-spacing: .02em;
  transition: transform .15s, box-shadow .15s, filter .15s, background .15s; border: none; background: none; text-decoration: none;
}
.btn-g { background: var(--grad-accent); color: var(--accent-ink); box-shadow: var(--shadow-sm); }
.btn-g:hover { filter: brightness(1.12); transform: translateY(-1px); box-shadow: var(--shadow-md); }
.btn-o { background: var(--steel); color: #16181a; }
.btn-o:hover { background: #9fa4a9; }
.btn-ghost { background: var(--panel2); color: var(--text); border: 1px solid var(--line); }
.btn-ghost:hover { background: #2a2a2a; border-color: var(--accent); }
.btn-sm { padding: .25rem .5rem; font-size: .8125rem; }
.btn[disabled] { opacity: .5; cursor: not-allowed; }
.btn[disabled]:hover { transform: none; box-shadow: none; }
.mp :focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }

.tab {
  display: inline-flex; align-items: center; gap: .35rem; padding: .5rem .75rem; border-radius: var(--radius-sm);
  font-size: .875rem; font-weight: 700; font-family: var(--font-heading); text-transform: uppercase;
  letter-spacing: .04em; white-space: nowrap; color: var(--muted); background: none; border: none;
  transition: background .15s, color .15s;
}
.tab:not(.on):hover { background: var(--panel2); color: var(--text); }
/* Fallback only — each tab supplies its own background/box-shadow inline
   (see TABS' grad/ring/glow), one color per section rather than every tab
   reading the same red when active. This covers a tab with no grad set. */
.tab.on { background: var(--grad-accent); color: var(--accent-ink); box-shadow: 0 0 0 1px var(--accent), 0 4px 14px rgba(216,30,44,.35); }
.tabs { display: flex; gap: .25rem; padding: .25rem; overflow-x: auto; }

.seclbl { font-size: 12px; font-weight: 700; font-family: var(--font-heading); text-transform: uppercase; letter-spacing: .1em; color: var(--accent); padding-top: 4px; display: block; }

.pill { font-size: 12px; padding: 2px 8px; border-radius: 999px; border: 1px solid; white-space: nowrap; font-weight: 600; display: inline-block; }

.divide > * + * { border-top: 1px solid var(--line); }
.click { cursor: pointer; }
.click:hover { background: rgba(255,255,255,.03); }

.mp table { width: 100%; border-collapse: collapse; font-size: 15px; }
.mp th { text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); font-weight: 700; padding: 8px 16px; border-bottom: 1px solid var(--line); }
.mp th.sortable { padding: 0; }
.mp th.sortable > button { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 6px; width: 100%; padding: 8px 16px; cursor: pointer; user-select: none; font: inherit; color: inherit; text-transform: inherit; letter-spacing: inherit; }
.mp th.sortable > button:hover { color: var(--text); }
.mp th.sortable > button:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.mp th.sortable .sort-ind { font-size: 10px; opacity: .35; }
.mp th.sortable.sorted { color: var(--text); }
.mp th.sortable.sorted .sort-ind { opacity: 1; color: var(--accent); }
.mp td { padding: 8px 16px; }
.mp tbody tr:hover { background: rgba(255,255,255,.03); }

.ib { border: 1px solid var(--line); border-radius: var(--radius-sm); overflow: hidden; background: var(--raised); box-shadow: var(--shadow-sm); }
.ibhdr { padding: 8px 12px; background: var(--panel2); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .5rem; }

.iconbtn { color: var(--muted); }
.iconbtn:hover { color: var(--tone-red-color); }

/*
 * minmax(0, 1fr) rather than 1fr: a plain 1fr track still has an automatic
 * minimum, so a long event name or an expanded confirm prompt widens that
 * column and squeezes the rest. This pins all seven to equal width and makes
 * the content wrap or ellipsis inside the cell instead.
 */
.cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
/* min-height is a floor for empty/light days — grid's default row sizing
   (each row as tall as its tallest cell, with every cell in that row
   stretched to match) takes it from there, so a day with several wrapped
   pills grows the whole row instead of being clipped by a fixed shape. */
.cal-cell {
  position: relative; overflow-x: hidden; overflow-y: visible; border: 1px solid var(--line); border-radius: 3px;
  min-height: 84px; padding: 6px; background: var(--raised); display: flex; flex-direction: column; gap: 4px;
}
.cal-cell.sel { border-color: var(--accent); }
/* The add form sits above the grid so it's visible without scrolling down. */
.dayadd { border-color: var(--accent); }
.cal-cell.out { background: #0b0b0b; color: #4a4d50; }
/* A light diagonal strike marks days that have already passed — reads as
   "done" without a legend. Uses --muted (lighter than the cell's own
   border color, so it actually reads against the dark cell background)
   at reduced opacity to keep it lite, and adapts automatically to
   print's inverted palette since --muted is repointed there too. */
.cal-cell.past::before {
  content: "";
  position: absolute; inset: 0;
  background: linear-gradient(to bottom right, transparent calc(50% - 1px), var(--muted) 50%, transparent calc(50% + 1px));
  opacity: .55;
  pointer-events: none;
}
.cal-daynum.today {
  display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 50%;
  box-shadow: 0 0 0 2px rgba(233, 233, 230, .22), 0 0 8px rgba(233, 233, 230, .15);
}
/* Wrap instead of ellipsis-truncating — a day with a full team + event
   name pill should show all of it rather than cutting it off. overflow-x
   above keeps that growth (and the delete button beside it) from ever
   spilling past the day's own column into the next one. */
.cal-cell .pill { display: block; max-width: 100%; white-space: normal; word-break: break-word; text-align: left; }
/* flex-wrap here matters: without it, the delete-confirm prompt ("Delete
   this plan? Delete Cancel") — much wider than the plain ✕ button it
   replaces — has nowhere to go but to squeeze the pill down to zero width
   on the same line, which wraps its text one letter per line. Wrapping
   lets the confirm prompt drop to its own line under the pill instead. */
.cal-evt { display: flex; align-items: center; gap: .35rem; min-width: 0; flex-wrap: wrap; }
.cal-evt > .pill { flex: 1; min-width: 0; }
.cal-evt .iconbtn { padding: 1px 5px; font-size: 10px; line-height: 1.4; flex-shrink: 0; }
.cal-add { align-self: flex-start; margin-top: auto; }
@media (max-width: 640px) {
  .cal-cell { min-height: 56px; padding: 4px; font-size: 12px; }
  /* A 7-column grid this narrow doesn't have room to wrap a full team +
     event name legibly — word-break falls back to splitting mid-word,
     letter by letter. Truncate to one line instead; tapping the chip
     still opens the full name in the day's preview popover. */
  .cal-cell .pill { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; word-break: normal; }
}

.flyout { display: flex; align-items: stretch; gap: 0; overflow-x: auto; }
.flyout-col { min-width: 250px; max-width: 250px; flex: none; padding: 12px; border-right: 1px solid var(--line); }
/* Grows to use whatever room is left in the browser column instead of
   capping at a fixed width — on a wide window the nav columns above only
   add up to a fraction of it, and a fixed detail width just left the rest
   of the card empty. */
.flyout-col.detail { min-width: 320px; max-width: 560px; flex: 1 1 420px; }
.flyout-col-title { font-family: var(--font-heading); font-size: 12px; text-transform: uppercase; letter-spacing: .1em; color: var(--muted); font-weight: 700; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.flyout-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 10px; margin-bottom: 4px; border-radius: 2px; cursor: pointer; font-size: 14px; color: var(--text); background: transparent; border: 1px solid transparent; width: 100%; text-align: left; font-family: inherit; }
.flyout-item:hover { background: var(--panel2); }
.flyout-item.chosen { background: var(--accent); color: var(--accent-ink); font-weight: 700; }
.flyout-item .arrow { opacity: .5; font-size: 12px; }
.flyout-item.chosen .arrow { opacity: 1; }
.flyout-empty { padding: 20px 8px; color: var(--muted); font-size: 13px; }

/*
 * auto-fit + minmax does the "large and spread out with a few links, denser
 * once more are added" behavior on its own: with 1-3 links there's only room
 * for 1-3 columns, so each tile stretches to fill the row; add more links
 * and more columns fit, so each tile settles narrower instead of the row
 * just growing taller and taller.
 */
.qlinks-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; }
.qlink-tile {
  display: flex; align-items: center; justify-content: center; gap: 7px; text-align: center;
  padding: 9px 10px; border-radius: 4px; background: var(--panel2); border: 1px solid var(--line);
  color: var(--text); text-decoration: none; font-family: var(--font-heading); font-weight: 600;
  font-size: 13px; transition: .15s;
}
.qlink-tile:hover { border-color: var(--accent); color: var(--accent); background: var(--raised); }
.qlink-icon { width: 16px; height: 16px; flex-shrink: 0; border-radius: 3px; }

.search-results {
  width: 260px; max-height: 360px; overflow-y: auto;
  background: var(--panel2); border: 1px solid var(--line); border-radius: 4px; box-shadow: 0 8px 24px rgba(0,0,0,.4); z-index: 1000;
}
.search-group-label { padding: 6px 10px 2px; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }
.search-result { display: block; width: 100%; text-align: left; padding: 6px 10px; background: none; border: none; color: var(--text); font-size: 13px; cursor: pointer; font-family: inherit; }
.search-result:hover { background: var(--raised); }

.rte { border: 1px solid var(--line); border-radius: 3px; background: var(--panel2); overflow: hidden; }
.rte-toolbar { display: flex; gap: 2px; padding: 4px; border-bottom: 1px solid var(--line); background: var(--panel); }
.rte-btn { width: 26px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border-radius: 3px; border: 1px solid transparent; background: transparent; color: var(--text); font-size: 12px; font-weight: 700; line-height: 1; }
.rte-btn:hover { background: var(--panel2); border-color: var(--line); }
.rte-btn.active { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
.rte-content { min-height: 30px; padding: .35rem .6rem; font-size: .875rem; color: var(--text); outline: none; }
.rte-content ul, .rte-readonly ul { list-style: disc; margin: 4px 0; padding-left: 20px; }
.rich ul, .rich ol { list-style: disc; margin: 4px 0; padding-left: 20px; }
.rich p, .rich div { margin: 0; }
.rte-readonly { padding: .5rem .6rem; background: var(--panel2); border: 1px solid var(--line); border-radius: 3px; }

/*
 * Print / Save as PDF used to capture the page exactly as shown on screen —
 * dark theme, logo banner, tab bar, and every editing control included. This
 * strips it down to the content being printed: white background instead of
 * the dark theme (nobody wants a near-black practice plan on paper), the
 * brand header and nav hidden, every action button hidden (.no-print covers
 * anything else that isn't already a .btn), and form controls (inputs,
 * selects, the rich text toolbar) rendered as plain text instead of boxes —
 * an unreconciled practice's editable fields still print cleanly instead of
 * showing raw input/select chrome. break-inside: avoid keeps a single
 * practice row from splitting across a page break, so pages fill up cleanly
 * toward one page instead of leaving a stray line at the top of a second.
 */
@media print {
  .no-print, .mp .btn, .mp .rte-toolbar { display: none !important; }
  @page { margin: 12mm; }
  /*
   * Redefining the theme's own custom properties (rather than overriding
   * color on individual classes) is what actually reaches every component:
   * .flyout-item, .muted, .inp and friends all declare "color: var(--text)"
   * or "var(--muted)" directly, which beats an inherited color from a
   * broader rule regardless of !important — inheritance only applies where
   * nothing more specific is declared. Redefining the variables themselves
   * means every one of those declarations resolves to a print-safe color
   * automatically, with nothing to enumerate or miss. Each needs its own
   * !important: Customize Appearance writes the user's chosen text/background/
   * accent colors as an inline style on this same element, and a plain inline
   * style otherwise beats a non-important stylesheet rule no matter the media
   * query or source order.
   */
  .mp {
    --bg: #fff !important;
    --panel: #fff !important;
    --panel2: #fff !important;
    --raised: #fff !important;
    --line: #ccc !important;
    --text: #000 !important;
    --muted: #000 !important;
    --texture: none !important;
    background: #fff !important;
    font-size: 11px !important;
  }
  /* By explicit request: every printed text color is either black or the
     accent red already used for labels — no light/pastel tones. Pills
     throughout the app (Squad's weight/level badges, outcomes, status
     chips, ...) set their own text color via var(--tone-*-color), tuned
     for the dark on-screen theme — overriding every one of those here
     flattens all of them to black for print while leaving each tone's
     background/border alone, so a pill still reads as a distinct badge,
     just with legible black text instead of a washed-out tint. Team-
     colored pills (Squad's team badges, the calendar) aren't part of this
     system — eventPillStyle sets their color directly, untouched here. */
  .mp {
    --tone-red-color: #000 !important;
    --tone-orange-color: #000 !important;
    --tone-amber-color: #000 !important;
    --tone-emerald-color: #000 !important;
    --tone-blue-color: #000 !important;
    --tone-slate-color: #000 !important;
  }
  body { background: #fff !important; }
  .mp .card, .mp .ib {
    background-color: #fff !important;
    background-image: none !important;
    border: 1px solid #ccc !important;
    box-shadow: none !important;
    clip-path: none !important;
  }
  .mp .ibhdr { background: #f3f3f3 !important; }
  .mp .cal-cell.out { background: #f3f3f3 !important; color: #888 !important; }
  .mp .pill { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  /* .seclbl (section labels like "TEAM:", "DURATION:") and .link (button-
     styled nav actions like "← Plans") both hardcode color: var(--accent) —
     the program's customizable accent color, red by default — which was
     never neutralized for print like --text/--muted above. Labels print in
     black like everything else; nav links carry no information on paper so
     they're dropped entirely instead of showing as colored dead text. */
  .mp .seclbl { color: #000 !important; }
  .mp .link { display: none !important; }
  /* A reconciled (completed) practice's Category shows as a colored Pill
     instead of the plain-text no-print/print-only twin a draft practice
     uses (see .prow-grid below) — its tone colors are tuned for the app's
     dark background and read as distinctly green/blue/amber on white
     paper. Flatten it to the same plain bold text the draft case prints,
     so Category looks identical whether the practice is a draft or done. */
  .mp .prow-grid .pill {
    background: none !important;
    border: none !important;
    color: #000 !important;
    padding: 0 !important;
  }
  /* Printed <input>/<select>/<textarea> never inherit the page's own
     font-size — browsers give form controls their own UA default (~15px)
     regardless of ancestor font-size, print or not. Left alone, every
     printed field (duration, category, a sheet's weight entries, …)
     prints visibly larger than the plain text and labels around it. */
  .mp .inp, .mp select.inp, .mp textarea.inp {
    border: none !important;
    background: none !important;
    padding: 0 !important;
    -webkit-appearance: none;
    appearance: none;
    font-size: 12px !important;
  }
  .mp .rte, .mp .rte-content, .mp .rte-readonly { border: none !important; background: none !important; padding: 0 !important; font-size: 12px !important; }
  .mp .prow { break-inside: avoid; }
  /*
   * The practice header (Team/Practice #/Start/End/Duration) normally
   * stacks a label above its value for a comfortable editing target, but on
   * paper that's twice the height it needs — put the value right after the
   * label on the same line instead.
   */
  .mp .thead { margin-top: 6px !important; }
  .mp .thead > div { padding: 2px 8px !important; }
  .mp .thead .seclbl { display: inline !important; padding-top: 0 !important; margin-bottom: 0 !important; }
  .mp .thead .seclbl::after { content: ": "; }
  .mp .thead .seclbl.no-colon::after { content: ""; }
  .mp .thead p { display: inline !important; }
  /* An unreconciled (still-editable) practice renders Team/Practice #/Start/
     End as <input>/<select> rather than <p> — those are replaced elements,
     so width: 100% from .inp still forces them onto their own line even
     under display: inline; drop the width so they size to their content
     and stay on the label's line instead. */
  .mp .thead input, .mp .thead select { display: inline !important; width: auto !important; }
  /* Higher specificity than the rule above (3 classes vs. 2 classes + an
     element), so a no-print twin inside .thead actually hides instead of
     being forced back to display: inline by it. */
  .mp .thead .no-print { display: none !important; }
  /*
   * The calendar month grid otherwise only takes the height its cells need
   * at 5:3 aspect ratio, leaving the bottom quarter of the page blank.
   * Give the page's one visible section (everything else on Dashboard is
   * .no-print) the full printable height, then let that height cascade
   * down to the day grid so every row — 5 or 6 depending on the month —
   * shares it evenly instead of sizing off the column width.
   */
  .mp .wrap:has(.dash-grid) { padding: 0 !important; max-width: none !important; }
  .mp .dash-grid { height: 99vh; overflow: hidden; display: flex; flex-direction: column; }
  .mp .cal-card { flex: 1; min-height: 0; display: flex; flex-direction: column; }
  .mp .cal-card .pad { flex: 1; min-height: 0; display: flex; flex-direction: column; }
  .mp .cal-card .pad > .cal-grid-days { flex: 1; min-height: 0; grid-auto-rows: 1fr; }
  .mp .cal-card .cal-cell { aspect-ratio: auto; height: 100%; min-height: 0; }
  .print-footer {
    display: block; text-align: center; font-size: 10px; color: #888;
    margin-top: 10px; padding-top: 6px; border-top: 1px solid #ddd;
  }
  .print-only { display: inline; }
  .mp .print-only { color: #000 !important; }
  /* Uniform body text, by explicit request: every value in a printed
     Practice Plan — team name, times, duration, category, skill/concept
     name, teaching cues, Live Groups pairs — is the same size and weight,
     no exceptions for the skill name. Only true headings (column labels
     like "CATEGORY", card headers like "Live Groups", the page's own date)
     stay distinct; the calendar is exempted, it's too space-constrained.
     This also happens to be what kills the faint subpixel anti-aliasing
     fringe thin regular-weight print text was showing on a real printer
     (verified by pixel-sampling an actual printed page): bold glyphs at
     this size came back pure black while the same text at regular weight
     showed a few stray RGB units of color, so 600 weight is a deliberate
     choice here, not just a size one. */
  .mp .thead p, .mp .thead li,
  .mp .prow-grid, .mp .prow-grid *,
  .mp .ib td {
    font-size: 12px !important;
    font-weight: 600 !important;
  }
  /* Same uniform-body treatment, extended to every other printable page:
     Squad's roster rows, a Weigh-In sheet's entries, and the Playbook's
     flyout columns/detail panel. Each page's own heading-level elements
     (card titles, column/section labels) are left alone on purpose. */
  .mp .wrow, .mp .wrow *,
  .mp .weighin-section .pad, .mp .weighin-section .pad *,
  .mp .flyout-item span, .mp .flyout li span.xs, .mp .flyout .muted.tiny {
    font-size: 12px !important;
    font-weight: 600 !important;
  }
  /* Squad's "+ Bring Up a Wrestler" intake row and the Playbook's filter
     row are live form controls with no printable value — same reasoning
     as every other no-print control, just never wrapped in the class
     before because nobody had printed those two pages yet. */
  .mp .roster-intake, .mp .playbook-filters { display: none !important; }
}
`;


/* ============================== DOMAIN CONSTANTS ============================== */

const CATEGORIES = ["WARM_UP", "INSTRUCTION", "DRILL", "LIVE", "BREAK", "GAME", "REVIEW"];
const CATEGORY_LABEL = {
  WARM_UP: "Warm Up", INSTRUCTION: "Teach", DRILL: "Drill",
  LIVE: "Live", BREAK: "Break", GAME: "Game", REVIEW: "Review",
};
const CATEGORY_TONE = {
  WARM_UP: "slate", INSTRUCTION: "emerald", DRILL: "amber",
  LIVE: "red", BREAK: "blue", GAME: "orange", REVIEW: "slate",
};

const OUTCOMES = ["PLANNED", "DONE", "MODIFIED", "SKIPPED", "ADDED", "REVIEW"];
const OUTCOME_LABEL = {
  PLANNED: "Planned", DONE: "Done", MODIFIED: "Modified", SKIPPED: "Skipped", ADDED: "Added", REVIEW: "Review",
};
const OUTCOME_TONE = {
  PLANNED: "slate", DONE: "emerald", MODIFIED: "amber", SKIPPED: "red", ADDED: "blue", REVIEW: "orange",
};

const WIN_TYPES = ["PIN", "TF", "MD", "DEC", "FF", "INJ", "DQ"];
const WIN_TYPE_LABEL = {
  PIN: "Pin", TF: "Tech Fall", MD: "Major Dec.", DEC: "Decision", FF: "Forfeit", INJ: "Injury Default", DQ: "DQ",
};

// Weight classes are named, reusable sets (state.weightClassSets) — a
// league's bracket list, e.g. "GRYWL Rookie" or "NYWAY" — not something
// baked into one team. A team just points at whichever set is its usual
// default; a Weigh-In Sheet snapshots its own resolved list at creation
// (see buildWeighInSheet) so it can be swapped to a different set, or
// hand-edited into a one-off list, per event without disturbing anyone
// else's sheets or the team's default.
const DEFAULT_WEIGHT_CLASSES = ["50", "55", "60", "65", "70", "75", "80", "85", "90", "95", "100", "110", "125", "Hwt"];

function findWeightClassSet(state, setId) {
  return (state.weightClassSets || []).find((w) => w.id === setId) || null;
}

/** A team's default set of classes — its assigned set if one resolves,
 *  else the built-in fallback (covers a team with no set assigned yet). */
function teamWeightClasses(state, team) {
  const set = team && findWeightClassSet(state, team.weightClassSetId);
  return set ? set.classes : DEFAULT_WEIGHT_CLASSES;
}

/** The classes a Squad dropdown (or a new sheet, before it gets its own
 *  copy) should default to — the union of its team(s)' default sets, in
 *  team order, deduplicated. Empty `teamIds` means "every team", same
 *  convention as onRosterOfAny. */
function weightClassesForTeams(state, teamIds) {
  const ids = teamIds && teamIds.length ? teamIds : state.teams.map((t) => t.id);
  const seen = new Set();
  const out = [];
  for (const id of ids) {
    const t = state.teams.find((x) => x.id === id);
    if (!t) continue;
    for (const wc of teamWeightClasses(state, t)) {
      if (!seen.has(wc)) {
        seen.add(wc);
        out.push(wc);
      }
    }
  }
  return out;
}

/** Fixed lookup against a specific list, not a numeric sort — classes like
 *  "Hwt" aren't numbers, and even numeric ones (100→110→125) aren't evenly
 *  spaced. Unmatched or unset always sorts last. */
function weightClassIndexIn(list, wc) {
  if (wc === null || wc === undefined) return list.length;
  const i = list.indexOf(wc);
  return i === -1 ? list.length : i;
}

const WEIGH_IN_FOOTER_LINES = [
  "All Wrestlers will make weight in a singlet or be moved up. Wrestlers not making weight should still be given a match.",
  "All bouts and matches will adhere to the policies outlined in the GRYWL handbook, available at GRYWL.com",
];

const HISTORY_CATEGORIES = ["INTERSECTIONAL_STATE", "SECTION_V_STATE_QUALIFIER", "SECTION_V_CLASS"];
const HISTORY_CATEGORY_LABEL = {
  INTERSECTIONAL_STATE: "NYSPHSAA Intersectional New York State Wrestling Champions",
  SECTION_V_STATE_QUALIFIER: "NYSPHSAA Section V Wrestling (State Qualifier) Champions",
  SECTION_V_CLASS: "NYSPHSAA Section V (Class) Wrestling Champions",
};

const FONT_OPTIONS = [
  "Segoe UI", "Arial", "Calibri", "Cambria", "Georgia", "Times New Roman",
  "Verdana", "Tahoma", "Trebuchet MS", "Garamond", "Courier New", "Comic Sans MS",
];
const COLOR_SWATCHES = [
  { name: "Matte Black", hex: "#101010" },
  { name: "Charcoal Panel", hex: "#1a1a1a" },
  { name: "Steel", hex: "#8a8f94" },
  { name: "Off-White", hex: "#e9e9e6" },
  { name: "Hot Red", hex: "#d81e2c" },
  { name: "Dark Red", hex: "#8b0000" },
  { name: "Orange", hex: "#ffa233" },
  { name: "Amber", hex: "#f1c40f" },
  { name: "Green", hex: "#339933" },
  { name: "Teal", hex: "#7dcec9" },
  { name: "Blue", hex: "#36499c" },
  { name: "Purple", hex: "#8e44ad" },
  { name: "White", hex: "#ffffff" },
  { name: "Light Gray", hex: "#eef2f3" },
];
const THEME_DEFAULTS = {
  fontFamily: "Segoe UI",
  textColor: "#e9e9e6",
  backgroundColor: "#101010",
  accentColor: "#d81e2c",
};

const GENERAL = "General";
const DEFAULT_POSITION_ORDER = ["Neutral Position", "Top Position", "Bottom Position", "Live Wrestling", "Games", "Uncategorized"];

/* ============================== SEED CURRICULUM ==============================
 * Transcribed from the coach's curriculum spreadsheet and the "Basic Skills,
 * Strategy, and Technique for Successful Coaching" chapter (Coach's Guide to
 * Excellence, 2nd Edition).
 *
 * Shape: [position, situation, name, cues?, { s: structure, why, err }?]
 * `position` is the broad phase; `situation` is the concept grouping within it
 * (the workbook's "Concept / Situation" column) and is now set on every item.
 * Core is not in the workbook — the flags below are carried over from the
 * previous seed by skill name.
 */

const SYLLABUS_SEED = [
  // ===================== WARM UP / INDY DRILLS =====================
  ["Warm Up / Indy Drills", "Warm Up / Indy Drills", "Movement Warm-Up", ["Jog", "Shuffle Inside", "Shuffle Outside", "Skip"], { s: "WARM_UP" }],
  // ===================== NEUTRAL POSITION =====================
  ["Neutral Position", "Neutral - Offense", "Leg Attack Knee Placement", ["*Break the Baseline*", "Single Leg: Knee Hits Outside by Pinky Toe", "Double Leg: Knee Hits Between Feet", "High Crotch: Knee Hits Between Feet by Big Toe"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Times to Attack", ["Feel Pressure", "Change in Tie", "Change in Level"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Double Leg", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Knee Pull (Single Leg)", ["Control Far Knee (Opposite Side Head Is On) with a Fish Hook", "Turn Knee Down and In Towards Opponent's Other Toes", "Drive In and Finish Takedown"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Snag (Single Leg)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Trip", ["Extra Penetration Step", "Deep Hook of Leg", "Head Lands in the Middle of Chest", "Arms Out for Wide Base"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Butt Lock Finish", ["Lock", "Lift", "Travel", "Finish"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Half Sprawl / Knee Slide", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Circle Back Side / Back Arm Reach (Mat)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Run the Pipe (Feet / Middle)", ["Side Step", "Back Step", "Sit Um", "Cover"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Head Tap & Trip (Feet / Outside)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Upper Cut & Trip (Feet / Inside)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Limp Arm / Back Arm Reach (Mat)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Back Door Finish (Mat)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Drive to Crackdown - Cover Hips (Mat)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Switch to Double (Feet)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "High Crotch", ["Inside Control w/ Block Out on Far Armpit", "*Fish Hook Pull*", "Knee Hits Between Opponent's Feet by R Foot", "Arm Snakes Down Leg", "To Double (*Must Have Weight on Far Leg*): Reinforce w/ Outside Arm, Bring Trail Leg Outside/Set on Knee, Step Up and Double Flare Finish", "Knee Transfer: Trail Leg Knee to Back of Foot, Knee on the Baseline to Come Open, Switch Ears to Far Ankle, Back Arm Reach to Far Ankle, Circle and Drive — OR — Reach to Far Leg (Inside) and Block at Thigh/Knee, Circle and Drive"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Front Headlock", null, { s: "INSTRUCTION", why: "The front headlock is a critical core position — critical to the success of a good wrestler." }],
  ["Neutral Position", "Neutral - Offense", "Move Your Hands, Move Your Feet", ["Straight Arms — You Pop or Post", "Bent Arms — You Chop or Pass"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Throw By / Shrug", ["Collar Tie and Inside Control", "Inside Control Slides Down to Bicep and Fish Hooks", "Right Foot Steps to Right Foot", "Big Toe to Big Toe", "Crow Hop", "At the Same Time Throw By and Pull Collar Tie/Claw"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Duck Under", ["From Collar Tie", "From Wrist Control", "From Opponent's Wrist Control"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Crack Down", ["Elbow Deep", "Shoulder Pressure Through Thigh", "Fight to Split"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Crack Down Cradle", ["Open Hips and Head Hunt to Cradle"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Split to Body", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Backpack Stick", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Knee Slide to Back Door", ["Lead Leg Hand Stays on Leg", "Other Hand Posts on the Mat", "Raise Up and Slide Both Knees In", "Pop Head Through Back Door", "Double Up on Single Leg", "Knee Transfer Out"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Sweep Single", ["Touch, Move, Inside Tie, Pressure, Pressure, Circle Away, Sweep — to Inside Convert (Lock Off Ankle)", "Finish: Lock Off Ankle, Upper-Cut the Knee, Heel Tap, Follow to the Ground"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Head Outside Single (High-C) w/ Fake Set-Up to Double Flair", ["Touch, Move, Tie, Pressure, Pressure, Circle", "Fake the Single, Shoot High-Crotch (Head Outside) to a Double Flair Finish", "Chase the Half Nelson on the Way Down If a High Shoulder Presents"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Fireman's Carry", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Low Single", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Throw", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Trips, Props, Grapevines", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Double Leg Flair Finish", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Tree-Top Finish", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Backside Finish", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Snap Spin", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Shoot, Battle Out, Finish", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Knee Tap", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Underhook Series", ["Circle In", "Head Pop", "Punch By", "Single", "High Crotch", "Front Headlock"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Slide-By", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "High Shoulder Drill", ["Double to Half", "Elbow Deep"], { s: "DRILL" }],
  ["Neutral Position", "Neutral - Offense", "Ankle Pick", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Arm Drag", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Back Step Drills - Headlock", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Offense", "Clearing the Collar Tie", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Clearing Ties", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Cradle From Standing", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Defending High Crotch On Feet", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Defending High Crotch on Mat", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Defending Single Leg on the Mat", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Defending the Cement Job or Cowboy", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Desperation Down by 1 or 2", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Desperation Down by 3 or More", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Firemans Carry", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Front Headlock on Mat Finish", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Front Headlock to Cradle Drill", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Offense", "Getting Angles on Takedowns", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Handfighting", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Handfighting Defense", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "High Crotch Crackdown", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "High Crotch Crackdown Finish on Mat", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "High Crotch Finishing High", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "High Single Leg", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Inside Trip", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Knee Pick", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Low Single Leg", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Offensive Tie-Up Positions", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Penetration Step", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Russian 2 on 1", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Shot Build Up Drills", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Offense", "Single Leg", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Single Leg Mat Finish", ["Elbow to the Mat", "Pinch Shoulder to Thigh w/ Tight Grip", "Circle to Back Side with Still-Tight Shoulder + Grip", "Lift Leg as You Circle to Create Hamstring Pressure", "Elbow to the Mat w/ Limp Arm", "Pinch Shoulder to Thigh", "Walk to Corner and Iowa", "Limp Arm and Attack Ankle"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Stance & Motion", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Standing Headlock", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Sweep Single Leg", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Throw By", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "Turk & Low Leg Cradle", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Offense", "What are the Basic Takedowns", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Base", "Square Stance", ["Feet Shoulder-Width Apart, Head Up, Elbows In, Hands Up", "Used Defensively — Even Weight, Ready to React Either Direction"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Base", "Staggered Stance", ["Feet Shoulder-Width Apart, Head Up, Elbows In, Hands Up", "Used Offensively — Lead Leg Set to Penetrate"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Base", "Stance Motion", ["Forward, Backward, Circle Right, Circle Left", "Maintain Stance — Don't Bounce or Cross Legs"], { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "Combination Movement Drill", ["Chain Together: Stance Motion → Down-Block → Full Sprawl → Recover → Penetration Step", "Combine Skills at Game Speed Once Each Piece Is Clean on Its Own"], { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "European Stance", null, { s: "INSTRUCTION", why: "Keeps distance between you and your opponent; forearm on knee opposite ear, extended." }],
  ["Neutral Position", "Neutral - Base", "Lines of Defense", ["1st Line: Head/Hands, Thumbs", "2nd Line: Forearms", "3rd Line: Hips", "4th Line: Tricks (Shrink Roll)", "5th Line: Escape/Reversal"], { s: "INSTRUCTION", why: "70% of takedowns are awarded on the 1st line of defense." }],
  ["Neutral Position", "Neutral - Base", "V-Block", ["Pressure to Elbow Retreat"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Base", "Making Contact", ["Must Be Able to Bite Nose to Tie", "Hands Defensive (Thumbs Out)", "Stalk In", "Attack Thumbs to Arm Pits from Inside Out"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Base", "Scare-Crow Drill", ["Change Level w/ Hips", "Eyes Straight"], { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "Over and Back Drill", ["Shoot, Recover to Stance", "Face Opposite Direction"], { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "Push-Pull Drill", ["Push Partner w/ Double Bicep Pressure", "Pull Partner w/ Fish Hooks"], { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "Position & Balance Drills", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "Position Drils Stance", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "Position Focus", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "Proper Penetration Drills", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "Shadow Wrestling / Motion", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Base", "Stance", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Front Headlock", ["Circle Up the Side, Look Under the Head with a Wrist", "Techniques Include: Circle, Cradles, Drags, Shucks, Far Knee Blocks or Knee Taps, Roll Through, Freestyle Reverse Rolls"], { s: "INSTRUCTION", why: "The front headlock is a critical core position — critical to the success of a good wrestler." }],
  ["Neutral Position", "Neutral - Counter Offence", "Front Headlock Defense", ["Attack the Hand, Wrist, or the Lock", "Look for Drags or to Post the Wrist and Circle Up to an Offensive Two-on-One Position", "Motion Is Important — Work to Peek Out in Some Situations"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Block, Snap, and Spin", ["Block with Combo of Hands, Thumbs, Forearm, Head", "Snap Collar Tie and Inside Control Through the Hole", "Cover Head and Shoulder", "On Toes", "Back Arm with Bent Wrist to Prevent Crayfish", "Hip Heist", "Attack Hooks or Ankles", "Bump to Finish"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Head in Hole - Spin Behind", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Cement Job", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Arm Whip", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Chainsaw - Spin Behind", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Cross Ankle", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Shot - Block - ReShot", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Snap to Dresser Dump", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Snap to Bottom Leg Cradle", ["Inside Control and Collar Tie", "Snap Inside Control and Collar Tie to Step Back Leg", "Cover Hard and Fast with Shoulder", "Switch Collar Tie to Football the Head", "Inside Control Goes to Fish Hook in Arm Pit", "Head Goes into Lion's Mouth", "Drive Towards Far Hip", "Hip Heist and Chase Near Ankle"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Clearing a Collar Tie", null, { s: "INSTRUCTION", why: "Dominating the center of the mat has become increasingly important under newer rules — a wrestler must know how to react and clear a tie-up the moment they lose position." }],
  ["Neutral Position", "Neutral - Counter Offence", "Clearing a Two-on-One", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Clearing an Underhook", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Clearing Straight Arms", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Clearing a Wrist Tie", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Whizzer Counter — Limp Arm", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Whizzer Counter — Double Trouble", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Pancake", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Head Whip", ["Reversing a Front Headlock"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Quarter Nelson", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Butt Drag", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Counter Offence", "Countering High Crotch Drill", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Counter Offence", "Re-Shot", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Clearing a Front Headlock", null, { s: "INSTRUCTION", err: "A wrestler needs a few different ways to clear a tie — expect a fight, and be ready to chain two, three, or four motions together to get it done." }],
  ["Neutral Position", "Neutral - Defense", "Sprawl and Circle Out", ["Bent Leg", "Straight Leg", "Circle Out Towards Bent Leg", "Back to Stance"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Hands", ["Protections", "Re-Direction"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Shot - Block - Circle", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Hip Heist (Hands and Feet Drill)", ["Switch Over / Landing Hip Outside Drill", "Cross L over R Hand", "Inside Hip (L) Lands Outside"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Sprawl", ["Bent Leg", "Straight Leg", "Hips in Back Arched", "Hip Cut and Slide Chest to Neck", "LOD: Head & Hands, Forearms, Hips"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Hip Cuts", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Change Over (Landing Hip Outside Drill)", ["Cross L over R Hand", "Inside Hip (L) Lands Outside"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Head Position", ["Stop or Redirect an Attack Using the Center of Your Forehead", "If the Head Fails, Hands Become the Next Area of Defense"], { s: "INSTRUCTION", why: "Shot defense has four primary parts: head, hands, forearms, and hips. Recognizing which layer is being tested lets a wrestler counterattack instead of just surviving." }],
  ["Neutral Position", "Neutral - Defense", "Down-Block", ["Defend a Shot Without Leaving Your Feet", "Relates Directly to Head and Hand Defense"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Cross-Block", ["Defend a Shot Without Leaving Your Feet, Crossing to the Far Side", "Sets Up Re-Shooting or Running Down the Legs"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Forearm Shiver / Shuck", ["Punch Underhooks and Look for Whip-Overs to Develop an Attack Defense"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Punching Hip Motions", ["Whizzers, Ground Sprawls", "Offensive-Minded Counters: Laterals and Whip-Overs", "Last Line of Defense in the Stance"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Re-Direct the Opponent's Head", ["Single Leg Attack: Redirect the Head to the Outside of Your Body", "High-Crotch Attack: Redirect the Head into a Single-Leg Position"], { s: "INSTRUCTION", why: "A common maxim in counter-offense — recognizing the position being defended lets a wrestler counterattack with purpose instead of just reacting." }],
  ["Neutral Position", "Neutral - Defense", "Sprawl Drill", null, { s: "INSTRUCTION", why: "The beginning point many coaches start from when building counter-offense, especially in freestyle." }],
  ["Neutral Position", "Neutral - Defense", "Whizzer", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Run the Pipe", null, { s: "INSTRUCTION", why: "Run from Master Position when opponent grabs your wrist." }],
  ["Neutral Position", "Neutral - Defense", "Block - Circle", ["Block with Head, Hands, Forearm", "Ciricle", "Don't be a Target"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Defend Double Leg", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Defend Front Headlock", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Defend High Crotch", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Defend Single Leg", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Defend the Front Headlock Standing Position", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Defense", "Defending Front Headlock Drills", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Defense", "Defending High Crotch", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Collar Ties and Inside Control", ["One Hand Defensive (Thumb Out), Other Clawed Ready to Tie or Block", "Stalk In", "Attack with Explosion", "Elbow @ 90 Degrees"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Two on One Tie", ["Primary Techniques: Mid-Leg Single, Far-Leg Headlock", "Circle the Wrist to the Mat and Post the Hand to Take the Easy Points", "Defense: Attack the Wrist and Turn the Two-on-One into Your Own Two-on-One, or Shoot a Far-Leg Low-Level Single to Neutralize It"], { s: "INSTRUCTION", why: "One of the most effective tie/control positions — lets a wrestler execute a variety of takedowns from the two-on-one while controlling the position as the opponent fights to get out." }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Draw Step", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Russian Two-on-One", ["Hip In", "Double (Post)", "Fireman's", "Front Headlock"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Collar Tie & Wrist", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Inside & Elbow", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Elbow & Wrist", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Head Tie (Collar Tie)", null, { s: "INSTRUCTION", why: "Contact places a wrestler in position to control their opponent even before a shot or attack is unleashed. Wrestlers must dominate the position and be able to move from one contact to another with skill and authority." }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Head and Bicep Tie", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Biceps Tie (One or Two)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Elbow Tie (One or Two)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Underhook (One or Two)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Wrist Tie (One or Two)", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Forearm Hook", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Over Tie", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Over Under", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Circle & Pull", ["Touch, Move, Inside Tie, Pressure, Pressure, Circle Away, Pull — Sweep/Shot to Inside Convert", "Post Finish Variation: Same Entry, Finish by Posting on the Far Knee"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Pressure In / Pressure Back", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Post", ["Securing an Opponent's Control Point (Hand or Head) to the Mat So the Attacker Can Move Past It"], { s: "INSTRUCTION", err: "Confusing Pop and Post — a wrestler cannot post a control point into the air." }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Chop", ["Quick, Short Downward Movements Against an Opponent's Arms (Wrist, Elbows)"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Snap", ["Extended Pulling, Downward Motion on a Control Point Such as an Opponent's Head or Shoulder"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Drag", ["Pulling a Control Point Such as a Tricep from the Outside Across the Attacker's Stance or Position"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Fake", ["Any Action or Movement Attempted to Draw Attention to an Area of an Opponent's Defense to Open an Attack"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Pop", ["Quick, Short Upward Movements Against an Opponent's Arms or Elbows"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Shuck", ["Pushing a Control Point (Elbow or Head) from the Outside Across the Attacker's Stance or Position"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Pummel", ["Rolling or Digging Arms Inside an Opponent's Arm for Control of an Inside Position — Commonly Seen from an Over-Under Position"], { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Inside Control", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Outside Step Arm Drag", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Set-Ups", null, { s: "INSTRUCTION" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Under Hook Finish Drill", null, { s: "DRILL" }],
  ["Neutral Position", "Neutral - Set-Ups / Control Ties", "Underhook", null, { s: "INSTRUCTION" }],
  // ===================== TOP POSITION =====================
  ["Top Position", "Top - Breakdowns", "Thigh Pry and Spiral", ["Spiral: Anchor & Backpack, Spiral to the Front, Pull the Hip Down, Reset on Top"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Breakdowns", "Waist & Lace", ["Waist & Lace — Change Hands, Drive Flat"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Breakdowns", "3-Breakdown Review (Waist & Lace, Arm Chop, Spiral)", ["Waist & Lace: Change Hands, Drive Flat", "Arm Chop: Tight Waist, Arm-Chop, Drive the Knee Through the Butt", "Spiral: Anchor & Backpack, Spiral to Front, Pull Hip Down, Reset on Top"], { s: "DRILL" }],
  ["Top Position", "Top - Breakdowns", "Far Knee & Far Ankle", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Breakdowns", "Near Arm Chop & Drive", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Breakdowns", "Breakdowns", ["ADD"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Breakdowns", "Waist and Far Ankle", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Bundle", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Ball and Chain Series", ["To Half", "To Tilt"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Arm Turks", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Cradle Dogfight", ["Cross Face and Lock Above Elbow as High as Possible", "Post Opposite Hand Behind Bent Knee", "Run His Head to His Knee (Keeping Hand Posted)", "Lock onto Wrist, Applying Cross Face", "Sit Back", "Temple to Temple", "Bottom Knee in Ribs", "On Toes", "Turn Inside Hip Down", "Drive Through Hips of Opponent Until Far Hip Is on the Mat", "Walk Legs Around Towards Head"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Cradle Dogfight, Part 2", ["Temple to Temple", "Bottom Knee in Ribs", "Pressure In to Feel Pressure Back", "Time the Pressure", "Duck Head to Chest", "Knees Slide to Opponent's", "Whip the Cradle Over", "Temple to Temple", "Bottom Knee in Ribs"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Gregor Setup", ["Opponent Posts Out Arm Looking to Bar", "Deep Tight Waist", "Grab and Post Arm on the Mat", "Slide Inside Knee Up to Hip", "Lift and Drag Opponent Over Top of Arm"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Weight Lift", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Penn State", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Jersey Tilt", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Money Tilt", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Leg-In Turns", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Michigan Cradle (Claw)", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Roll Back Cradle", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Far-Side Cradle", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Gillespie Bar", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Half Nelson w/ One-on-One", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Half Nelson Block", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Half Nelson Bar & Half", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Half Nelson", ["Hand on Head, Head on Hand", "Palm Deep, Covering Head", "Drive at 1 O'Clock", "Settle Chest Back", "Bent Leg, Straight Leg", "Reverse Half"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Crunch Cradle", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Tilts", ["Leg Sandwich", "Ankle to Ankle, Knee to Knee", "Kick Stand", "Hips in Bread Basket", "Arm Bar Tilt w/ Wrist"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Chase Half Nelson on the Transition", ["Anytime There Is a High Shoulder", "Works Off a One-on-One or w/ the Arm Blocked", "Chase Immediately as the Opponent Hits the Mat — Before They Base Out"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "2 on 1 Tilt Set-Up", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Arm Bar (Top Turn)", ["Base", "Belly", "Wrist"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Arm Bar Tilt", ["Base", "Belly"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Arm Bar w/ 1 on 1", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Arm Bar w/ Half", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Cradle", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Far Side/Cross Face Cradle - From Iowa/Cradle Ride", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Half Nelson - From Base", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Half Nelson - From Belly", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Near Side Cradle - From Iowa/Cradle Ride", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Short Arm Bar", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Tight Waist & Half Nelson", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Tilt", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Turk & Low Leg Cradle", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Wrist & Cradle", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Wrist & Half Nelson", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Turns & Pinning Combinations", "Wrist & Short Arm Bar", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Legs", ["Claw/Spiral", "Double Thigh Pry", "Cross Wrist", "Belly Openings (Pinch, Tickle)"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "1 on 1", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Cross Wrist", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Iowa", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "2 on 1", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Leg Turk", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Cross Wrist Series", ["Pocket"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Leg Breakdown", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Counter Motion / Open Hips to Sky", ["Weight Forward and on Hands", "Heel First", "Lead with Knee", "Anchor Up, Cross Body (Elbow to Mid Chest/Elevate Far Ankle)"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Leg Turns", ["Cross Face", "Jacobs", "Power Half", "Splits", "Guillotine", "Double Grapes", "Ball and Chain w/ Bar", "Cradle"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Rolling Wrists Over w/ One-on-Ones", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Putting Legs In", ["Cross Leverage", "From Scoop", "Chop Across Opposite Side"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Pocket Ride", ["Cheap Points", "Turk", "Half", "Ball Chain"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Navy Ride", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Get Outs", null, { s: "DRILL" }],
  ["Top Position", "Top - Rides & Controls", "Switch & Follow Drill", null, { s: "DRILL" }],
  ["Top Position", "Top - Rides & Controls", "Mat Return Drill", ["Long Arm / Short Arm", "Front Trip / Back Trip", "Claw Return", "Clean Out to Finish", "Anchor & Backpack / Drag Down — Chase the Hips"], { s: "DRILL" }],
  ["Top Position", "Top - Rides & Controls", "Collar Tie", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Cradle Ride - Iowa", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Getting Legs in Drills", null, { s: "DRILL" }],
  ["Top Position", "Top - Rides & Controls", "Leg Offense", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Leg Riding", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Leg Wrestling", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Reaction Drill", null, { s: "DRILL" }],
  ["Top Position", "Top - Rides & Controls", "Returning Opponent From Stand-Up", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Riding Drills", null, { s: "DRILL" }],
  ["Top Position", "Top - Rides & Controls", "Riding Position", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Riding Skills", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Rides & Controls", "Top Drills", null, { s: "INSTRUCTION" }],
  ["Top Position", "Top - Base", "Basic Breakdown Pressure", ["Toe Pressure", "Walk Your Feet", "Bump Under/Over"], { s: "INSTRUCTION" }],
  ["Top Position", "Top - Base", "Bump Drill", ["Bump, Recover, Switch Sides"], { s: "DRILL" }],
  ["Top Position", "Top - Base", "Hip Float Drill (Scank)", null, { s: "DRILL" }],
  ["Top Position", "Top - Base", "Toe Walk to Breakdown", ["Anchor, Backpack, Toe Pressure (Walk the Feet)"], { s: "DRILL" }],
  ["Top Position", "Top - Base", "Improving Position", null, { s: "DRILL" }],
  ["Top Position", "Top - Base", "Crab Walk off Switch to Turk w/ Picture Frame", ["Step Over Switch Leg (Inside)", "Crowd Hips", "Short Choppy Steps", "As You Walk Out Front, Reach Through Legs", "Step In and Turk", "Elevate and Picture Frame"], { s: "DRILL" }],
  ["Top Position", "Top - Base", "Bump Under, Chop Over, Switch Sides", ["Bump Under, Chop Over, Switch Sides", "Backpack Position, Toe Pressure"], { s: "DRILL" }],
  // ===================== BOTTOM POSITION =====================
  ["Bottom Position", "Bottom - Base", "Building A Base", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Base", "Placeholder", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Base", "Base Building", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Base", "Base Building Drills", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Base", "Clearing Wrists", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Base", "Holding Base", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Base", "Holding Your Base Drills", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Base", "Referees Position", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Base", "Sealing Off", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Leg Counter — Swim", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Arm Bar Defense / Awareness", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Half Nelson Defense / Awareness", ["Look Away, Wing Down"], { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Leg Counter — Catch and Pass", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Leg Counter — Mule Kick", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Leg Counter — Hip Down / High Leg", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Leg Defense", ["Kick and Sit", "Kick, Knee Slide, Stand", "Kick and Back Over", "Pop the Ankle and Go", "Hooks and Swim", "Tripod, Cross Leg Over, Roll"], { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Cradle Defense / Awareness", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Hand Fighting", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Half Nelson Defense", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Clearing Crab Ride", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Defend Arm Bar", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Defend Far Side Cradle", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Defend Half Nelson", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Defend Nearside Cradle", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Defending Legs", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Defending Legs Drill", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Defense", "Defending Legs to Cradle", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Defending Tight Waist", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Defense", "Defending Tight Waist Drill", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Defense", "Fighting Off Back", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Falling Forward Switch", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Stand Up Finishes", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Sit Out", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Stand Up Set Ups", ["Step Up, Block & Belly, Step Up (Head & Shoulder)", "Pressure Back, Peel Hands, Turn & Face"], { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Referee's Position — Starting Stance", ["Bottom: Palms on Mat, Toes Flat or Curled — Coach's Choice", "Top: Set on Command Before the Whistle"], { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Bent Over Switch", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Standing Switch (\"Okie\")", ["Back Step", "Hip Heist"], { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Sit Out - Turn In", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Switch", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Stand Up (Inside Leg)", ["Head and Shoulders Back", "Step to Heel", "Wrist Control", "Elbow In w/ Wrist Bent Out", "Find the Head", "Rotate Back Over Foot/Knee"], { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Peterson", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Sit-Out Turn-in", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Sit-Out Hip Heist", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Granby Roll", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Houdini", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Bear Crawl to Hip Heist", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Hip Heist Drill", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Crab Walk off Switch", ["Step Over Switch Leg (Inside)", "Crowd Hips", "Short Choppy Steps", "Circle Out Front and Look for High Shoulder"], { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Sit-Out turn-In Follow", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Switch-Switch-Switch-Switch", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Sit-Out Turn-In Follow (2x) - Switch", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Sit-Out Turn-In Follow (2x) - Stand-Up", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Bottom Drills", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "First Move Drills", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Granby Drills", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Hand Fighting to Escape", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Hip Heist", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Hip Heist Drills", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Hips Away Sit Out", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Peterson Roll", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Push Back Sit-Out", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Sit & Switch", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Sit-Out", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Stand Up", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Stand-Up", null, { s: "INSTRUCTION" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Stand-Up Drills", null, { s: "DRILL" }],
  ["Bottom Position", "Bottom - Escapes & Reversals", "Standing Switch", null, { s: "INSTRUCTION" }],
  // ===================== GAMES =====================
  ["Games", "Games", "Spin Drill", null, { s: "DRILL" }],
  ["Games", "Games", "Round Robin", ["Wrestlers Take Turns Coming Out After an Equal Amount of Time", "When Down on the Mat, the New Wrestler Assumes the Top Position, Then Switches the New Man to Bottom"], { s: "GAME" }],
  ["Games", "Games", "King of the Mat", ["Goal Is to Win — Works Best When the Group Is Even in Ability", "Part 1: Takedowns for 5 Minutes Continuous Time. Winner Stays In!", "Part 2: Takedowns for 5 Minutes Continuous Time. Loser Stays In!", "Part 3: Mat Wrestling for 5 Minutes of 30-Second Intervals. Most Points Comes Out!", "Ties: For Parts 1-2 the Wrestler In Longest Comes Out; for Part 3, Mat Wrestling in 30-Second Intervals Decides It"], { s: "GAME" }],
  ["Games", "Games", "Float & Check", ["Sit-Outs (Follow Both Ways)", "Re-Switch Switches & Standing Switches", "Wrist Rolls & Shoulder Rolls", "All of the Above"], { s: "GAME" }],
  ["Games", "Games", "Scoring Situations", null, { s: "GAME" }],
  ["Games", "Games", "7-Second Starts", ["Top Man Moves First", "Bottom Man Moves First", "Both Move on Whistle"], { s: "GAME" }],
  ["Games", "Games", "Ride-Out Contests", null, { s: "GAME" }],
  ["Games", "Games", "Any Part of Any Pinning Situation", ["On Knees", "Broken Down", "On Back"], { s: "GAME" }],
  ["Games", "Games", "Spin & Hip", null, { s: "GAME" }],
  ["Games", "Games", "Sharks", ["Groups of 3 Wrestling — Each Wrestler Stays In for Six and One-Half Minutes Except \"B,\" Who Stays In for Eight and One-Half Minutes (Advantage: Done First)", "Each New Partner Match-Up Wrestles the Entire Two-and-One-Half or Two-Minute Period", "Period 1: 2:30, Period 2: 2:00, Period 3: 2:00", "First Period Starts from Neutral", "Coach May Choose to Release Wrestlers After Each Takedown or Continue Wrestling", "Return All Wrestlers to Feet for a Fresh Start After Each Takedown/Continue Period", "Last Two Periods Wrestled for Four Starts, Maintaining the Same Starting Position (Two on Each Side)"], { s: "GAME" }],
  ["Games", "Games", "Behind Standing", null, { s: "GAME" }],
  ["Games", "Games", "Cradles on Each Other", null, { s: "GAME" }],
  ["Games", "Games", "Stay In for 6 Minutes", ["Groups of 3 — Doubles Time Spent from the Neutral Position at the Expense of Mat Wrestling", "A New Wrestler Comes In for Each New Start; No Wrestler Sits Out for Long", "Takedowns: 4:00 Intervals", "Down Position: 2:00 Intervals", "Do Not Allow Any Wrestler to Sit Down During the 30-Second Mat-Wrestling Intervals"], { s: "GAME" }],
  ["Games", "Games", "Rock of Gibraltar", ["Bottom Man Holds Base"], { s: "GAME" }],
  ["Games", "Games", "Iowa vs. Oklahoma", null, { s: "GAME" }],
  ["Games", "Games", "Capture the Shoe", null, { s: "GAME" }],
  // ===================== LIVE WRESTLING =====================
  ["Live Wrestling", "Live Wrestling", "King of the Mat", ["Winner Stays On, Next Wrestler Rotates In", "Loser Goes to the End of the Line"], { s: "LIVE" }],
  ["Live Wrestling", "Live Wrestling", "Neutral Only", ["Start on Feet", "Restart on Feet After Each Takedown/Exposure"], { s: "LIVE" }],
  ["Live Wrestling", "Live Wrestling", "World Series", ["Best of 7 (Takedowns)"], { s: "LIVE", why: "Rotating round-robin live-wrestling format used across many practices." }],
  ["Live Wrestling", "Live Wrestling", "A-B-C's", null, { s: "LIVE" }],
  ["Live Wrestling", "Live Wrestling", "Bottom Only", ["Return back to Bottom Position after each Escape or Reversal"], { s: "LIVE" }],
  ["Live Wrestling", "Live Wrestling", "Groups of 4", null, { s: "LIVE" }],
  ["Live Wrestling", "Live Wrestling", "Situations", null, { s: "LIVE" }],
  ["Live Wrestling", "Live Wrestling", "Top - Bottom - Out", null, { s: "LIVE" }],
  ["Live Wrestling", "Live Wrestling", "Top Only", ["Return back to Top Position after each Escape or Reversal"], { s: "LIVE" }],
];

/* ============================== SEED HISTORY ==============================
 * Transcribed from the program's "Dashboard History.pdf" — three honor rolls.
 * Shape per entry: [weight, name, years]
 */

const HISTORY_SEED = {
  INTERSECTIONAL_STATE: [
    ["190", "Elijah Diakomihalis", "2024"],
    ["152", "Rocco Camillaci", "2022"],
    ["99-120", "Greg Diakomihalis", "2020,2019,2018,2017,2016"],
    ["99", "Gregor McNeil", "2019"],
    ["126", "Ryan Burgos", "2019"],
    ["195", "Sam Deprez", "2019"],
    ["160-182", "Lou Deprez", "2017,2016,2015"],
    ["99-138", "Yianni Diakomihalis", "2016,2015,2014,2013"],
    ["145", "Vincent Deprez", "2014"],
    ["119", "Andy Antonucci", "1989"],
    ["155", "Rick Sadwick", "1988,1987"],
    ["112", "Dave Pitoni", "1986"],
    ["145", "Dave Juergens", "1975"],
  ],
  SECTION_V_STATE_QUALIFIER: [
    ["103", "Chrystian Velez", "2026"],
    ["108-132", "Jon Testa", "2026,2025,2024"],
    ["126", "Nicholas Testa", "2026"],
    ["152", "Philip Testa", "2025"],
    ["101", "Lukas Yeager", "2024"],
    ["170", "Landon Lazarek", "2024"],
    ["189-190", "Elijah Diakomihalis", "2024,2023"],
    ["102", "Jonathan Testa", "2023"],
    ["215", "Nathan Kasper", "2023"],
    ["99-152", "Rocco Camillaci", "2022,2020,2019,2018"],
    ["99-138", "Ryan Burgos", "2020,2019,2018,2017"],
    ["99-120", "Greg Diakomihalis", "2020,2019,2018,2017,2016"],
    ["285", "Collin Burns", "2020"],
    ["99", "Gregor McNeil", "2019"],
    ["170-195", "Sam Deprez", "2019,2018,2017"],
    ["113-126", "Austin Hertel", "2017,2016,2015"],
    ["120-182", "Lou Deprez", "2017,2016,2015,2014,2013"],
    ["170-195", "Mike Spallina", "2017,2016,2015"],
    ["99-138", "Yianni Diakomihalis", "2016,2015,2014,2013"],
    ["182", "Hobie Strassner", "2015"],
    ["103-145", "Vincent Deprez", "2014,2013,2012,2011"],
    ["145-152", "Anthony Deprez", "2014,2013"],
    ["160", "John Velieri", "2009"],
    ["125-130", "Mark Ranzenbach", "2007,2006"],
    ["135", "Pat Hanscomb", "2000"],
    ["177", "Mark Schermerhorn", "1996"],
    ["105-119", "Andy Antonucci", "1989,1988"],
    ["155", "Rick Sadwick", "1988,1987"],
    ["112", "Dave Pitoni", "1986"],
    ["145", "Dave Juergens", "1975"],
    ["105", "Clark Barnard", "1974"],
    ["155", "Clayton Barnard", "1973"],
  ],
  SECTION_V_CLASS: [
    ["103", "Chrystian Velez", "2026"],
    ["124-132", "Jon Testa", "2026,2025"],
    ["126", "Nicholas Testa", "2026"],
    ["101-108", "Lukas Yeager", "2025,2024"],
    ["152-170", "Landon Lazarek", "2024,2023"],
    ["189-190", "Elijah Diakomihalis", "2024,2023"],
    ["102", "Jonathan Testa", "2023"],
    ["215", "Nathan Kasper", "2023"],
    ["285", "Chris Fronczak", "2023"],
    ["99-152", "Rocco Camillaci", "2022,2021,2020,2019,2018"],
    ["126", "Tyler Simons", "2022"],
    ["99-138", "Ryan Burgos", "2020,2019,2018,2017"],
    ["99-120", "Greg Diakomihalis", "2020,2019,2018,2017,2016"],
    ["285", "Collin Burns", "2020,2018"],
    ["99", "Gregor McNeil", "2019"],
    ["152", "Mike Fronczak", "2019"],
    ["170-195", "Sam Deprez", "2019,2018,2017"],
    ["113-126", "Austin Hertel", "2017,2016,2015"],
    ["120-182", "Lou Deprez", "2017,2016,2015,2014,2013"],
    ["152-195", "Mike Spallina", "2017,2016,2015,2013"],
    ["220", "Nate Whybra", "2017"],
    ["99-138", "Yianni Diakomihalis", "2016,2015,2014,2013,2012"],
    ["182", "Hobie Strassner", "2015"],
    ["220", "John Fuino", "2015"],
    ["96-145", "Vincent Deprez", "2014,2013,2012,2011,2010"],
    ["145-152", "Anthony Deprez", "2014,2013"],
    ["182", "Dan Norris", "2014"],
    ["145", "Jim Hough", "2011"],
    ["160-171", "John Velieri", "2009,2008"],
    ["96-130", "Mark Ranzenbach", "2007,2006,2004"],
    ["125", "Joey Ranzenbach", "2005"],
    ["130-135", "Pat Hanscomb", "2000,1998"],
    ["177", "Mark Schermerhorn", "1996"],
    ["177", "Bob Streb", "1995"],
    ["91", "Mark Spitzer", "1993"],
    ["126", "Scott Yockel", "1993"],
    ["155", "Craig Reynolds", "1990"],
    ["91", "Don Spaulding", "1989"],
    ["105-119", "Andy Antonucci", "1989,1988"],
    ["132", "Steve LaFountain", "1989"],
    ["138", "Pat White", "1989"],
    ["155", "Rick Sadwick", "1988,1987"],
    ["105-112", "Dave Pitoni", "1986,1985"],
    ["91", "Dan Goodwin", "1985"],
    ["167", "Gregg Sadwick", "1984"],
    ["215", "Steve Obenhofer", "1982"],
    ["112-119", "Chris Kellman", "1979,1978"],
    ["145", "George Eblacker", "1978"],
    ["132", "Chuck Partridge", "1976"],
    ["177", "Bob Clark", "1976"],
    ["119", "Clark Barnard", "1975"],
    ["145", "Dave Juergens", "1975"],
  ],
};

/* ============================== UTILITIES ============================== */

let SEQ = 0;
function uid() {
  SEQ += 1;
  return "c" + Date.now().toString(36) + SEQ.toString(36) + Math.random().toString(36).slice(2, 7);
}

const pad2 = (n) => String(n).padStart(2, "0");

/** Lets coaches type "calendar.google.com" without it being treated as a relative link. */
function hrefFor(url) {
  const trimmed = (url || "").trim();
  return /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** A small per-site icon for a Quick Link, via Google's public favicon
 *  service — no API key, no backend, and it already has a generic
 *  fallback icon for sites that don't serve their own favicon. */
function faviconFor(url) {
  try {
    const { hostname } = new URL(hrefFor(url));
    return `https://www.google.com/s2/favicons?sz=64&domain=${hostname}`;
  } catch {
    return null;
  }
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/**
 * Parses a wall-clock time the coach typed ("6:00 PM", "6pm", "18:00") into
 * minutes past midnight, or null if it isn't a time. Plain "6" is read as
 * afternoon practice (18:00) since a high-school room never starts at 6am.
 */
function parseClock(text) {
  const s = String(text || "").trim().toLowerCase();
  if (!s) return null;
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?$/);
  if (!m) return null;
  let hour = Number(m[1]);
  const mins = m[2] ? Number(m[2]) : 0;
  if (hour > 23 || mins > 59) return null;
  const mer = m[3] ? m[3][0] : null;
  if (mer === "p" && hour < 12) hour += 12;
  else if (mer === "a" && hour === 12) hour = 0;
  else if (!mer && hour >= 1 && hour <= 7) hour += 12; // bare "6" means 6 PM
  return hour * 60 + mins;
}

/** Elapsed minutes between two clock strings, rolling past midnight. */
function clockDuration(startTime, endTime) {
  const a = parseClock(startTime);
  const b = parseClock(endTime);
  if (a === null || b === null) return null;
  return b >= a ? b - a : b + 24 * 60 - a;
}

/**
 * Parses a "YYYY-MM-DD" date-only string as a local-midnight Date.
 * `new Date("YYYY-MM-DD")` parses as UTC midnight per the ISO-8601 spec, which
 * shifts a day backwards in any timezone behind UTC — this builds from parts.
 */
function parseDateOnly(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Date(y, m - 1, d);
}
const dateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** The wrestling season a date falls in, as the year it starts — a season
 * runs Sept 1 through Aug 31, so June 2027 belongs to the season that
 * started September 2026, keyed here as 2026. Used to scope practice
 * numbering (see renumberPractices) so it restarts at 1 each season
 * instead of running the whole team's history as one long count. */
function seasonKey(dateStr) {
  const [y, m] = String(dateStr).split("-").map(Number);
  return m >= 9 ? y : y - 1;
}
const seasonLabel = (startYear) => `${startYear}–${String(startYear + 1).slice(2)}`;

const fmtLong = (s) =>
  parseDateOnly(s).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const fmtFull = (s) =>
  parseDateOnly(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const fmtDay = (s) => parseDateOnly(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
const fmtShort = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

function parseYears(years) {
  return String(years)
    .split(/[,\s]+/)
    .map((y) => y.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => !Number.isNaN(n));
}
function maxYear(years) {
  const parsed = parseYears(years);
  return parsed.length ? Math.max(...parsed) : 0;
}

// Case-insensitive, number-aware A–Z ("Tilt 2" before "Tilt 10").
const alphaCompare = (a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true });

// Ordered (listed) values sort by their stored index; everything else falls back to
// alphabetical and is appended after — "A-Z by default, manual override when needed".
function sortByCustomOrder(values, orderList) {
  const map = new Map((orderList || []).map((v, i) => [v, i]));
  return [...values].sort((a, b) => {
    const oa = map.get(a);
    const ob = map.get(b);
    if (oa !== undefined && ob !== undefined) return oa - ob;
    if (oa !== undefined) return -1;
    if (ob !== undefined) return 1;
    return alphaCompare(a, b);
  });
}

const ENTITIES = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
function stripHtml(html) {
  return String(html || "")
    .replace(/<\/(p|div|li|br)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&amp;|&lt;|&gt;|&quot;|&#39;/g, (m) => ENTITIES[m] || m)
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* ---- Rich text for Playbook fields (Why, Common Errors, cues) ----
 * Stored as the same small HTML the practice-plan Teaching Cues editor
 * produces. Older entries are plain text, so everything that reads these
 * fields accepts either. */
const isHtml = (s) => /<\/?(b|i|u|strong|em|ul|ol|li|br|p|div|span)\b[^>]*>/i.test(String(s || ""));
const RICH_ALLOWED = new Set(["B", "I", "U", "STRONG", "EM", "UL", "OL", "LI", "BR", "P", "DIV"]);
/** Keeps only the formatting tags the editor makes; drops every attribute. */
function sanitizeRich(html) {
  if (typeof DOMParser === "undefined") return escapeHtml(stripHtml(html));
  const doc = new DOMParser().parseFromString(`<div>${html || ""}</div>`, "text/html");
  const clean = (node) => {
    let out = "";
    for (const ch of node.childNodes) {
      if (ch.nodeType === 3) out += escapeHtml(ch.textContent);
      else if (ch.nodeType === 1) {
        const inner = clean(ch);
        const tag = ch.tagName;
        if (tag === "BR") out += "<br>";
        else if (RICH_ALLOWED.has(tag)) out += `<${tag.toLowerCase()}>${inner}</${tag.toLowerCase()}>`;
        else out += inner;
      }
    }
    return out;
  };
  return clean(doc.body.firstChild);
}
/** Plain text (older entries) or editor HTML → safe HTML for display/editing. */
function toRichHtml(v) {
  if (!v) return "";
  return isHtml(v) ? sanitizeRich(v) : escapeHtml(v).replace(/\n/g, "<br>");
}
const isBlankRich = (v) => stripHtml(v).trim() === "";
/** Editor HTML → stored value: null when empty, so "Why"/"Common Errors" headings stay hidden. */
const richOrNull = (v) => (isBlankRich(v) ? null : (isHtml(v) ? sanitizeRich(v) : String(v).trim()));
/** A bulleted editor value → one cue per bullet (or per line when not bulleted). */
function richToCueList(html) {
  if (!html) return [];
  if (typeof DOMParser !== "undefined" && /<li\b/i.test(html)) {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
    return [...doc.querySelectorAll("li")].map((li) => sanitizeRich(li.innerHTML).replace(/(<br>)+$/, "")).filter((c) => !isBlankRich(c));
  }
  return String(html).split(/<br\s*\/?>|<\/div>|<\/p>|\n/i).map((c) => sanitizeRich(c)).filter((c) => !isBlankRich(c));
}
/** Read-only rendering of a Playbook rich-text value. */
function RichText({ value, className = "xs", style }) {
  return <div className={`${className} rich`} style={style} dangerouslySetInnerHTML={{ __html: toRichHtml(value) }} />;
}

/** A playbook item's cues as the bullet-list HTML a Teaching Cues field
 * (RichTextEditor) actually renders — matching the <ul><li> that field's
 * own "Bullet list" button produces, instead of one pipe-separated line. */
function cuesToHtml(cues) {
  if (!cues || cues.length === 0) return "";
  return `<ul>${cues.map((c) => `<li>${toRichHtml(c.text)}</li>`).join("")}</ul>`;
}

/** Shared by resolveAdHocToPlaybook and resolveAllAdHocToPlaybook: finds an
 * existing playbook item matching this label (case-insensitive) or creates
 * one under a catch-all "Uncategorized" position, seeded from this row's
 * own Teaching Cues. Takes the syllabus array to search/append to as a
 * plain argument (not read from state directly) so the bulk version can
 * thread one running array through several rows without losing an item it
 * just created to an earlier row in the same batch. */
function resolveOneAdHocItem(syllabus, category, label, teachingCuesHtml) {
  const match = syllabus.find((i) => i.name.trim().toLowerCase() === label.toLowerCase());
  if (match) return { syllabus, itemId: match.id, seededCue: cuesToHtml(match.cues) };
  const itemId = uid();
  const plainCue = stripHtml(teachingCuesHtml).trim();
  const order = syllabus.length ? Math.max(...syllabus.map((x) => x.order || 0)) + 1 : 0;
  const newItem = {
    id: itemId, situation: null, position: "Uncategorized", structure: category,
    name: label, order, why: null, commonErrors: null,
    cues: plainCue ? [{ id: uid(), order: 0, text: plainCue }] : [],
  };
  return { syllabus: [...syllabus, newItem], itemId, seededCue: plainCue };
}

function toCsv(rows) {
  return rows
    .map((r) =>
      r
        .map((c) => {
          const s = c === null || c === undefined ? "" : String(c);
          return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        })
        .join(",")
    )
    .join("\n");
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const src = String(text).replace(/\r\n?/g, "\n");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function download(filename, text, type) {
  const blob = new Blob([text], { type: type || "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatBytes(n) {
  if (n == null) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/* Portal target for fixed-position dropdowns (GlobalSearch results,
   CustomizeMenu). Must stay inside #mp-root rather than document.body —
   the app's colors are CSS custom properties scoped to .mp, which don't
   cascade to a portal's sibling subtree, so anything portaled straight to
   <body> rendered with a transparent background and invisible text. */
function mpPortalTarget() {
  return document.getElementById("mp-root") || document.body;
}

/* ============================== SHARED UI ============================== */

const TONE = {
  red: { bg: "var(--tone-red-bg)", color: "var(--tone-red-color)", border: "var(--tone-red-border)" },
  orange: { bg: "var(--tone-orange-bg)", color: "var(--tone-orange-color)", border: "var(--tone-orange-border)" },
  amber: { bg: "var(--tone-amber-bg)", color: "var(--tone-amber-color)", border: "var(--tone-amber-border)" },
  emerald: { bg: "var(--tone-emerald-bg)", color: "var(--tone-emerald-color)", border: "var(--tone-emerald-border)" },
  blue: { bg: "var(--tone-blue-bg)", color: "var(--tone-blue-color)", border: "var(--tone-blue-border)" },
  slate: { bg: "var(--tone-slate-bg)", color: "var(--tone-slate-color)", border: "var(--tone-slate-border)" },
};
const toneOf = (tone) => TONE[tone in TONE ? tone : "slate"];

/* Small inline glyphs for status pills — stroke-based so they inherit the
   pill's own tone color (currentColor) instead of carrying their own. */
function PillIcon({ children }) {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      {children}
    </svg>
  );
}
function LockIcon() {
  return <PillIcon><rect x="5" y="11" width="14" height="10" rx="1.5" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></PillIcon>;
}
function PencilIcon() {
  return <PillIcon><path d="M4 20l1-4L16 5l3 3L8 19l-4 1Z" /></PillIcon>;
}
function ClockIcon() {
  return <PillIcon><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></PillIcon>;
}
function CheckIcon() {
  return <PillIcon><path d="M4 12l5 5L20 6" /></PillIcon>;
}
function TrophyIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" className="hof-icon">
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 5H5a2 2 0 0 0 2 3.5M16 5h3a2 2 0 0 1-2 3.5" />
      <path d="M10 14h4v3h-4z" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </svg>
  );
}

/* Screen-hidden, print-only footer — carries the program's own name and
   tagline onto printed practice plans, weigh-in sheets, and calendars,
   so a page handed to a captain or parent still reads as this team's. */
function PrintFooter() {
  const { state } = useApp();
  return (
    <p className="print-footer">
      {state.program.name} — Plan. Teach. Develop. Win.
    </p>
  );
}

function Pill({ label, tone, icon }) {
  const t = toneOf(tone);
  return (
    <span className="pill" style={{ background: t.bg, color: t.color, borderColor: t.border, display: "inline-flex", alignItems: "center", gap: 4 }}>
      {icon}
      {label}
    </span>
  );
}

function Field({ label, children, style }) {
  return (
    <label className="fld" style={style}>
      <span>{label}</span>
      {children}
    </label>
  );
}

/**
 * Two-step confirmation for destructive actions.
 *
 * The app runs inside a sandboxed iframe, where the browser blocks modal
 * dialogs — window.confirm() never shows anything and returns false, so any
 * action gated behind it silently does nothing. This asks inline instead.
 *
 * onConfirm may return a string to refuse the action and show that reason.
 */
function ConfirmButton({
  label,
  message,
  confirmLabel = "Delete",
  className = "btn btn-ghost btn-sm iconbtn",
  confirmClassName = "btn btn-o btn-sm",
  title,
  ariaLabel,
  disabled,
  onConfirm,
}) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState(null);

  function run(e) {
    e.stopPropagation();
    const refusal = onConfirm();
    if (typeof refusal === "string") {
      setError(refusal);
      setAsking(false);
      return;
    }
    setAsking(false);
    setError(null);
  }

  if (!asking) {
    return (
      <span className="row gap2 wrapf">
        <button
          className={className}
          title={title}
          aria-label={ariaLabel}
          disabled={disabled}
          onClick={(e) => { e.stopPropagation(); setError(null); setAsking(true); }}
        >
          {label}
        </button>
        {error && <span className="xs" style={{ color: "var(--tone-red-color)" }}>{error}</span>}
      </span>
    );
  }

  return (
    <span className="row gap2 wrapf" onClick={(e) => e.stopPropagation()}>
      {message && <span className="xs muted">{message}</span>}
      <button className={confirmClassName} onClick={run}>{confirmLabel}</button>
      <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); setAsking(false); }}>Cancel</button>
    </span>
  );
}

/**
 * Highlights a field's existing value when you click into it, so typing
 * replaces it instead of appending to whatever was pre-filled. Click a second
 * time to place the cursor and edit in place.
 *
 * Runs on the root element via focus bubbling rather than being wired onto
 * every input by hand — new fields get the behavior for free.
 */
function selectOnFocus(e) {
  const el = e.target;
  if (!el || el.tagName !== "INPUT") return;
  if (!["text", "number", "search", "tel", ""].includes(el.type)) return;
  if (el.readOnly || el.disabled || !el.value) return;
  // Deferred: Safari clears the selection if you set it during the focus event.
  // That defer is exactly what made this unsafe — a fast click-then-type (or
  // rapid tabbing between fields) could land a keystroke or two *before* this
  // callback ran, so the select() below would grab a value that now includes
  // what the user just typed, and the very next keystroke would wipe it out.
  // Snapshotting the value at focus time and re-checking it here skips the
  // selection entirely once that's happened, instead of clobbering it.
  const valueAtFocus = el.value;
  requestAnimationFrame(() => {
    try {
      if (document.activeElement === el && el.value === valueAtFocus) el.select();
    } catch (err) { /* some input types reject select() */ }
  });
}

/**
 * The practice a new one should inherit time and location from: the same
 * team's most recent practice on or before `beforeDate`, falling back to its
 * latest practice overall when you're scheduling into a gap.
 */
function previousPractice(practices, teamId, beforeDate) {
  const mine = practices
    .filter((p) => p.teamId === teamId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  if (!mine.length) return null;
  return mine.find((p) => !beforeDate || p.date <= beforeDate) || mine[0];
}

/**
 * Default colors handed to teams in order, chosen to stay distinguishable on
 * the dark theme. Past the end of the list teams cycle back around and can be
 * recolored by hand in Settings.
 */
const TEAM_COLORS = ["#4aa3df", "#ffa233", "#39b385", "#b57bee", "#f1c40f", "#ff6b6b", "#5bd1d7", "#e88fb0"];

/**
 * Extra per-wrestler fields carried over from a club's registration/roster
 * spreadsheet — everything beyond what MatPlan itself needs (name, teams,
 * weight class, active). All free text so a club's own conventions (how they
 * write a discount, what "Net" means to them, etc.) pass through untouched.
 */
const WRESTLER_DETAIL_FIELDS = [
  "firstName", "lastName", "dob", "gender", "age", "grade",
  "parentName", "parentCell", "email",
  "emergencyContactName", "emergencyContactPhone",
  "allergies",
  "insurance", "policyNumber",
  "address", "city", "state", "zip",
  "discountName", "discountAmount", "refunds", "net", "list",
];
const emptyWrestlerDetails = () => Object.fromEntries(WRESTLER_DETAIL_FIELDS.map((f) => [f, ""]));

const WRESTLER_LEVELS = [1, 2, 3, 4];
const LEVEL_LABEL = { 1: "Beginner", 2: "Intermediate", 3: "Advanced", 4: "Elite" };
const GRADE_OPTIONS = ["K", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

const teamColor = (team) => (team && team.color) || TEAM_COLORS[0];

/** Hex to rgba, for tinting a pill without washing out the dark background. */
function tint(hex, alpha) {
  const h = String(hex || "").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n) || full.length !== 6) return `rgba(74,163,223,${alpha})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function hexToHsl(hex) {
  const h = String(hex || "").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n) || full.length !== 6) return null;
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let hue;
  if (max === r) hue = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) hue = (b - r) / d + 2;
  else hue = (r - g) / d + 4;
  return { h: (hue / 6) * 360, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

/**
 * Team colors come from a plain browser color wheel (see TeamsCard), so a
 * coach can land on anything — including a near-white or near-black pick,
 * common for a team that actually wears white or black. Used raw, those
 * collapse the tinted "practice" pill to flat grey and turn the solid
 * "competition" pill into a jarring bright/dark block. Clamping lightness
 * into a safe band keeps every team's color legible and still reading as
 * *their* color (grey-in, grey-out for a true white/black pick) rather than
 * flattening or blowing out against the app's dark surfaces.
 */
function displayTeamColor(hex) {
  const hsl = hexToHsl(hex);
  if (!hsl) return hex;
  const l = Math.min(68, Math.max(32, hsl.l));
  return hslToHex(hsl.h, hsl.s, l);
}

/** WCAG relative luminance — HSL lightness alone picks badly for saturated
 * hues (yellow reads much brighter than its lightness number suggests). */
function relLuminance(hex) {
  const h = String(hex || "").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n) || full.length !== 6) return 0.5;
  const chan = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * chan((n >> 16) & 255) + 0.7152 * chan((n >> 8) & 255) + 0.0722 * chan(n & 255);
}

/** Picks whichever of dark/light text has better contrast against a solid
 * fill of `hex`, so every hue — including bright yellows and greens — stays
 * readable, not just colors that happen to be "dark" or "light" by name. */
function idealTextOn(hex) {
  const bgL = relLuminance(hex) + 0.05;
  const contrastWith = (textHex) => {
    const textL = relLuminance(textHex) + 0.05;
    return bgL > textL ? bgL / textL : textL / bgL;
  };
  return contrastWith("#16181a") >= contrastWith("#f5f5f3") ? "#16181a" : "#f5f5f3";
}

/** WCAG contrast ratio between two arbitrary colors — used to warn when a
 *  custom text/background pair in Customize Appearance would be hard to
 *  read, rather than letting it save silently. */
function contrastRatio(hexA, hexB) {
  const lA = relLuminance(hexA) + 0.05;
  const lB = relLuminance(hexB) + 0.05;
  return lA > lB ? lA / lB : lB / lA;
}

/**
 * Team color carries which team; fill carries which kind of event — practices
 * are tinted, competitions solid — so both read at a glance in one pill.
 */
function eventPillStyle(color, kind) {
  const c = displayTeamColor(color);
  if (kind === "competition") {
    return { background: c, color: idealTextOn(c), borderColor: c, fontWeight: 700 };
  }
  if (kind === "event") {
    return { background: tint(c, 0.18), color: c, borderColor: tint(c, 0.55), borderStyle: "dashed" };
  }
  return { background: tint(c, 0.18), color: c, borderColor: tint(c, 0.55) };
}

/** Freeform suggestions offered on the team-event Name field — a datalist,
 * not a fixed set, so a coach can still type anything else. */
const TEAM_EVENT_SUGGESTIONS = ["Parents Meeting", "Fundraiser", "Team Gathering", "Team Banquet", "Picture Day", "Senior Night"];

const BASELINE_FIELDS = ["startTime", "endTime", "location", "address"];

/**
 * What a new practice should start with: the team's baseline where one is set,
 * otherwise whatever that team's last practice used. The baseline is the
 * season's standing slot and room; individual practices override it freely.
 */
function practiceDefaults(state, teamId, beforeDate) {
  const team = state.teams.find((t) => t.id === teamId) || {};
  const prior = previousPractice(state.practices, teamId, beforeDate) || {};
  const out = {};
  for (const key of BASELINE_FIELDS) {
    const base = team[`default${key[0].toUpperCase()}${key.slice(1)}`];
    out[key] = (base && String(base).trim()) || prior[key] || "";
  }
  return out;
}

/** Entries actually wrestling — scratched names stay on the sheet but don't count. */
const weighingIn = (sheet) => (sheet ? sheet.entries.filter((e) => e.available !== false) : []);

/** "12 wrestlers · 2 scratched", or just the count when nobody is out. */
function sheetCount(sheet) {
  if (!sheet) return "";
  const out = sheet.entries.length - weighingIn(sheet).length;
  return `${weighingIn(sheet).length} wrestlers${out ? ` · ${out} scratched` : ""}`;
}

/** Team picker. `allLabel` turns it into a filter with an all-teams option. */
function TeamSelect({ value, onChange, allLabel, style }) {
  const { state } = useApp();
  const teams = [...state.teams].sort((a, b) => a.order - b.order);
  return (
    <select className="inp" style={style} value={value || ""} onChange={(e) => onChange(e.target.value || null)}>
      {allLabel && <option value="">{allLabel}</option>}
      {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  );
}

/**
 * A wrestler's team memberships. Wrestlers can sit on more than one team —
 * a Cup kid who also wrestles Elite — so membership is a list. Reads the old
 * single `teamId` shape too, in case a save predates the migration.
 */
function teamsOf(wrestler) {
  if (Array.isArray(wrestler.teamIds)) return wrestler.teamIds;
  return wrestler.teamId ? [wrestler.teamId] : [];
}

const onRosterOf = (wrestler, teamId) => !teamId || teamsOf(wrestler).includes(teamId);

/** A weigh-in sheet's linked teams, tolerating the old single-`teamId` shape. */
function sheetTeamIds(sheet) {
  if (Array.isArray(sheet.teamIds)) return sheet.teamIds;
  return sheet.teamId ? [sheet.teamId] : [];
}

/** Empty teamIds means "every team" — same no-filter convention as onRosterOf. */
const onRosterOfAny = (wrestler, teamIds) =>
  !teamIds || teamIds.length === 0 || teamsOf(wrestler).some((id) => teamIds.includes(id));

/** Team name for display, tolerating rows whose team was deleted. */
function useTeamName() {
  const { state } = useApp();
  return (teamId) => {
    const t = state.teams.find((x) => x.id === teamId);
    return t ? t.name : null;
  };
}

/**
 * Grows a <textarea> to fit its content, no manual drag-to-resize needed —
 * attach the returned ref to the textarea. Resets to "auto" before
 * reading scrollHeight each time so deleting text shrinks it back down
 * too, not just one-way growth.
 */
function useAutoGrow(value) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return ref;
}

/* ============================== STORE ============================== */

const STORAGE_KEY = "matplan-state";
const SYLLABUS_REVISION = 6;
const NUMBERING_REVISION = 1;
const POSITION_ORDER_REVISION = 1;
const TEACHING_CUES_BULLET_REVISION = 1;
const DOUBLE_ESCAPE_FIX_REVISION = 1;

/**
 * Rebuild a saved state's syllabus from the current seed without breaking
 * archived practices. Practice rows point at syllabus item IDs, so any item
 * whose name still exists keeps its original ID — reconciled practices keep
 * reading correctly. Items dropped from the workbook are retained (marked
 * retired) for the same reason; they just sort to the end.
 */
/**
 * Turns the old free-text `team` strings into Team records and stamps every
 * practice, competition, wrestler, and weigh-in sheet with a teamId.
 *
 * Practice numbers are deliberately NOT renumbered per team — reconciled
 * practices are the record of what happened, and rewriting their numbers would
 * rewrite the archive. Numbering goes per-team from the next new practice on.
 */
function migrateTeams(saved) {
  if (saved.teams && saved.teams.length) return saved;

  const names = [];
  const seen = new Set();
  for (const list of [saved.practices || [], saved.competitions || []]) {
    for (const row of list) {
      const n = (row.team || "").trim();
      if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); names.push(n); }
    }
  }
  if (!names.length) names.push(saved.program?.name || "Varsity");

  const teams = names.map((name, i) => ({ id: uid(), name, order: i, color: TEAM_COLORS[i % TEAM_COLORS.length] }));
  const idFor = (name) => {
    const hit = teams.find((t) => t.name.toLowerCase() === (name || "").trim().toLowerCase());
    return (hit || teams[0]).id;
  };

  const practices = (saved.practices || []).map((p) => ({ ...p, teamId: p.teamId || idFor(p.team) }));
  const competitions = (saved.competitions || []).map((c) => ({ ...c, teamId: c.teamId || idFor(c.team) }));
  const wrestlers = (saved.wrestlers || []).map((w) => ({
    ...w,
    teamIds: Array.isArray(w.teamIds) && w.teamIds.length ? w.teamIds : [w.teamId || teams[0].id],
  }));
  const weighInSheets = (saved.weighInSheets || []).map((s) => {
    if (s.teamId) return s;
    const parent =
      practices.find((p) => p.id === s.practiceId) ||
      competitions.find((c) => c.id === s.competitionId);
    return { ...s, teamId: parent ? parent.teamId : teams[0].id };
  });

  return { ...saved, teams, practices, competitions, wrestlers, weighInSheets };
}

/**
 * Per-team, per-season practice numbering. Walks each team's practices in
 * date order within each wrestling season (Sept 1 – Aug 31) and assigns
 * 1..n — so a team's first practice of a season is #1 regardless of what
 * the other teams were doing that week, and numbering starts back at 1
 * again when a new season rolls over rather than running the whole team's
 * history as one long count.
 *
 * Reconciled practices keep the number they were archived under; the counter
 * steps past them instead. That way fixing the numbering never rewrites the
 * record of a practice that already happened.
 */
function renumberPractices(practices) {
  const byTeamSeason = new Map();
  for (const p of practices) {
    const key = `${p.teamId}::${seasonKey(p.date)}`;
    if (!byTeamSeason.has(key)) byTeamSeason.set(key, []);
    byTeamSeason.get(key).push(p);
  }

  const numbers = new Map();
  for (const list of byTeamSeason.values()) {
    const ordered = [...list].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    let next = 1;
    for (const p of ordered) {
      if (p.reconciledAt && p.practiceNumber != null) {
        numbers.set(p.id, p.practiceNumber);
        next = Math.max(next, p.practiceNumber + 1);
        continue;
      }
      numbers.set(p.id, next);
      next += 1;
    }
  }

  return practices.map((p) => ({ ...p, practiceNumber: numbers.get(p.id) }));
}

/** Gives every team a color, for saves made before teams had one. */
function migrateTeamColors(saved) {
  if (!saved.teams || saved.teams.every((t) => t.color)) return saved;
  return {
    ...saved,
    teams: saved.teams.map((t, i) => ({ ...t, color: t.color || TEAM_COLORS[i % TEAM_COLORS.length] })),
  };
}

/** Turns weight classes into named, reusable sets (state.weightClassSets)
 * that any team can default to and any Weigh-In Sheet can pick — instead
 * of one list baked into a team, which couldn't tell a GRYWL bracket from
 * a NYWAY one. Covers two prior shapes: the very first release (one
 * hardcoded list shared by everyone) and the short-lived per-team
 * `team.weightClasses` array — either way, each distinct list becomes its
 * own named set (named after the team it came from) and the team points
 * at it via `weightClassSetId`. */
function migrateWeightClassSets(saved) {
  if (!saved.teams || saved.teams.every((t) => t.weightClassSetId !== undefined)) return saved;
  const sets = Array.isArray(saved.weightClassSets) ? [...saved.weightClassSets] : [];
  const teams = saved.teams.map((t) => {
    if (t.weightClassSetId !== undefined) return t;
    if (Array.isArray(t.weightClasses) && t.weightClasses.length) {
      const setId = uid();
      sets.push({ id: setId, name: t.name, classes: t.weightClasses });
      const { weightClasses, ...rest } = t;
      return { ...rest, weightClassSetId: setId };
    }
    return { ...t, weightClassSetId: null };
  });
  return { ...saved, teams, weightClassSets: sets };
}

/** Gives every existing Weigh-In Sheet its own resolved class list — sheets
 * used to derive theirs live from their team(s) every render, which meant
 * editing a team's default retroactively reshuffled every past sheet.
 * Snapshotting one now, same as a newly created sheet does. */
function migrateWeighInSheetWeightClasses(saved) {
  if (!saved.weighInSheets || saved.weighInSheets.every((sh) => Array.isArray(sh.weightClasses))) return saved;
  return {
    ...saved,
    weighInSheets: saved.weighInSheets.map((sh) =>
      Array.isArray(sh.weightClasses) ? sh : { ...sh, weightClasses: weightClassesForTeams(saved, sheetTeamIds(sh)) }
    ),
  };
}

/** Splits the old single wrestler.weightClass (actually their recorded body
 * weight, mislabeled) into `weight` (that same number, preserved) and a
 * fresh `weightClass` (a real bracket, picked per-team from now on — the
 * old number rarely lines up with a valid bracket, so it isn't guessed). */
function migrateWrestlerWeight(saved) {
  if (!saved.wrestlers || saved.wrestlers.every((w) => w.weightMigrated)) return saved;
  return {
    ...saved,
    wrestlers: saved.wrestlers.map((w) => {
      if (w.weightMigrated) return w;
      return { ...w, weight: w.weight != null ? w.weight : w.weightClass ?? null, weightClass: null, weightMigrated: true };
    }),
  };
}

/** Splits a Dual Meet's single team/opponent score into `duals[]`, so one
 * calendar event can hold more than one dual (a tri- or quad-meet) — each
 * with its own opponent, score, weight-class-by-weight-class results and
 * exhibitions — instead of the competition itself only ever describing
 * one dual. An existing recorded result becomes that event's first dual;
 * one with nothing recorded yet just starts with an empty list. */
function migrateCompetitionDuals(saved) {
  if (!saved.competitions || saved.competitions.every((c) => c.type !== "DUAL" || Array.isArray(c.duals))) return saved;
  return {
    ...saved,
    competitions: saved.competitions.map((c) => {
      if (c.type !== "DUAL" || Array.isArray(c.duals)) return c;
      const hasResult = c.teamScore != null || c.oppScore != null || c.resultNote;
      const weightClasses = weightClassesForTeams(saved, c.teamId ? [c.teamId] : []);
      const duals = hasResult
        ? [{
            id: uid(),
            opponent: c.name || "Opponent",
            teamScore: c.teamScore ?? null,
            oppScore: c.oppScore ?? null,
            resultNote: c.resultNote ?? null,
            weightClasses,
            bouts: reconcileBouts([], weightClasses),
            exhibitions: [],
          }]
        : [];
      const { teamScore, oppScore, resultNote, ...rest } = c;
      return { ...rest, duals };
    }),
  };
}

/** Gives every Tournament competition a per-weight-class results table and
 * a team placement field, for saves made before those existed. */
function migrateTournamentResults(saved) {
  if (!saved.competitions || saved.competitions.every((c) => c.type !== "TOURNAMENT" || Array.isArray(c.results))) return saved;
  return {
    ...saved,
    competitions: saved.competitions.map((c) =>
      c.type === "TOURNAMENT" && !Array.isArray(c.results)
        ? {
            ...c,
            results: [],
            teamPlacement: c.teamPlacement ?? null,
            weightClasses: Array.isArray(c.weightClasses) ? c.weightClasses : weightClassesForTeams(saved, c.teamId ? [c.teamId] : []),
          }
        : c
    ),
  };
}

/** Backfills the teamEvents collection for saves made before it existed
 * (Parents Meetings, fundraisers, and the like — calendar entries that
 * are neither a practice nor a competition). */
function migrateTeamEvents(saved) {
  if (Array.isArray(saved.teamEvents)) return saved;
  return { ...saved, teamEvents: [] };
}

/** Backfills an auto-drafted Weigh-In Sheet for any competition saved
 * before createCompetition started drafting one automatically, so an old
 * competition gets one exactly the way a newly created one now does. */
function migrateCompetitionWeighIns(saved) {
  if (!saved.competitions || !saved.competitions.length) return saved;
  const sheets = Array.isArray(saved.weighInSheets) ? saved.weighInSheets : [];
  const linked = new Set(sheets.map((sh) => sh.competitionId).filter(Boolean));
  const missing = saved.competitions.filter((c) => !linked.has(c.id));
  if (!missing.length) return saved;
  const teamName = (id) => (saved.teams.find((t) => t.id === id) || {}).name || saved.program.name;
  const newSheets = missing.map((c) =>
    buildWeighInSheet(saved, {
      date: c.date,
      event: c.name,
      homeTeam: teamName(c.teamId),
      visitorTeam: c.type === "DUAL" ? c.name : "",
      teamId: c.teamId,
      competitionId: c.id,
    })
  );
  return { ...saved, weighInSheets: [...sheets, ...newSheets] };
}

/** Backfills `teamIds` for saves made while wrestlers had a single team. */
function migrateRosterTeams(saved) {
  if (!saved.wrestlers || saved.wrestlers.every((w) => Array.isArray(w.teamIds))) return saved;
  const fallback = (saved.teams && saved.teams[0] && saved.teams[0].id) || null;
  return {
    ...saved,
    wrestlers: saved.wrestlers.map((w) => ({
      ...w,
      teamIds: Array.isArray(w.teamIds) && w.teamIds.length ? w.teamIds : [w.teamId || fallback].filter(Boolean),
    })),
  };
}

/** Backfills the club-roster detail fields (parent/emergency contact,
 * medical, insurance, address, dues) for saves made before they existed. */
function migrateWrestlerDetails(saved) {
  if (!saved.wrestlers || saved.wrestlers.every((w) => w.detailsAdded)) return saved;
  return {
    ...saved,
    wrestlers: saved.wrestlers.map((w) => {
      if (w.detailsAdded) return w;
      const patch = {};
      for (const f of WRESTLER_DETAIL_FIELDS) if (w[f] === undefined) patch[f] = "";
      return { ...w, ...patch, detailsAdded: true };
    }),
  };
}

function migrateLinks(saved) {
  if (Array.isArray(saved.links)) return saved;
  return { ...saved, links: [] };
}

function migrateDocuments(saved) {
  if (Array.isArray(saved.documents)) return saved;
  return { ...saved, documents: [] };
}

/**
 * Closes gaps in practice numbering — e.g. a team's #1, #2, #4, #5 after its
 * #3 was deleted before deletePractice started closing that gap itself.
 * Renumbers every team's practices within a season 1..N in date order
 * (ties broken by id, which sorts by creation time), for every season at
 * once, not just the current one.
 */
function migrateSequentialPracticeNumbers(saved) {
  if (!Array.isArray(saved.practices) || saved.practices.length === 0) return saved;
  const groups = new Map();
  for (const p of saved.practices) {
    const key = `${p.teamId}|${seasonKey(p.date)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  const nextNumberById = new Map();
  let changed = false;
  for (const group of groups.values()) {
    const sorted = [...group].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    sorted.forEach((p, i) => {
      const expected = i + 1;
      if (p.practiceNumber !== expected) changed = true;
      nextNumberById.set(p.id, expected);
    });
  }
  if (!changed) return saved;
  return { ...saved, practices: saved.practices.map((p) => ({ ...p, practiceNumber: nextNumberById.get(p.id) })) };
}

/**
 * A row's Teaching Cues used to be seeded from a linked playbook item as one
 * plain-text line ("Jog | Shuffle Inside | Skip"), not the bullet list the
 * Teaching Cues field (a rich text editor) actually renders. Converts any
 * row whose Teaching Cues is still plain text — no HTML tag at all, the
 * signature of that old auto-seed never having been hand-edited since —
 * into a real <ul><li> bullet list, splitting on the old " | " separator
 * (or just wrapping a single line as one bullet if there's no separator).
 * Anything that already contains a tag is left alone: it's either already a
 * list, or a coach's own typed note, which this has no business rewriting.
 */
function migrateTeachingCuesToBullets(saved) {
  // Gated by a revision, not just re-run every load: a row's Teaching Cues
  // with no tag at all (a single unformatted line — valid HTML as-is,
  // produced by the rich text editor itself) looks identical to the old
  // plain-text seed this is meant to catch. Re-running this unconditionally
  // re-escaped that already-correct HTML's own "&amp;" into "&amp;amp;"
  // every single load, which is exactly what let typing a plain "&" into
  // Teaching Cues show up on screen as a literal "&amp;" (see
  // migrateFixDoubleEscapedEntities below, which repairs data this already
  // corrupted before this gate existed).
  if (saved.teachingCuesBulletRevision === TEACHING_CUES_BULLET_REVISION) return saved;
  if (!Array.isArray(saved.practices)) return { ...saved, teachingCuesBulletRevision: TEACHING_CUES_BULLET_REVISION };
  const practices = saved.practices.map((p) => {
    if (!Array.isArray(p.rows) || p.rows.length === 0) return p;
    const rows = p.rows.map((r) => {
      const tc = r.teachingCues;
      if (!tc || typeof tc !== "string" || /<[a-z][\s\S]*>/i.test(tc)) return r;
      const parts = tc.split("|").map((s) => s.trim()).filter(Boolean);
      if (parts.length === 0) return r;
      return { ...r, teachingCues: cuesToHtml(parts.map((text) => ({ text }))) };
    });
    return rows === p.rows ? p : { ...p, rows };
  });
  return { ...saved, practices, teachingCuesBulletRevision: TEACHING_CUES_BULLET_REVISION };
}

/** Undoes exactly one layer of HTML-entity over-escaping (e.g. "&amp;amp;"
 * back to "&amp;", which a browser then renders as a plain "&") — the
 * corruption migrateTeachingCuesToBullets caused every load before it was
 * revision-gated above. Repairs both a row's Teaching Cues (HTML) and a
 * Playbook item's own cue text (plain text that can pick up the same
 * residue via stripHtml when a corrupted row got auto-added to the
 * Playbook). One-time and gated, since a coach could legitimately want to
 * display a literal "&amp;" as text going forward and this must never
 * touch that. */
function migrateFixDoubleEscapedEntities(saved) {
  if (saved.doubleEscapeFixRevision === DOUBLE_ESCAPE_FIX_REVISION) return saved;
  // Teaching Cues is HTML, where "&amp;" is the normal, correct way to
  // represent a literal "&" — only collapse a nested double-escape
  // ("&amp;amp;" etc), never a lone, already-correct "&amp;".
  const unwrapHtml = (s) => {
    let prev = s;
    for (let i = 0; i < 5; i++) {
      const next = prev.replace(/&amp;(nbsp;|amp;|lt;|gt;|quot;|#39;)/g, "&$1");
      if (next === prev) break;
      prev = next;
    }
    return prev;
  };
  // A Playbook item's cue text is plain text, never HTML — any entity
  // sequence in it at all is leftover residue from stripHtml only partly
  // unwinding an over-escaped source, so decode every one it finds.
  const decodePlainText = (s) => {
    let prev = s;
    for (let i = 0; i < 5; i++) {
      const next = prev.replace(/&nbsp;|&amp;|&lt;|&gt;|&quot;|&#39;/g, (m) => ENTITIES[m] || m);
      if (next === prev) break;
      prev = next;
    }
    return prev;
  };
  const practices = Array.isArray(saved.practices)
    ? saved.practices.map((p) => {
        if (!Array.isArray(p.rows) || p.rows.length === 0) return p;
        const rows = p.rows.map((r) => {
          if (!r.teachingCues || typeof r.teachingCues !== "string") return r;
          const fixed = unwrapHtml(r.teachingCues);
          return fixed === r.teachingCues ? r : { ...r, teachingCues: fixed };
        });
        return rows === p.rows ? p : { ...p, rows };
      })
    : saved.practices;
  const syllabus = Array.isArray(saved.syllabus)
    ? saved.syllabus.map((i) => {
        if (!Array.isArray(i.cues) || i.cues.length === 0) return i;
        const cues = i.cues.map((c) => {
          // A cue whose text already has a rich-text tag (bold/italic/list/…)
          // is real HTML — its own entities are correctly escaped content,
          // not residue, and must be left alone.
          if (!c.text || typeof c.text !== "string" || isHtml(c.text)) return c;
          const fixed = decodePlainText(c.text);
          return fixed === c.text ? c : { ...c, text: fixed };
        });
        return cues === i.cues ? i : { ...i, cues };
      })
    : saved.syllabus;
  return { ...saved, practices, syllabus, doubleEscapeFixRevision: DOUBLE_ESCAPE_FIX_REVISION };
}

/** Converts each practice row's old single `outcome` string into an `outcomes` array, so a row can carry more than one status (e.g. "Done" + "Review"). */
function migrateRowOutcomes(saved) {
  if (!Array.isArray(saved.practices)) return saved;
  let changed = false;
  const practices = saved.practices.map((p) => {
    if (!Array.isArray(p.rows) || p.rows.length === 0) return p;
    const rows = p.rows.map((r) => {
      if (Array.isArray(r.outcomes)) return r;
      changed = true;
      const { outcome, ...rest } = r;
      return { ...rest, outcomes: outcome ? [outcome] : [] };
    });
    return rows === p.rows ? p : { ...p, rows };
  });
  if (!changed) return saved;
  return { ...saved, practices };
}

/** One-time default for how Playbook Positions are ordered: Neutral, Top,
 * Bottom, Live Wrestling, Games, then Uncategorized, with anything else
 * falling in after (alphabetically). Also clears any custom Situation
 * order so Situations always sort alphabetically. Gated by a revision so a
 * coach's own drag-reorder on the Organize Categories page afterward is
 * never clobbered on a later load. */
function migratePositionOrder(saved) {
  if (saved.positionOrderRevision === POSITION_ORDER_REVISION) return saved;
  return {
    ...saved,
    categoryOrder: { ...(saved.categoryOrder || {}), POSITION: DEFAULT_POSITION_ORDER, SITUATION: [] },
    positionOrderRevision: POSITION_ORDER_REVISION,
  };
}

/** Drops cues left blank by editing one down to nothing and saving (fixed at the source, but strips any that already exist). */
function migrateEmptyCues(saved) {
  if (!saved.syllabus || !saved.syllabus.some((i) => (i.cues || []).some((c) => !c.text || !c.text.trim()))) return saved;
  return {
    ...saved,
    syllabus: saved.syllabus.map((i) => ({ ...i, cues: i.cues.filter((c) => c.text && c.text.trim()) })),
  };
}

function migrateNumbering(saved) {
  if (saved.numberingRevision === NUMBERING_REVISION) return saved;
  return {
    ...saved,
    practices: renumberPractices(saved.practices || []),
    numberingRevision: NUMBERING_REVISION,
  };
}

/** Renames the "Warm-Up" Position/Situation label to "Warm Up / Indy
 * Drills" wherever it's already in use. Deliberately its own narrow pass,
 * not a SYLLABUS_REVISION bump — that reconciliation rebuilds every seed
 * item matched by name from the current seed, which would also blow away
 * any custom edits a coach made to some other item's cues/why/errors just
 * because its name still matches a seed name. This only ever touches the
 * one string. */
function migrateWarmUpLabel(saved) {
  const OLD = "Warm-Up";
  const NEW = "Warm Up / Indy Drills";
  const rename = (v) => (v === OLD ? NEW : v);
  const order = saved.categoryOrder || {};
  const needsSyllabus = (saved.syllabus || []).some((i) => i.position === OLD || i.situation === OLD);
  const needsOrder = (order.POSITION || []).includes(OLD) || (order.SITUATION || []).includes(OLD);
  if (!needsSyllabus && !needsOrder) return saved;
  return {
    ...saved,
    syllabus: needsSyllabus
      ? saved.syllabus.map((i) => (i.position === OLD || i.situation === OLD ? { ...i, position: rename(i.position), situation: rename(i.situation) } : i))
      : saved.syllabus,
    categoryOrder: needsOrder
      ? { ...order, POSITION: (order.POSITION || []).map(rename), SITUATION: (order.SITUATION || []).map(rename) }
      : order,
  };
}

function migrateSyllabus(saved) {
  if (saved.syllabusRevision === SYLLABUS_REVISION) return saved;

  const byName = new Map();
  for (const item of saved.syllabus || []) {
    if (!byName.has(item.name)) byName.set(item.name, item);
  }

  const used = new Set();
  const rebuilt = seedState().syllabus.map((fresh) => {
    const prior = byName.get(fresh.name);
    if (prior && !used.has(prior.id)) {
      used.add(prior.id);
      return { ...fresh, id: prior.id };
    }
    return fresh;
  });

  const referenced = new Set();
  for (const p of saved.practices || []) {
    for (const r of p.rows || []) if (r.itemId) referenced.add(r.itemId);
  }
  const retired = (saved.syllabus || [])
    .filter((i) => !used.has(i.id) && referenced.has(i.id))
    .map((i, n) => ({ ...i, retired: true, order: rebuilt.length + n }));

  return { ...saved, syllabus: [...rebuilt, ...retired], syllabusRevision: SYLLABUS_REVISION };
}

function seedState() {
  let historyOrder = 0;
  const history = [];
  for (const category of HISTORY_CATEGORIES) {
    for (const [weight, name, years] of HISTORY_SEED[category]) {
      history.push({ id: uid(), category, weight, name, years, order: historyOrder++ });
    }
  }
  return {
    program: {
      name: "My Wrestling Program",
      slug: "default",
      fontFamily: THEME_DEFAULTS.fontFamily,
      textColor: THEME_DEFAULTS.textColor,
      backgroundColor: THEME_DEFAULTS.backgroundColor,
      accentColor: THEME_DEFAULTS.accentColor,
      logoDataUrl: null,
    },
    syllabus: SYLLABUS_SEED.map((entry, i) => {
      const [position, situation, name, cues, o] = entry;
      const opts = o || {};
      return {
        id: uid(),
        situation: situation || null,
        position,
        structure: opts.s || null,
        name,
        order: i,
        why: opts.why || null,
        commonErrors: opts.err || null,
        cues: (cues || []).map((text, j) => ({ id: uid(), order: j, text })),
      };
    }),
    teams: [{ id: uid(), name: "Varsity", order: 0, color: TEAM_COLORS[0], weightClassSetId: null }],
    practices: [],
    wrestlers: [],
    competitions: [],
    teamEvents: [],
    weighInSheets: [],
    weightClassSets: [],
    history,
    categoryOrder: { POSITION: DEFAULT_POSITION_ORDER, SITUATION: [], STRUCTURE: [] },
    links: [],
    documents: [],
    syllabusRevision: SYLLABUS_REVISION,
    numberingRevision: NUMBERING_REVISION,
    positionOrderRevision: POSITION_ORDER_REVISION,
    teachingCuesBulletRevision: TEACHING_CUES_BULLET_REVISION,
    doubleEscapeFixRevision: DOUBLE_ESCAPE_FIX_REVISION,
  };
}

const AppCtx = React.createContext(null);
const useApp = () => React.useContext(AppCtx);

function runMigrations(saved) {
  return migrateFixDoubleEscapedEntities(migratePositionOrder(migrateRowOutcomes(migrateTeachingCuesToBullets(migrateSequentialPracticeNumbers(migrateDocuments(migrateTeamEvents(
    migrateCompetitionWeighIns(
    migrateWeighInSheetWeightClasses(
      migrateTournamentResults(
        migrateCompetitionDuals(
          migrateEmptyCues(
            migrateLinks(
              migrateWrestlerWeight(
                migrateWeightClassSets(
                  migrateWarmUpLabel(
                    migrateWrestlerDetails(migrateTeamColors(migrateRosterTeams(migrateNumbering(migrateTeams(migrateSyllabus(saved))))))
                  )
                )
              )
            )
          )
        )
      )
    )
  ))))))));
}

const APP_STATE_TABLE = "app_state";
const APP_STATE_ROW_ID = "singleton";
const DOCUMENTS_BUCKET = "documents";

/**
 * Two persistence backends behind one interface. Without Supabase configured
 * (no VITE_SUPABASE_* at build time) this is exactly the original
 * localStorage-only behavior. With it configured, state lives in one shared
 * Postgres row (`app_state`), synced across signed-in coaches over Realtime —
 * every other function in this file (makeApi, all the components) is
 * unchanged, since both backends hand back the same `{ state, update, loaded }`
 * shape and the same in-memory state tree.
 */
function usePersistentState() {
  const [state, setStateRaw] = useState(null);
  const [loaded, setLoaded] = useState(false);
  // stateRef always holds the newest state synchronously, so the save loop
  // and the edit queue below never disagree about what's been applied.
  const stateRef = useRef(null);
  const setState = (next) => { stateRef.current = next; setStateRaw(next); };
  const dirty = useRef(false); // localStorage mode only
  // Every state carries a monotonic `_rev`. lastRev is the highest one seen
  // anywhere (used to mint new ones); baseRev is the rev of the newest
  // *server-confirmed* state our local copy is built on.
  const lastRev = useRef(0);
  const baseRev = useRef(0);
  // Local edits (the update() functions themselves) not yet confirmed saved.
  // The whole app state is saved as one row, so a copy that fell behind —
  // another tab, a phone, a laptop that slept and missed Realtime pushes —
  // used to upsert its stale snapshot and silently undo everyone else's
  // newer changes (e.g. Playbook items re-filed out of "Uncategorized"
  // snapping back). Instead, whenever the server turns out to be newer
  // than our base, we take the server's state and replay just our own
  // pending edits on top of it.
  const pending = useRef([]);
  // Revs of saves this client sent, so their Realtime echoes aren't
  // mistaken for someone else's edit (and replayed onto twice).
  const ownRevs = useRef(new Set());
  const saving = useRef(false);
  const { user } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;
  const nextRev = () => {
    const rev = Math.max(Date.now(), lastRev.current + 1);
    lastRev.current = rev;
    return rev;
  };
  const seeRev = (rev) => { if (rev > lastRev.current) lastRev.current = rev; };

  const replay = (base, fns) => {
    let s = base;
    for (const fn of fns) {
      try { s = fn(s); } catch (err) { console.error("Skipped an edit that no longer applies:", err); }
    }
    return s;
  };

  /** Adopts a server state newer than our base, keeping our unsaved edits. */
  const adoptServer = (incoming) => {
    const incomingRev = (incoming && incoming._rev) || 0;
    seeRev(incomingRev);
    if (ownRevs.current.has(incomingRev)) {
      if (incomingRev > baseRev.current) baseRev.current = incomingRev;
      return;
    }
    if (incomingRev <= baseRev.current) return; // old, duplicate, or out of order
    baseRev.current = incomingRev;
    if (pending.current.length === 0) setState(incoming);
    else setState({ ...replay(incoming, pending.current), _rev: nextRev() });
  };

  const fetchServer = async () => {
    const { data, error } = await supabase.from(APP_STATE_TABLE).select("data").eq("id", APP_STATE_ROW_ID).maybeSingle();
    if (error) throw error;
    return data ? data.data : null;
  };

  useEffect(() => {
    let cancelled = false;

    if (!supabaseEnabled) {
      (async () => {
        let next = null;
        try {
          const res = await window.storage.get(STORAGE_KEY);
          if (res && res.value) next = JSON.parse(res.value);
        } catch (err) {
          next = null; // no saved state yet, or storage unavailable
        }
        if (cancelled) return;
        let migrated = next && next.syllabus ? runMigrations(next) : seedState();
        // A migration that only backfills a derived field is safe to leave
        // unsaved until the next real edit — it re-derives the same way
        // next load. One that invents new persistent records (ids and all,
        // like migrateCompetitionWeighIns) is not: replaying it on every
        // load before anything else saves would silently swap in a fresh
        // sheet each time, discarding whatever got typed into the last
        // one. Saving right away, once, makes it permanent instead.
        if (migrated !== next) {
          dirty.current = true;
          migrated = { ...migrated, _rev: nextRev() };
        }
        setState(migrated);
        setLoaded(true);
      })();
      return () => { cancelled = true; };
    }

    (async () => {
      let next;
      try {
        next = await fetchServer();
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load shared state:", error);
        setState(seedState());
        setLoaded(true);
        return;
      }
      if (cancelled) return;
      if (!next || !next.syllabus) {
        next = { ...seedState(), _rev: nextRev() };
        ownRevs.current.add(next._rev);
        baseRev.current = next._rev;
        await supabase
          .from(APP_STATE_TABLE)
          .upsert({ id: APP_STATE_ROW_ID, data: next, updated_by: user?.email || null });
      } else {
        baseRev.current = next._rev || 0;
        seeRev(baseRev.current);
        const before = next;
        next = runMigrations(next);
        // A migration that creates new persistent records (ids and all)
        // must be saved right away, not left for the next real edit.
        if (next !== before) {
          pending.current.push(runMigrations);
          next = { ...next, _rev: nextRev() };
        }
      }
      if (cancelled) return;
      setState(next);
      setLoaded(true);
    })();

    // Catch up whenever this copy might have missed Realtime pushes: on
    // (re)subscribing after a dropped connection, and when the tab or app
    // comes back to the foreground after sleeping.
    const catchUp = async () => {
      if (cancelled || !stateRef.current) return;
      try {
        const server = await fetchServer();
        if (!cancelled && server) adoptServer(server);
      } catch (err) { /* offline — the next save re-checks */ }
    };
    const onVisible = () => { if (document.visibilityState === "visible") catchUp(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", catchUp);
    window.addEventListener("online", catchUp);

    const channel = supabase
      .channel("app_state_changes")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: APP_STATE_TABLE, filter: `id=eq.${APP_STATE_ROW_ID}` },
        (payload) => {
          const incoming = payload.new && payload.new.data;
          if (incoming) adoptServer(incoming);
        }
      )
      .subscribe((status) => { if (status === "SUBSCRIBED") catchUp(); });

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", catchUp);
      window.removeEventListener("online", catchUp);
      supabase.removeChannel(channel);
    };
  }, []);

  /** Saves pending edits, first rebasing them onto the server if it moved on. */
  const flush = React.useCallback(async () => {
    if (saving.current || pending.current.length === 0) return;
    saving.current = true;
    try {
      let server = null;
      try { server = await fetchServer(); } catch (err) { /* fall through and try the save anyway */ }
      if (server) {
        const serverRev = server._rev || 0;
        seeRev(serverRev);
        if (serverRev > baseRev.current && !ownRevs.current.has(serverRev)) {
          baseRev.current = serverRev;
          setState({ ...replay(server, pending.current), _rev: nextRev() });
        }
      }
      const n = pending.current.length;
      const toSave = stateRef.current;
      ownRevs.current.add(toSave._rev);
      const { error } = await supabase
        .from(APP_STATE_TABLE)
        .upsert({ id: APP_STATE_ROW_ID, data: toSave, updated_at: new Date().toISOString(), updated_by: userRef.current?.email || null });
      if (error) {
        console.error("Failed to save shared state:", error);
      } else {
        if (toSave._rev > baseRev.current) baseRev.current = toSave._rev;
        pending.current.splice(0, n);
      }
    } finally {
      saving.current = false;
    }
    // Edits made while that save was in flight go out next.
    if (pending.current.length) setTimeout(() => flush(), 350);
  }, []);

  useEffect(() => {
    if (!loaded || !state) return;
    if (!supabaseEnabled) {
      if (!dirty.current) return;
      const t = setTimeout(() => {
        try {
          const p = window.storage.set(STORAGE_KEY, JSON.stringify(state));
          if (p && p.catch) p.catch(() => {});
        } catch (err) { /* storage unavailable — session-only */ }
      }, 350);
      return () => clearTimeout(t);
    }
    if (pending.current.length === 0) return;
    const t = setTimeout(() => flush(), 350);
    return () => clearTimeout(t);
  }, [state, loaded, flush]);

  const update = React.useCallback((fn) => {
    dirty.current = true;
    if (supabaseEnabled) pending.current.push(fn);
    const cur = stateRef.current;
    setState({ ...fn(cur), _rev: nextRev() });
  }, []);

  return { state, update, loaded };
}

/* ============================== ACTIONS (formerly server actions) ============================== */

/** Rebuilds a dual's bout list to match its weight-class list, one row per
 * class in order — keeping any existing bout for a class that's still in
 * the list (matched by weight class), dropping one for a class that got
 * removed, and adding a blank one for a class that's new. Shared by
 * addDual (building the list fresh) and updateDualWeightClasses
 * (reconciling it after the coach edits the list). */
function reconcileBouts(bouts, weightClasses) {
  const byClass = new Map(bouts.map((b) => [b.weightClass, b]));
  return weightClasses.map(
    (wc) => byClass.get(wc) || { id: uid(), weightClass: wc, homeWrestler: "", oppWrestler: "", result: null, winType: null }
  );
}

/** Shared by createWeighInSheet, createCompetition (which drafts one
 * automatically), and migrateCompetitionWeighIns (which backfills one for
 * any competition saved before that auto-draft existed) — top-level, not
 * inside makeApi, since the migration runs before an api/update exists. */
function buildWeighInSheet(s, input, id) {
  const clean = (v) => (v && String(v).trim() ? String(v).trim() : null);
  // No team(s) specified means "every team" (see onRosterOfAny) rather
  // than silently guessing the first team in the list — a sheet made
  // from a Practice/Competition still passes its own single teamId.
  const teamIds = Array.isArray(input.teamIds) ? input.teamIds : input.teamId ? [input.teamId] : [];
  return {
    id: id || uid(), date: input.date,
    event: clean(input.event),
    homeTeam: clean(input.homeTeam),
    visitorTeam: clean(input.visitorTeam),
    teamIds,
    // Snapshotted once here, from the team(s)' default set, rather than
    // derived live from the team every render — so swapping a sheet to a
    // different league's set, or hand-editing it into a one-off list,
    // only ever affects this one sheet, and a team's default changing
    // later never reshuffles a sheet that already exists.
    weightClasses: Array.isArray(input.weightClasses) ? input.weightClasses : weightClassesForTeams(s, teamIds),
    competitionId: input.competitionId || null,
    practiceId: input.practiceId || null,
    archivedAt: null, createdAt: new Date().toISOString(),
    // Seeded from the selected team(s)' active roster so a sheet opens
    // ready to weigh instead of empty. Anyone out for this event is
    // scratched on the sheet, which never touches the roster itself.
    entries: input.populate === false ? [] : s.wrestlers
      .filter((w) => w.active && onRosterOfAny(w, teamIds))
      .sort((a, b) => a.order - b.order)
      .map((w, i) => ({
        id: uid(), weightClass: w.weightClass ?? null, wrestlerId: w.id,
        name: w.name, weight: null, level: null, available: true, order: i,
      })),
  };
}

function makeApi(update) {
  const patchIn = (key, id, patch) =>
    update((s) => ({ ...s, [key]: s[key].map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const removeFrom = (key, id) => update((s) => ({ ...s, [key]: s[key].filter((x) => x.id !== id) }));
  const nextOrder = (list) => (list.length ? Math.max(...list.map((x) => x.order || 0)) + 1 : 0);
  const patchPractice = (pid, fn) =>
    update((s) => ({ ...s, practices: s.practices.map((p) => (p.id === pid ? fn(p) : p)) }));
  const patchSheet = (sid, fn) =>
    update((s) => ({ ...s, weighInSheets: s.weighInSheets.map((x) => (x.id === sid ? fn(x) : x)) }));
  const patchDual = (competitionId, dualId, fn) =>
    update((s) => ({
      ...s,
      competitions: s.competitions.map((c) =>
        c.id !== competitionId ? c : { ...c, duals: (c.duals || []).map((d) => (d.id === dualId ? fn(d) : d)) }
      ),
    }));

  return {
    /* ---- syllabus ---- */
    createItem(input) {
      const id = uid();
      update((s) => ({
        ...s,
        syllabus: [
          ...s.syllabus,
          {
            id,
            situation: input.situation.trim() || null,
            position: input.position.trim(),
            structure: input.structure || null,
            name: input.name.trim(),
            order: nextOrder(s.syllabus),
            why: richOrNull(input.why),
            commonErrors: richOrNull(input.commonErrors),
            cues: input.cues
              .map((c) => (isHtml(c) ? c : c.trim()))
              .filter((c) => !isBlankRich(c))
              .map((text, i) => ({ id: uid(), order: i, text })),
          },
        ],
      }));
      return id;
    },
    updateItem(input) {
      patchIn("syllabus", input.id, {
        situation: input.situation.trim() || null,
        position: input.position.trim(),
        structure: input.structure || null,
        name: input.name.trim(),
        why: richOrNull(input.why),
        commonErrors: richOrNull(input.commonErrors),
      });
    },
    deleteItem(id) {
      update((s) => ({
        ...s,
        syllabus: s.syllabus.filter((x) => x.id !== id),
        practices: s.practices.map((p) => ({
          ...p,
          // Keep the deleted item's name on the row as an ad-hoc label —
          // linking clears adHocLabel, so without this the row would go
          // "(untitled)" and silently drop out of the Skills Tracker.
          rows: p.rows.map((r) => {
            if (r.syllabusItemId !== id) return r;
            const gone = s.syllabus.find((x) => x.id === id);
            return { ...r, syllabusItemId: null, adHocLabel: r.adHocLabel || (gone ? gone.name : "") };
          }),
        })),
      }));
    },
    addCue(itemId, text) {
      if (!text.trim()) return;
      update((s) => ({
        ...s,
        syllabus: s.syllabus.map((i) =>
          i.id === itemId ? { ...i, cues: [...i.cues, { id: uid(), order: nextOrder(i.cues), text }] } : i
        ),
      }));
    },
    updateCue(itemId, cueId, text) {
      if (!text.trim()) return;
      update((s) => ({
        ...s,
        syllabus: s.syllabus.map((i) =>
          i.id === itemId ? { ...i, cues: i.cues.map((c) => (c.id === cueId ? { ...c, text } : c)) } : i
        ),
      }));
    },
    deleteCue(itemId, cueId) {
      update((s) => ({
        ...s,
        syllabus: s.syllabus.map((i) => (i.id === itemId ? { ...i, cues: i.cues.filter((c) => c.id !== cueId) } : i)),
      }));
    },
    reorderCategory(field, orderedValues) {
      update((s) => ({ ...s, categoryOrder: { ...s.categoryOrder, [field]: orderedValues } }));
    },
    importSyllabus(rows) {
      let created = 0;
      let updated = 0;
      update((s) => {
        const items = [...s.syllabus];
        for (const r of rows) {
          const position = (r[1] || "").trim();
          const name = (r[3] || "").trim();
          if (!position || !name) continue;
          const situation = (r[2] || "").trim() || null;
          const structureRaw = (r[0] || "").trim().toUpperCase();
          const data = {
            why: (r[5] || "").trim() || null,
            commonErrors: (r[6] || "").trim() || null,
            structure: CATEGORIES.includes(structureRaw) ? structureRaw : null,
          };
          const cues = (r[4] || "")
            .split("|")
            .map((c) => c.trim())
            .filter(Boolean)
            .map((text, i) => ({ id: uid(), order: i, text }));
          const idx = items.findIndex((i) => i.situation === situation && i.position === position && i.name === name);
          if (idx >= 0) {
            items[idx] = { ...items[idx], ...data, cues: cues.length ? cues : items[idx].cues };
            updated++;
          } else {
            items.push({
              id: uid(), situation, position, name, order: nextOrder(items), cues, ...data,
            });
            created++;
          }
        }
        return { ...s, syllabus: items };
      });
      return { created, updated };
    },

    /* ---- practices ---- */
    createTeam(name) {
      const id = uid();
      update((s) => ({
        ...s,
        teams: [
          ...s.teams,
          {
            id, name: name.trim() || "New Team", order: s.teams.length,
            color: TEAM_COLORS[s.teams.length % TEAM_COLORS.length], weightClassSetId: null,
          },
        ],
      }));
      return id;
    },
    updateTeam: (id, data) => patchIn("teams", id, data),

    /* ---- weight class sets ---- */
    createWeightClassSet(name, classes) {
      const id = uid();
      update((s) => ({
        ...s,
        weightClassSets: [...(s.weightClassSets || []), { id, name: name.trim() || "New Set", classes }],
      }));
      return id;
    },
    updateWeightClassSet: (id, data) => patchIn("weightClassSets", id, data),
    deleteWeightClassSet(id) {
      // Nothing points at a set by anything but its id — a team or sheet
      // left referencing a deleted one just falls back to
      // DEFAULT_WEIGHT_CLASSES (see teamWeightClasses/findWeightClassSet),
      // same as an unset one, rather than needing a reassignment step here.
      removeFrom("weightClassSets", id);
    },

    /* ---- quick links ---- */
    createLink(input) {
      const id = uid();
      update((s) => ({
        ...s,
        links: [...s.links, { id, label: input.label.trim() || "Link", url: input.url.trim() }],
      }));
      return id;
    },
    updateLink: (id, data) => patchIn("links", id, data),
    removeLink: (id) => removeFrom("links", id),
    moveLink(id, direction) {
      update((s) => {
        const links = [...s.links];
        const i = links.findIndex((l) => l.id === id);
        const j = direction === "up" ? i - 1 : i + 1;
        if (i === -1 || j < 0 || j >= links.length) return s;
        [links[i], links[j]] = [links[j], links[i]];
        return { ...s, links };
      });
    },

    /**
     * Reassigning a practice's team also pulls it into that team's number
     * sequence — otherwise it would carry its old team's number across and
     * collide with an existing practice.
     */
    movePracticeToTeam(practiceId, teamId) {
      update((s) => ({
        ...s,
        practices: renumberPractices(
          s.practices.map((p) => (p.id === practiceId ? { ...p, teamId } : p))
        ),
      }));
    },
    /**
     * Pushes a team's baseline onto its existing practices. Only fields the
     * baseline actually sets are written, and reconciled practices are skipped
     * — their times and room are the record of what actually ran.
     *
     * `onlyBlank` fills gaps without disturbing practices that were moved.
     */
    applyTeamBaseline(teamId, onlyBlank) {
      update((s) => {
        const team = s.teams.find((t) => t.id === teamId);
        if (!team) return s;
        return {
          ...s,
          practices: s.practices.map((p) => {
            if (p.teamId !== teamId || p.reconciledAt) return p;
            const next = { ...p };
            for (const key of BASELINE_FIELDS) {
              const base = team[`default${key[0].toUpperCase()}${key.slice(1)}`];
              if (!base || !String(base).trim()) continue;
              if (onlyBlank && p[key]) continue;
              next[key] = String(base).trim();
            }
            return next;
          }),
        };
      });
    },
    /**
     * Fills a date range with practices on the given weekdays (0 = Sunday).
     * Dates that already have a practice for this team are skipped, so it can
     * be re-run to extend a season without doubling anything up.
     */
    generatePractices(teamId, startDate, endDate, weekdays) {
      let created = 0;
      update((s) => {
        const taken = new Set(s.practices.filter((p) => p.teamId === teamId).map((p) => p.date));
        const base = practiceDefaults(s, teamId, startDate);
        const added = [];
        const end = parseDateOnly(endDate);
        for (let d = parseDateOnly(startDate); d <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
          if (!weekdays.includes(d.getDay())) continue;
          const key = dateKey(d);
          if (taken.has(key)) continue;
          taken.add(key);
          added.push({
            id: uid(), date: key, teamId,
            startTime: base.startTime, endTime: base.endTime,
            location: base.location || null, address: base.address || null,
            practiceNumber: null, dayNotes: "", reconciledAt: null, rows: [],
          });
        }
        created = added.length;
        if (!created) return s;
        return { ...s, practices: renumberPractices([...s.practices, ...added]) };
      });
      return created;
    },
    renumberAllPractices() {
      update((s) => ({ ...s, practices: renumberPractices(s.practices) }));
    },
    /**
     * Deleting a team reassigns its practices, competitions, wrestlers, and
     * sheets to the fallback team rather than deleting them — a season's
     * records shouldn't vanish because a level got renamed or folded.
     */
    deleteTeam(id, fallbackId) {
      update((s) => {
        if (s.teams.length <= 1) return s;
        const target = fallbackId || s.teams.find((t) => t.id !== id).id;
        const move = (list) => list.map((r) => (r.teamId === id ? { ...r, teamId: target } : r));
        // A weigh-in sheet holds a *list* of teams (sheetTeamIds), not the
        // single teamId a practice/competition has, so it needs the deleted
        // id swapped inside that array rather than a plain field replace —
        // deduped in case the fallback team is already on the same sheet.
        const moveSheetTeams = (list) => list.map((r) => {
          if (Array.isArray(r.teamIds)) {
            if (!r.teamIds.includes(id)) return r;
            return { ...r, teamIds: Array.from(new Set(r.teamIds.map((t) => (t === id ? target : t)))) };
          }
          return r.teamId === id ? { ...r, teamId: target } : r;
        });
        // A wrestler on several teams just loses this one; a wrestler who was
        // only on it moves to the fallback so they stay on some roster.
        const wrestlers = s.wrestlers.map((w) => {
          const rest = teamsOf(w).filter((t) => t !== id);
          return { ...w, teamIds: rest.length ? rest : [target] };
        });
        return {
          ...s,
          teams: s.teams.filter((t) => t.id !== id).map((t, i) => ({ ...t, order: i })),
          practices: move(s.practices),
          competitions: move(s.competitions),
          wrestlers,
          weighInSheets: moveSheetTeams(s.weighInSheets),
        };
      });
    },
    /**
     * Accepts either a bare "YYYY-MM-DD" string or a full input object, so the
     * Practice Plans tab can still create a plan from a date alone while the
     * dashboard captures team, number, times, and location up front.
     *
     * Practice numbers run per team, per season: Elite can be on #48 while
     * Rookies is on #12, and both restart at #1 once a new season begins.
     */
    createPractice(input) {
      const o = typeof input === "string" ? { date: input } : input || {};
      const id = uid();
      const clean = (v) => (v && String(v).trim() ? String(v).trim() : "");
      update((s) => {
        const teamId = o.teamId || (s.teams[0] && s.teams[0].id) || null;
        const nums = s.practices
          .filter((p) => p.teamId === teamId && seasonKey(p.date) === seasonKey(o.date))
          .map((p) => p.practiceNumber || 0);
        const autoNumber = (nums.length ? Math.max(...nums) : 0) + 1;
        // Fill from the team's baseline (or its last practice) when the caller
        // left these out. An explicit "" still means blank.
        const base = practiceDefaults(s, teamId, o.date);
        const inherit = (key) => (o[key] === undefined ? base[key] : o[key]);
        const typed = o.practiceNumber != null && String(o.practiceNumber).trim() !== ""
          ? Number(o.practiceNumber)
          : autoNumber;
        return {
          ...s,
          practices: [
            ...s.practices,
            {
              id,
              date: o.date,
              teamId,
              startTime: clean(inherit("startTime")),
              endTime: clean(inherit("endTime")),
              location: clean(inherit("location")) || null,
              address: clean(inherit("address")) || null,
              practiceNumber: Number.isFinite(typed) ? typed : autoNumber,
              dayNotes: "",
              reconciledAt: null,
              rows: [],
            },
          ],
        };
      });
      return id;
    },
    /** Clones a practice's rows onto a new date — the same team's next
     *  number, a blank reconciled/notes state, but the drill structure
     *  already filled in instead of starting from an empty plan. */
    duplicatePractice(sourceId, dateStr) {
      const id = uid();
      update((s) => {
        const source = s.practices.find((p) => p.id === sourceId);
        if (!source) return s;
        const nums = s.practices
          .filter((p) => p.teamId === source.teamId && seasonKey(p.date) === seasonKey(dateStr))
          .map((p) => p.practiceNumber || 0);
        const autoNumber = (nums.length ? Math.max(...nums) : 0) + 1;
        return {
          ...s,
          practices: [
            ...s.practices,
            {
              id,
              date: dateStr,
              teamId: source.teamId,
              startTime: source.startTime,
              endTime: source.endTime,
              location: source.location,
              address: source.address,
              practiceNumber: autoNumber,
              dayNotes: "",
              reconciledAt: null,
              rows: source.rows.map((r) => ({ ...r, id: uid() })),
            },
          ],
        };
      });
      return id;
    },
    deletePractice(id) {
      update((s) => {
        const removed = s.practices.find((p) => p.id === id);
        const remaining = s.practices.filter((p) => p.id !== id);
        // Close the gap this delete would otherwise leave in that team's
        // numbering for the season (e.g. #1, #2, #4 after deleting #3) —
        // shift every later practice for the same team/season down by one.
        const season = removed ? seasonKey(removed.date) : null;
        const practices = removed && removed.practiceNumber != null
          ? remaining.map((p) =>
              p.teamId === removed.teamId && seasonKey(p.date) === season && p.practiceNumber > removed.practiceNumber
                ? { ...p, practiceNumber: p.practiceNumber - 1 }
                : p
            )
          : remaining;
        return {
          ...s,
          practices,
          weighInSheets: s.weighInSheets.map((w) => (w.practiceId === id ? { ...w, practiceId: null } : w)),
        };
      });
    },
    updatePracticeHeader: (id, data) => patchIn("practices", id, data),
    addRow(pid, category) {
      patchPractice(pid, (p) => ({
        ...p,
        rows: [
          ...p.rows,
          {
            id: uid(), order: nextOrder(p.rows), category, durationMin: 0,
            syllabusItemId: null, adHocLabel: "", teachingCues: "", outcomes: ["PLANNED"],
          },
        ],
      }));
    },
    // Links an existing row to a playbook item (picked from the inline
    // Skill/Concept search) rather than creating a new row. Pre-fills
    // Teaching Cues from the item's own cues as a starting point — but only
    // when the row's Teaching Cues is still blank, so relinking an already
    // hand-annotated row never clobbers a coach's own notes.
    setRowSyllabusItem(pid, rowId, syllabusItemId) {
      update((s) => {
        const item = s.syllabus.find((i) => i.id === syllabusItemId);
        const cueText = item ? cuesToHtml(item.cues) : "";
        return {
          ...s,
          practices: s.practices.map((p) =>
            p.id !== pid
              ? p
              : {
                  ...p,
                  rows: p.rows.map((r) =>
                    r.id === rowId
                      ? { ...r, syllabusItemId, adHocLabel: "", teachingCues: r.teachingCues || cueText }
                      : r
                  ),
                }
          ),
        };
      });
    },
    updateRow(pid, rowId, data) {
      patchPractice(pid, (p) => ({ ...p, rows: p.rows.map((r) => (r.id === rowId ? { ...r, ...data } : r)) }));
    },
    /**
     * Called when a coach blurs an ad-hoc Skill/Concept field (typed, not
     * picked from the dropdown) with a non-empty label — folds it into the
     * Playbook automatically instead of leaving it as a one-off label that
     * never shows up again. If an item with that exact name already exists
     * (typed by hand instead of picked), links to it rather than making a
     * duplicate. Otherwise creates a new item under a catch-all "Uncategorized"
     * position/structure=this row's category, seeded with this row's own
     * Teaching Cues as its first cue — ready to re-file into a real
     * Position/Situation from the Playbook later. Either way the row itself
     * ends up linked, same as if it had been picked from the dropdown.
     */
    resolveAdHocToPlaybook(pid, rowId, { category, durationMin, outcomes, label, teachingCues }) {
      update((s) => {
        const { syllabus, itemId, seededCue } = resolveOneAdHocItem(s.syllabus, category, label, teachingCues);
        return {
          ...s,
          syllabus,
          practices: s.practices.map((p) =>
            p.id !== pid
              ? p
              : {
                  ...p,
                  rows: p.rows.map((r) =>
                    r.id !== rowId
                      ? r
                      : {
                          ...r,
                          category,
                          durationMin,
                          outcomes,
                          syllabusItemId: itemId,
                          adHocLabel: "",
                          teachingCues: r.teachingCues || seededCue,
                        }
                  ),
                }
          ),
        };
      });
    },
    /**
     * Same as resolveAdHocToPlaybook, but for every ad-hoc row in a practice
     * at once — e.g. backfilling the Playbook from a practice that was
     * built (or even reconciled) before this existed, without having to
     * click into and back out of each row's Skill/Concept field by hand.
     * Processes rows in order through one running syllabus array, so two
     * rows with the same ad-hoc name in this same practice link to one
     * shared new item instead of creating a duplicate for each.
     */
    resolveAllAdHocToPlaybook(pid) {
      update((s) => {
        const practice = s.practices.find((p) => p.id === pid);
        if (!practice) return s;
        let syllabus = s.syllabus;
        const rowUpdates = new Map();
        for (const r of practice.rows) {
          if (r.syllabusItemId || !r.adHocLabel || !r.adHocLabel.trim()) continue;
          const result = resolveOneAdHocItem(syllabus, r.category, r.adHocLabel.trim(), r.teachingCues);
          syllabus = result.syllabus;
          rowUpdates.set(r.id, { itemId: result.itemId, seededCue: result.seededCue });
        }
        if (rowUpdates.size === 0) return s;
        return {
          ...s,
          syllabus,
          practices: s.practices.map((p) =>
            p.id !== pid
              ? p
              : {
                  ...p,
                  rows: p.rows.map((r) => {
                    const u = rowUpdates.get(r.id);
                    if (!u) return r;
                    return { ...r, syllabusItemId: u.itemId, adHocLabel: "", teachingCues: r.teachingCues || u.seededCue };
                  }),
                }
          ),
        };
      });
    },
    deleteRow(pid, rowId) {
      patchPractice(pid, (p) => ({ ...p, rows: p.rows.filter((r) => r.id !== rowId) }));
    },
    moveRow(pid, rowId, direction) {
      patchPractice(pid, (p) => {
        const rows = [...p.rows].sort((a, b) => a.order - b.order);
        const i = rows.findIndex((r) => r.id === rowId);
        const j = direction === "up" ? i - 1 : i + 1;
        if (i === -1 || j < 0 || j >= rows.length) return p;
        const a = rows[i];
        const b = rows[j];
        return { ...p, rows: p.rows.map((r) => (r.id === a.id ? { ...r, order: b.order } : r.id === b.id ? { ...r, order: a.order } : r)) };
      });
    },
    reconcilePractice: (id) => patchIn("practices", id, { reconciledAt: new Date().toISOString() }),
    reopenPractice: (id) => patchIn("practices", id, { reconciledAt: null }),

    /* ---- roster ---- */
    createWrestler(name, weight, teamIds, level, weightClass, grade) {
      update((s) => {
        const list = (teamIds || []).filter(Boolean);
        return {
          ...s,
          wrestlers: [
            ...s.wrestlers,
            {
              id: uid(), name, weight, weightClass: weightClass || null, active: true, level: level || null,
              teamIds: list.length ? list : [(s.teams[0] && s.teams[0].id)].filter(Boolean),
              order: nextOrder(s.wrestlers),
              ...emptyWrestlerDetails(),
              grade: grade || "",
              detailsAdded: true,
              weightMigrated: true,
            },
          ],
        };
      });
    },
    /**
     * Adds or removes one team from a wrestler. A wrestler is never left with
     * no team — removing their last one is a no-op, since an unassigned
     * wrestler would drop off every roster view at once.
     */
    toggleWrestlerTeam(wrestlerId, teamId) {
      update((s) => ({
        ...s,
        wrestlers: s.wrestlers.map((w) => {
          if (w.id !== wrestlerId) return w;
          const current = teamsOf(w);
          if (!current.includes(teamId)) return { ...w, teamIds: [...current, teamId] };
          if (current.length <= 1) return w;
          return { ...w, teamIds: current.filter((t) => t !== teamId) };
        }),
      }));
    },
    updateWrestler: (id, data) => patchIn("wrestlers", id, data),
    deleteWrestler: (id) => removeFrom("wrestlers", id),
    /**
     * Accepts two shapes. The simple round-trip export — Name, Teams, Weight
     * Class, Active — and a club's fuller registration/roster export (25
     * columns: Team, First, Last, DOB, Gender, Age, Grade, Weight, Parent,
     * Cell, Email, Emergency Contact, Cell, Net, Discount Amount, Discount
     * Name, Refunds, Allergies, List, Insurance, Policy #, Address, City,
     * Zip, State), told apart by column count. Either way, matching is by
     * full name; unknown team names are ignored rather than created.
     */
    importRoster(rows) {
      let created = 0;
      let updated = 0;
      update((s) => {
        const list = [...s.wrestlers];
        const teamIdsFor = (raw) =>
          (raw || "")
            .split(";")
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean)
            .map((t) => (s.teams.find((x) => x.name.toLowerCase() === t) || {}).id)
            .filter(Boolean);
        const toNum = (raw) => {
          const n = Number((raw || "").trim());
          return (raw || "").trim() && !Number.isNaN(n) ? n : null;
        };
        const toStr = (raw) => (raw || "").trim() || null;

        for (const r of rows) {
          const wide = r.length > 6;
          // weight and weightClass are only ever set by the format that
          // actually carries that column — the other stays untouched on an
          // existing wrestler, and null on a new one — since a club export's
          // "Weight" column is body weight, never a bracket.
          let name, teamIds, weight, weightClass, active, details;

          if (wide) {
            const [
              team, first, last, dob, gender, age, grade, wt, parent, cell, email,
              ecName, ecCell, net, discAmt, discName, refunds, allergies, list_, insurance,
              policy, address, city, zip, state,
            ] = r.map((c) => (c || "").trim());
            name = `${first} ${last}`.trim();
            teamIds = teamIdsFor(team);
            weight = toNum(wt);
            active = null; // the club sheet doesn't track this — leave existing wrestlers' flag alone
            details = {
              firstName: first, lastName: last, dob, gender, age, grade,
              parentName: parent, parentCell: cell, email,
              emergencyContactName: ecName, emergencyContactPhone: ecCell,
              allergies, insurance, policyNumber: policy,
              address, city, state, zip,
              discountName: discName, discountAmount: discAmt, refunds, net, list: list_,
            };
          } else {
            name = (r[0] || "").trim();
            teamIds = teamIdsFor(r[1]);
            weightClass = toStr(r[2]);
            const activeRaw = (r[3] || "").trim().toLowerCase();
            active = activeRaw ? activeRaw === "yes" || activeRaw === "true" : true;
            details = null;
          }
          if (!name) continue;

          const idx = list.findIndex((w) => w.name === name);
          const fallback = [(s.teams[0] || {}).id].filter(Boolean);
          if (idx >= 0) {
            list[idx] = {
              ...list[idx],
              weight: wide ? weight : list[idx].weight,
              weightClass: wide ? list[idx].weightClass : weightClass,
              active: active === null ? list[idx].active : active,
              teamIds: teamIds.length ? teamIds : teamsOf(list[idx]),
              ...(details || {}),
            };
            updated++;
          } else {
            list.push({
              id: uid(), name, weight: weight ?? null, weightClass: weightClass ?? null,
              active: active === null ? true : active,
              teamIds: teamIds.length ? teamIds : fallback,
              order: nextOrder(list),
              weightMigrated: true,
              ...emptyWrestlerDetails(),
              ...(details || {}),
              detailsAdded: true,
            });
            created++;
          }
        }
        return { ...s, wrestlers: list };
      });
      return { created, updated };
    },

    /* ---- competitions ---- */
    createCompetition(input) {
      const id = uid();
      update((s) => {
        const teamId = input.teamId || (s.teams[0] && s.teams[0].id) || null;
        const competition = {
          id,
          date: input.dateStr,
          teamId,
          team: (input.team || "").trim(),
          name: input.name,
          type: input.type,
          startTime: (input.startTime || "").trim(),
          location: (input.location || "").trim() || null,
          address: (input.address || "").trim() || null,
          notes: null,
          weighIns: [],
          // A Dual Meet holds one or more duals (a tri/quad meet is several
          // duals on one event) — a Tournament instead holds one team-wide
          // results table, so the two shapes diverge here.
          ...(input.type === "DUAL"
            ? { duals: [] }
            : {
                teamScore: null,
                teamPlacement: null,
                weightClasses: weightClassesForTeams(s, teamId ? [teamId] : []),
                results: [],
              }),
        };
        const teamLabel = (s.teams.find((t) => t.id === teamId) || {}).name || s.program.name;
        // Auto-drafted so a coach never has to remember a separate step —
        // it's the same sheet the "Open Weigh-In Sheet" button on the
        // competition page would otherwise create on first visit there.
        const sheet = buildWeighInSheet(s, {
          date: input.dateStr,
          event: input.name,
          homeTeam: teamLabel,
          visitorTeam: input.type === "DUAL" ? input.name : "",
          teamId,
          competitionId: id,
        });
        return { ...s, competitions: [...s.competitions, competition], weighInSheets: [...s.weighInSheets, sheet] };
      });
      return id;
    },
    updateCompetition: (id, data) => patchIn("competitions", id, data),

    /* ---- duals (Dual Meet results — a tri/quad meet is several of these
     * on one competition) ---- */
    addDual(competitionId) {
      update((s) => ({
        ...s,
        competitions: s.competitions.map((c) => {
          if (c.id !== competitionId) return c;
          const weightClasses = weightClassesForTeams(s, c.teamId ? [c.teamId] : []);
          const dual = {
            id: uid(), opponent: "", teamScore: null, oppScore: null, resultNote: null,
            weightClasses, bouts: reconcileBouts([], weightClasses), exhibitions: [],
          };
          return { ...c, duals: [...(c.duals || []), dual] };
        }),
      }));
    },
    updateDual: (competitionId, dualId, data) => patchDual(competitionId, dualId, (d) => ({ ...d, ...data })),
    deleteDual(competitionId, dualId) {
      update((s) => ({
        ...s,
        competitions: s.competitions.map((c) =>
          c.id !== competitionId ? c : { ...c, duals: c.duals.filter((d) => d.id !== dualId) }
        ),
      }));
    },
    /** Reconciles the bout list to the new class list — see reconcileBouts. */
    updateDualWeightClasses: (competitionId, dualId, weightClasses) =>
      patchDual(competitionId, dualId, (d) => ({ ...d, weightClasses, bouts: reconcileBouts(d.bouts, weightClasses) })),
    updateBout: (competitionId, dualId, boutId, data) =>
      patchDual(competitionId, dualId, (d) => ({ ...d, bouts: d.bouts.map((b) => (b.id === boutId ? { ...b, ...data } : b)) })),
    /** Exhibitions aren't tied to the fixed weight-class lineup — open-ended,
     * added and removed one at a time, and never count toward the score. */
    addExhibition: (competitionId, dualId) =>
      patchDual(competitionId, dualId, (d) => ({
        ...d,
        exhibitions: [...d.exhibitions, { id: uid(), weightClass: "", homeWrestler: "", oppWrestler: "", result: null, winType: null, notes: "" }],
      })),
    updateExhibition: (competitionId, dualId, exhibitionId, data) =>
      patchDual(competitionId, dualId, (d) => ({
        ...d,
        exhibitions: d.exhibitions.map((e) => (e.id === exhibitionId ? { ...e, ...data } : e)),
      })),
    deleteExhibition: (competitionId, dualId, exhibitionId) =>
      patchDual(competitionId, dualId, (d) => ({ ...d, exhibitions: d.exhibitions.filter((e) => e.id !== exhibitionId) })),

    /* ---- tournament results (one team-wide table, not per-dual) ---- */
    addTournamentResult(competitionId) {
      update((s) => ({
        ...s,
        competitions: s.competitions.map((c) =>
          c.id !== competitionId
            ? c
            : { ...c, results: [...(c.results || []), { id: uid(), weightClass: "", wrestler: "", placement: "", wins: null, losses: null }] }
        ),
      }));
    },
    updateTournamentResult(competitionId, resultId, data) {
      update((s) => ({
        ...s,
        competitions: s.competitions.map((c) =>
          c.id !== competitionId ? c : { ...c, results: c.results.map((r) => (r.id === resultId ? { ...r, ...data } : r)) }
        ),
      }));
    },
    deleteTournamentResult(competitionId, resultId) {
      update((s) => ({
        ...s,
        competitions: s.competitions.map((c) =>
          c.id !== competitionId ? c : { ...c, results: c.results.filter((r) => r.id !== resultId) }
        ),
      }));
    },

    /**
     * Removes a competition. Any weigh-in sheet nested under it is kept — the
     * sheet is the record of what wrestlers actually weighed, so it survives
     * on the Weigh-In tab with its event link cleared.
     */
    deleteCompetition(id) {
      update((s) => ({
        ...s,
        competitions: s.competitions.filter((c) => c.id !== id),
        weighInSheets: s.weighInSheets.map((w) => (w.competitionId === id ? { ...w, competitionId: null } : w)),
      }));
    },

    /* ---- team events (Parents Meetings, fundraisers, team gatherings —
     * anything on the calendar that's neither a practice nor a competition;
     * a null teamId means it applies to every team, same "no filter"
     * convention as onRosterOf) ---- */
    createTeamEvent(input) {
      const id = uid();
      update((s) => ({
        ...s,
        teamEvents: [...s.teamEvents, {
          id,
          date: input.dateStr,
          teamId: input.teamId || null,
          name: (input.name || "").trim(),
          startTime: (input.startTime || "").trim(),
          location: (input.location || "").trim() || null,
          address: (input.address || "").trim() || null,
          notes: null,
        }],
      }));
      return id;
    },
    updateTeamEvent: (id, data) => patchIn("teamEvents", id, data),
    deleteTeamEvent: (id) => removeFrom("teamEvents", id),

    setCompetitionWeighIn(compId, wrestlerId, data) {
      update((s) => ({
        ...s,
        competitions: s.competitions.map((c) => {
          if (c.id !== compId) return c;
          const exists = c.weighIns.some((w) => w.wrestlerId === wrestlerId);
          return {
            ...c,
            weighIns: exists
              ? c.weighIns.map((w) => (w.wrestlerId === wrestlerId ? { ...w, ...data } : w))
              : [...c.weighIns, { wrestlerId, weight: null, weightClass: null, notes: null, ...data }],
          };
        }),
      }));
    },

    /* ---- weigh-in sheets ---- */
    createWeighInSheet(input) {
      const id = uid();
      update((s) => {
        const sheet = buildWeighInSheet(s, input, id);
        return { ...s, weighInSheets: [...s.weighInSheets, sheet] };
      });
      return id;
    },
    updateWeighInHeader(sid, data) {
      patchIn("weighInSheets", sid, {
        date: data.date,
        event: data.event.trim() || null,
        homeTeam: data.homeTeam.trim() || null,
        visitorTeam: data.visitorTeam.trim() || null,
      });
    },
    updateWeighInTeams(sid, teamIds) {
      patchIn("weighInSheets", sid, { teamIds });
    },
    /** Swaps this one sheet to a different saved set or a hand-typed
     * one-off list — never touches the team's default or any other sheet. */
    updateWeighInWeightClasses(sid, classes) {
      patchIn("weighInSheets", sid, { weightClasses: classes });
    },
    populateFromRoster(sid) {
      update((s) => {
        const sheet = s.weighInSheets.find((x) => x.id === sid);
        if (!sheet) return s;
        const already = new Set(sheet.entries.map((e) => e.wrestlerId).filter(Boolean));
        const toAdd = s.wrestlers
          .filter((w) => w.active && !already.has(w.id) && onRosterOfAny(w, sheetTeamIds(sheet)))
          .sort((a, b) => a.order - b.order);
        if (!toAdd.length) return s;
        let order = nextOrder(sheet.entries);
        const entries = [
          ...sheet.entries,
          ...toAdd.map((w) => ({
            id: uid(), weightClass: w.weightClass ?? null, wrestlerId: w.id,
            name: w.name, weight: null, level: null, available: true, order: order++,
          })),
        ];
        return { ...s, weighInSheets: s.weighInSheets.map((x) => (x.id === sid ? { ...x, entries } : x)) };
      });
    },
    /** Scratch or restore a wrestler for this event only. */
    toggleEntryAvailable(sid, entryId) {
      patchSheet(sid, (sh) => ({
        ...sh,
        entries: sh.entries.map((e) => (e.id === entryId ? { ...e, available: e.available === false } : e)),
      }));
    },
    addEntry(sid, data) {
      patchSheet(sid, (sh) => ({
        ...sh,
        entries: [
          ...sh.entries,
          {
            id: uid(), weightClass: data.weightClass, wrestlerId: data.wrestlerId,
            name: data.name.trim(), weight: null, level: null, available: true, order: nextOrder(sh.entries),
          },
        ],
      }));
    },
    updateEntry(sid, entryId, data) {
      patchSheet(sid, (sh) => ({
        ...sh,
        entries: sh.entries.map((e) =>
          e.id === entryId
            ? { ...e, weightClass: data.weightClass, name: data.name.trim(), weight: data.weight, level: data.level.trim() || null }
            : e
        ),
      }));
    },
    deleteEntry(sid, entryId) {
      patchSheet(sid, (sh) => ({ ...sh, entries: sh.entries.filter((e) => e.id !== entryId) }));
    },
    archiveWeighInSheet: (sid) => patchIn("weighInSheets", sid, { archivedAt: new Date().toISOString() }),
    unarchiveWeighInSheet: (sid) => patchIn("weighInSheets", sid, { archivedAt: null }),
    deleteWeighInSheet: (sid) => removeFrom("weighInSheets", sid),

    /* ---- history ---- */
    createHistoryRecord(input) {
      update((s) => ({
        ...s,
        history: [
          ...s.history,
          {
            id: uid(), category: input.category, weight: input.weight.trim(),
            name: input.name.trim(), years: input.years.trim(), order: nextOrder(s.history),
          },
        ],
      }));
    },
    updateHistoryRecord(id, data) {
      patchIn("history", id, { weight: data.weight.trim(), name: data.name.trim(), years: data.years.trim() });
    },
    deleteHistoryRecord: (id) => removeFrom("history", id),

    /* ---- program / theme ---- */
    updateTheme(data) {
      update((s) => ({ ...s, program: { ...s.program, ...data } }));
    },
    updateLogo(logoDataUrl) {
      update((s) => ({ ...s, program: { ...s.program, logoDataUrl } }));
    },
    resetTheme() {
      update((s) => ({ ...s, program: { ...s.program, ...THEME_DEFAULTS, logoDataUrl: null } }));
    },
    /* ---- documents (a shared file library — the raw bytes live in a
       Supabase Storage bucket; this list is just their metadata, so it
       stays tiny no matter how many or how large the files are) ---- */
    async uploadDocument(file, uploadedBy) {
      if (!supabaseEnabled) throw new Error("Document storage requires Supabase to be configured for this workspace.");
      const path = `${uid()}-${file.name}`;
      const { error } = await supabase.storage.from(DOCUMENTS_BUCKET).upload(path, file, {
        contentType: file.type || undefined,
      });
      if (error) throw error;
      const doc = {
        id: uid(),
        name: file.name,
        storagePath: path,
        size: file.size,
        contentType: file.type || null,
        uploadedBy: uploadedBy || null,
        createdAt: new Date().toISOString(),
      };
      update((s) => ({ ...s, documents: [doc, ...s.documents] }));
    },
    async downloadDocument(doc) {
      if (!supabaseEnabled) throw new Error("Document storage requires Supabase to be configured for this workspace.");
      const { data, error } = await supabase.storage.from(DOCUMENTS_BUCKET).download(doc.storagePath);
      if (error) throw error;
      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    deleteDocument(id) {
      update((s) => {
        const doc = s.documents.find((d) => d.id === id);
        if (doc && supabaseEnabled) supabase.storage.from(DOCUMENTS_BUCKET).remove([doc.storagePath]);
        return { ...s, documents: s.documents.filter((d) => d.id !== id) };
      });
    },
    resetAllData() {
      update(() => seedState());
    },
  };
}

/* ============================== SHELL ============================== */

function AppHeader({ logoDataUrl }) {
  return (
    <div className="card mb5 no-print" style={{ padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, lineHeight: 1 }}>
          <span style={{ fontFamily: "var(--font-brand)", fontSize: 40, letterSpacing: ".03em" }}>
            <span style={{ color: "var(--text)" }}>MAT</span>
            <span style={{ color: "var(--accent)" }}>PLAN</span>
          </span>
        </div>
        <p style={{ fontFamily: "var(--font-heading)", fontSize: 12, color: "var(--muted)", textTransform: "uppercase", letterSpacing: ".08em", margin: "4px 0 0" }}>
          Plan. Teach. Develop. Win.
        </p>
      </div>
      <div style={{ flex: "1 1 320px", textAlign: "center", margin: "0 16px" }}>
        <h1 className="eb" style={{ fontFamily: "var(--font-heading)", fontSize: 16, margin: 0, lineHeight: 1.25 }}>
          The Complete Wrestling Development System for Building Championship Programs
        </h1>
        <p className="muted xs" style={{ margin: "4px 0 0", lineHeight: 1.4 }}>
          Create structured curriculums, build better practices, track athlete progress, manage weigh-ins, preserve
          program history, and develop wrestlers through a proven Teach-Drill-Test framework.
        </p>
      </div>
      {logoDataUrl && <img src={logoDataUrl} alt="Team logo" style={{ height: 96, maxWidth: 220, objectFit: "contain" }} />}
    </div>
  );
}

// Each tab gets its own active-state color — grad for the fill, ring for
// the box-shadow glow (box-shadow can't take a gradient, so it pairs the
// gradient's own darker stop instead of one shared glow color for every
// tab). Command Center keeps the everyday red accent; Hall of Fame keeps
// gold; every other tab gets a color of its own, matched to that page's
// own .hdr-accent-* header bar for the same identity top to bottom.
const TABS = [
  { tab: "dashboard", label: "Command Center", grad: "--grad-accent", ring: "--accent" },
  { tab: "syllabus", label: "Playbook", grad: "--grad-violet", ring: "--ring-violet" },
  { tab: "practice", label: "Practice Plans", grad: "--grad-warm", ring: "--ring-warm" },
  { tab: "roster", label: "Squad", grad: "--grad-teal", ring: "--ring-teal" },
  { tab: "weighin", label: "Weigh-In", grad: "--grad-cool", ring: "--ring-cool" },
  { tab: "competitions", label: "Competitions", grad: "--grad-emerald", ring: "--ring-emerald" },
  { tab: "history", label: "Hall of Fame", grad: "--grad-gold", ring: "--ring-gold" },
  { tab: "documents", label: "Documents", grad: "--grad-slate", ring: "--ring-slate" },
];

function TabNav() {
  const { view, go } = useApp();
  return (
    <div className="card mb5 no-print" style={{ padding: 4, marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <div className="tabs">
        {TABS.map((t) => {
          const on = view.tab === t.tab;
          return (
            <button
              key={t.tab}
              className={`tab${on ? " on" : ""}`}
              style={on ? { background: `var(${t.grad})`, boxShadow: `0 0 0 1px var(${t.ring}), 0 4px 14px rgba(0,0,0,.35)` } : undefined}
              onClick={() => go(t.tab)}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      <div className="row gap2" style={{ flexShrink: 0, marginRight: 4 }}>
        <GlobalSearch />
        <CustomizeMenu />
      </div>
    </div>
  );
}

/* User Guide and Sign Out live under Customize instead of as their own
   top-level nav buttons — one settings-flavored entry point instead of
   three separate buttons competing for space in the nav bar. Reuses the
   same portal-to-<body> + fixed-position dropdown as GlobalSearch's
   results panel, so it isn't at risk of being clipped by any ancestor. */
function CustomizeMenu() {
  const { go } = useApp();
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);

  function toggle() {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      setPos({ top: r.bottom + 4, right: window.innerWidth - r.right });
    }
    setOpen((v) => !v);
  }

  function pick(fn) {
    fn();
    setOpen(false);
  }

  const menu = open && pos && (
    <div className="search-results" style={{ position: "fixed", top: pos.top, right: pos.right, width: 200 }}>
      <button className="search-result" onClick={() => pick(() => go("settings"))}>⚙ Customize Appearance</button>
      <button className="search-result" onClick={() => pick(() => go("guide"))}>📖 User Guide</button>
      {user && (
        <button className="search-result" title={user.email} onClick={() => pick(signOut)}>Sign Out</button>
      )}
    </div>
  );

  return (
    <div>
      <button
        ref={btnRef}
        className="btn btn-ghost btn-sm"
        title="Settings, User Guide, Sign Out"
        onClick={toggle}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      >
        ⚙ Settings
      </button>
      {menu && createPortal(menu, mpPortalTarget())}
    </div>
  );
}

/**
 * Jump straight to a wrestler, practice, competition, or Hall of Fame
 * record by name instead of hunting through the right tab first.
 */
function GlobalSearch() {
  const { state, go } = useApp();
  const teamName = useTeamName();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [dropdownPos, setDropdownPos] = useState(null);
  const inputRef = useRef(null);
  const query = q.trim().toLowerCase();

  // Portaled to <body> and positioned via getBoundingClientRect rather than
  // a plain CSS-relative dropdown — the nav bar is a .card, whose corner-
  // notch clip-path clips any descendant that overflows its own box, which
  // silently ate both the dropdown's visibility and its clicks.
  const openDropdown = () => {
    setOpen(true);
    if (inputRef.current) {
      const r = inputRef.current.getBoundingClientRect();
      setDropdownPos({ top: r.bottom + 4, right: window.innerWidth - r.right });
    }
  };

  const results = useMemo(() => {
    if (!query) return { wrestlers: [], practices: [], competitions: [], teamEvents: [], weighIns: [], history: [] };
    return {
      wrestlers: state.wrestlers.filter((w) => w.name.toLowerCase().includes(query)).slice(0, 6),
      practices: state.practices.filter((p) => `${teamName(p.teamId)} practice ${p.practiceNumber || ""}`.toLowerCase().includes(query)).slice(0, 6),
      competitions: state.competitions.filter((c) => (c.name || "").toLowerCase().includes(query)).slice(0, 6),
      teamEvents: state.teamEvents.filter((e) => (e.name || "").toLowerCase().includes(query)).slice(0, 6),
      weighIns: state.weighInSheets.filter((s) => (s.event || "").toLowerCase().includes(query)).slice(0, 6),
      history: state.history.filter((r) => (r.name || "").toLowerCase().includes(query)).slice(0, 6),
    };
  }, [query, state.wrestlers, state.practices, state.competitions, state.teamEvents, state.weighInSheets, state.history, teamName]);

  const hasResults = results.wrestlers.length || results.practices.length || results.competitions.length
    || results.teamEvents.length || results.weighIns.length || results.history.length;

  function pick(tab, sub, id) {
    go(tab, sub, id);
    setQ("");
    setOpen(false);
  }

  const dropdown = open && query && dropdownPos && (
    <div className="search-results" style={{ position: "fixed", top: dropdownPos.top, right: dropdownPos.right }}>
      {!hasResults && <div className="pad muted xs">No matches.</div>}
      {results.wrestlers.length > 0 && (
        <div>
          <div className="search-group-label">Squad</div>
          {results.wrestlers.map((w) => (
            <button key={w.id} className="search-result" onClick={() => pick("roster", undefined, w.id)}>{w.name}</button>
          ))}
        </div>
      )}
      {results.practices.length > 0 && (
        <div>
          <div className="search-group-label">Practice Plans</div>
          {results.practices.map((p) => (
            <button key={p.id} className="search-result" onClick={() => pick("practice", "detail", p.id)}>
              {teamName(p.teamId)} Practice #{p.practiceNumber || "—"}
            </button>
          ))}
        </div>
      )}
      {results.competitions.length > 0 && (
        <div>
          <div className="search-group-label">Competitions</div>
          {results.competitions.map((c) => (
            <button key={c.id} className="search-result" onClick={() => pick("dashboard", "competition", c.id)}>{c.name}</button>
          ))}
        </div>
      )}
      {results.teamEvents.length > 0 && (
        <div>
          <div className="search-group-label">Team Events</div>
          {results.teamEvents.map((e) => (
            <button key={e.id} className="search-result" onClick={() => pick("dashboard")}>
              {teamName(e.teamId) ? `${teamName(e.teamId)} · ` : ""}{e.name || "Team Event"}
            </button>
          ))}
        </div>
      )}
      {results.weighIns.length > 0 && (
        <div>
          <div className="search-group-label">Weigh-In Sheets</div>
          {results.weighIns.map((s) => (
            <button key={s.id} className="search-result" onClick={() => pick("weighin", "detail", s.id)}>{s.event || "Weigh-In"}</button>
          ))}
        </div>
      )}
      {results.history.length > 0 && (
        <div>
          <div className="search-group-label">Hall of Fame</div>
          {results.history.map((r) => (
            <button key={r.id} className="search-result" onClick={() => pick("history")}>{r.name} ({r.weight})</button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div>
      <input
        ref={inputRef}
        className="inp" placeholder="Search…" value={q} style={{ maxWidth: 160 }}
        onChange={(e) => { setQ(e.target.value); openDropdown(); }}
        onFocus={openDropdown}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {dropdown && createPortal(dropdown, mpPortalTarget())}
    </div>
  );
}

function PracticeSubNav() {
  const { view, go } = useApp();
  const here = view.tab === "practice" && view.sub === "archive" ? "archive"
    : view.tab === "practice" && view.sub === "tracker" ? "tracker"
    : "plans";
  return (
    <div className="tabs" style={{ padding: 0, marginBottom: 12 }}>
      <button className={`tab${here === "plans" ? " on" : ""}`} onClick={() => go("practice")}>Plans</button>
      <button className={`tab${here === "archive" ? " on" : ""}`} onClick={() => go("practice", "archive")}>Archive</button>
      <button className={`tab${here === "tracker" ? " on" : ""}`} onClick={() => go("practice", "tracker")}>Skills Tracker</button>
    </div>
  );
}

/* ============================== DASHBOARD ============================== */

const DAY_MS = 86400000;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Dashboard() {
  const { state, go } = useApp();
  const teamName = useTeamName();
  const colorOf = (teamId) => teamColor(state.teams.find((t) => t.id === teamId));
  const [teamFilter, setTeamFilter] = useState(null); // null = all teams
  const now = new Date();
  const todayK = dateKey(now);
  const onTeam = (row) => !teamFilter || row.teamId === teamFilter;

  /*
   * Fixed Sunday–Saturday weeks, not a rolling 21-day window. The block only
   * advances when a new Sunday arrives, so the week you're looking at mid-week
   * is the same one you saw on Monday.
   *
   * Built by calendar parts rather than adding DAY_MS — the season crosses the
   * November DST change, and millisecond math drifts an hour there, which is
   * enough to throw a Saturday event into the wrong week.
   */
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const weekStart = addDays(now, -now.getDay()); // back up to this week's Sunday

  const weeks = [0, 1, 2].map((w) => {
    const start = addDays(weekStart, w * 7);
    const end = addDays(start, 6); // Saturday, inclusive
    return { start, end, startK: dateKey(start), endK: dateKey(end), isCurrent: w === 0, events: [] };
  });
  const rangeStartK = weeks[0].startK;
  const rangeEndK = weeks[2].endK;

  const inRange = (d) => d >= rangeStartK && d <= rangeEndK;
  // A team event's teamId may be null ("All Teams"), so the team filter
  // shouldn't hide it the way it would a practice or competition.
  const onTeamOrAll = (row) => !teamFilter || !row.teamId || row.teamId === teamFilter;
  const events = [
    ...state.practices.filter((p) => onTeam(p) && inRange(p.date)).map((p) => ({ kind: "Practice", date: p.date, id: p.id, teamId: p.teamId, num: p.practiceNumber, startTime: p.startTime })),
    ...state.competitions.filter((c) => onTeam(c) && inRange(c.date)).map((c) => ({ kind: "Competition", date: c.date, id: c.id, name: c.name, teamId: c.teamId, startTime: c.startTime })),
    ...state.teamEvents.filter((e) => onTeamOrAll(e) && inRange(e.date)).map((e) => ({ kind: "Event", date: e.date, id: e.id, name: e.name, teamId: e.teamId, startTime: e.startTime })),
  ].sort((a, b) => {
    const d = a.date.localeCompare(b.date);
    if (d !== 0) return d;
    const at = parseClock(a.startTime);
    const bt = parseClock(b.startTime);
    if (at === null && bt === null) return 0;
    if (at === null) return 1;
    if (bt === null) return -1;
    return at - bt;
  });

  for (const w of weeks) w.events = events.filter((e) => e.date >= w.startK && e.date <= w.endK);

  return (
    <div className="grid dash-grid" style={{ gap: 20 }}>
      <QuickLinksStrip />

      <div className="card no-print">
        <div className="hdr">
          <h2 className="b" style={{ fontSize: 17 }}>Look Ahead</h2>
          <div className="row gap2 wrapf">
            <span className="muted tiny upper">Team</span>
            <TeamSelect value={teamFilter} onChange={setTeamFilter} allLabel="All Teams" style={{ maxWidth: 180 }} />
          </div>
        </div>
        <div className="grid g3">
          {weeks.map((week, i) => (
            <div key={i} className="ib">
              <div className="ibhdr row between gap2">
                <span className="sb xs">{fmtShort(week.start)} – {fmtShort(week.end)}</span>
                {week.isCurrent && <Pill label="This Week" tone="emerald" />}
              </div>
              <div className="divide">
                {week.events.map((e) => (
                  <div key={`${e.kind}-${e.id}`} className="pad row between gap2">
                    <div
                      className={`row between${e.kind === "Event" ? "" : " click"}`}
                      style={{ flex: 1, minWidth: 0 }}
                      onClick={e.kind === "Event" ? undefined : () => (e.kind === "Practice" ? go("dashboard", "practiceday", e.id) : go("dashboard", "competition", e.id))}
                    >
                      <span
                        className="sb xs"
                        style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: e.date < todayK ? 0.45 : 1 }}
                      >
                        {fmtDay(e.date)}
                      </span>
                      <span className="pill" style={eventPillStyle(colorOf(e.teamId), e.kind === "Practice" ? "practice" : e.kind === "Competition" ? "competition" : "event")}>
                        {teamName(e.teamId) ? `${teamName(e.teamId)} ${e.kind === "Practice" ? "" : "· "}` : ""}
                        {e.kind === "Practice" ? `Practice${e.num != null ? ` #${e.num}` : ""}` : e.name || (e.kind === "Competition" ? "Competition" : "Team Event")}
                      </span>
                    </div>
                    {e.kind === "Practice" ? (
                      <DeletePracticeButton practiceId={e.id} label="✕" />
                    ) : e.kind === "Competition" ? (
                      <DeleteCompetitionButton competitionId={e.id} label="✕" />
                    ) : (
                      <DeleteTeamEventButton eventId={e.id} label="✕" />
                    )}
                  </div>
                ))}
                {week.events.length === 0 && <div className="pad muted xs">Nothing scheduled.</div>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <CalendarSection teamFilter={teamFilter} onTeamFilterChange={setTeamFilter} />
    </div>
  );
}

/** Read-only — links are added and edited from Settings, not here. */
function QuickLinksStrip() {
  const { state } = useApp();
  if (!state.links.length) return null;
  return (
    <div className="card pad no-print">
      <div className="qlinks-grid">
        {state.links.map((l) => (
          <a key={l.id} href={hrefFor(l.url)} target="_blank" rel="noopener noreferrer" className="qlink-tile">
            <img className="qlink-icon" src={faviconFor(l.url)} alt="" onError={(e) => { e.target.style.display = "none"; }} />
            {l.label}
          </a>
        ))}
      </div>
    </div>
  );
}

function CalendarSection({ teamFilter, onTeamFilterChange }) {
  const { state, go } = useApp();
  const teamName = useTeamName();
  const colorOf = (teamId) => teamColor(state.teams.find((t) => t.id === teamId));
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const { year, month } = cursor;

  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0);
  const gridStart = new Date(monthStart);
  gridStart.setDate(gridStart.getDate() - gridStart.getDay());
  const gridEnd = new Date(monthEnd);
  gridEnd.setDate(gridEnd.getDate() + (6 - gridEnd.getDay()));

  const days = [];
  for (let d = new Date(gridStart); d <= gridEnd; d.setDate(d.getDate() + 1)) days.push(new Date(d));

  const byDay = new Map();
  const ensure = (k) => {
    if (!byDay.has(k)) byDay.set(k, { practices: [], competitions: [], events: [] });
    return byDay.get(k);
  };
  const onTeam = (row) => !teamFilter || row.teamId === teamFilter;
  // A team event's teamId may be null ("All Teams"), so the team filter
  // shouldn't hide it the way it would a practice or competition.
  const onTeamOrAll = (row) => !teamFilter || !row.teamId || row.teamId === teamFilter;
  for (const p of state.practices) {
    if (!onTeam(p)) continue;
    ensure(p.date).practices.push({ id: p.id, practiceNumber: p.practiceNumber, teamId: p.teamId, startTime: p.startTime });
  }
  for (const c of state.competitions) {
    if (!onTeam(c)) continue;
    ensure(c.date).competitions.push({ id: c.id, name: c.name, type: c.type, teamId: c.teamId, startTime: c.startTime });
  }
  for (const ev of state.teamEvents) {
    if (!onTeamOrAll(ev)) continue;
    ensure(ev.date).events.push({ id: ev.id, name: ev.name, teamId: ev.teamId, startTime: ev.startTime });
  }
  // Each day's own lists were only ever in creation order — sort by actual
  // start time so e.g. a 5:30 practice lists above a 6:30 one, same as the
  // Practice Plans page and Look Ahead. Blank/unparsed times sort last.
  const byTime = (a, b) => {
    const at = parseClock(a.startTime);
    const bt = parseClock(b.startTime);
    if (at === null && bt === null) return 0;
    if (at === null) return 1;
    if (bt === null) return -1;
    return at - bt;
  };
  for (const day of byDay.values()) {
    day.practices.sort(byTime);
    day.competitions.sort(byTime);
    day.events.sort(byTime);
  }

  const monthLabel = monthStart.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const todayK = dateKey(now);
  const [addDay, setAddDay] = useState(null);
  const [preview, setPreview] = useState(null); // { kind, id } — single-click peek

  const step = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() + 1 });
    setAddDay(null);
  };

  return (
    <div className="card cal-card">
      <div className="hdr" style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 8 }}>
        <div className="row gap2 wrapf">
          <span className="muted tiny upper">Team</span>
          <TeamSelect value={teamFilter} onChange={onTeamFilterChange} allLabel="All Teams" style={{ maxWidth: 180 }} />
        </div>
        <h2 className="sb" style={{ fontSize: 17, textAlign: "center", whiteSpace: "nowrap" }}>{monthLabel}</h2>
        <div className="row gap2 wrapf" style={{ justifyContent: "flex-end" }}>
          <button className="btn btn-ghost btn-sm" onClick={() => step(-1)}>← Prev</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setCursor({ year: now.getFullYear(), month: now.getMonth() + 1 })}>Today</button>
          <button className="btn btn-ghost btn-sm" onClick={() => step(1)}>Next →</button>
          <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print / Save as PDF</button>
        </div>
      </div>
      <div className="pad">
        {addDay && <DayAddPanel key={addDay} dateStr={addDay} defaultTeamId={teamFilter} onClose={() => setAddDay(null)} go={go} />}
        {preview && (preview.kind === "event"
          ? <TeamEventPreview key={preview.id} id={preview.id} onClose={() => setPreview(null)} />
          : <EventPreview key={preview.id} {...preview} onClose={() => setPreview(null)} go={go} />)}
        <div className="cal-grid" style={{ marginBottom: 4 }}>
          {WEEKDAYS.map((w) => (
            <div key={w} className="muted tiny upper" style={{ textAlign: "center" }}>{w}</div>
          ))}
        </div>
        <div className="cal-grid cal-grid-days">
          {days.map((d) => {
            const key = dateKey(d);
            return (
              <CalendarDay
                key={key}
                dateStr={key}
                dayNum={d.getDate()}
                inMonth={d.getMonth() === month - 1}
                isToday={key === todayK}
                isPast={key < todayK}
                selected={key === addDay}
                entry={byDay.get(key) || { practices: [], competitions: [], events: [] }}
                onAdd={() => { setPreview(null); setAddDay((cur) => (cur === key ? null : key)); }}
                onSelect={(kind, id) => { setAddDay(null); setPreview((cur) => (cur && cur.id === id ? null : { kind, id })); }}
                previewId={preview && preview.id}
                teamLabel={teamName}
                colorOf={colorOf}
                go={go}
              />
            );
          })}
        </div>
        <PrintFooter />
      </div>
    </div>
  );
}

/**
 * The add form lives below the grid rather than floating over a day cell.
 * `.card` uses a clip-path notch, which clips every descendant to the card's
 * outline — an absolutely positioned popover gets sliced off at the bottom
 * edge, so the form has to sit in normal flow and let the card grow.
 */
/**
 * Single-click peek at an event. Sits above the grid for the same reason the
 * add form does — `.card` clips anything absolutely positioned inside it, so a
 * floating popover over the day cell would be cut off at the card edge.
 */
function EventPreview({ kind, id, onClose, go }) {
  const { state, api } = useApp();
  const teamName = useTeamName();
  const panelRef = useRef(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (panelRef.current) panelRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [id]);

  const practice = kind === "practice" ? state.practices.find((p) => p.id === id) : null;
  const competition = kind === "competition" ? state.competitions.find((c) => c.id === id) : null;
  const row = practice || competition;
  if (!row) return null;

  const team = state.teams.find((t) => t.id === row.teamId);
  const mins = practice ? clockDuration(practice.startTime, practice.endTime) : null;
  const time = row.startTime
    ? `${row.startTime}${practice && practice.endTime ? `–${practice.endTime}` : ""}${mins != null ? ` (${mins} min)` : ""}`
    : "No time set";

  const title = practice
    ? `Practice${practice.practiceNumber ? ` #${practice.practiceNumber}` : ""}`
    : competition.name;

  // Same fields, same handlers as PracticeDayPage's own "Edit details" —
  // editing them here means a coach glancing at the calendar doesn't have
  // to open the practice first just to fix a location or time.
  if (practice && editing) {
    return (
      <div ref={panelRef} className="ib pad dayadd" style={{ marginBottom: 12 }}>
        <div className="row between wrapf gap2" style={{ marginBottom: 10 }}>
          <span className="sb xs">Edit Practice</span>
          <button className="btn btn-ghost btn-sm iconbtn" onClick={onClose}>Close</button>
        </div>
        <div className="grid g4">
          <Field label="Team">
            <TeamSelect value={practice.teamId} onChange={(teamId) => api.movePracticeToTeam(practice.id, teamId)} />
          </Field>
          <Field label="Practice #">
            <input
              key={`n${practice.practiceNumber}`}
              className="inp"
              placeholder="Practice #"
              defaultValue={practice.practiceNumber != null ? String(practice.practiceNumber) : ""}
              onBlur={(e) => {
                const n = Number(e.target.value);
                api.updatePracticeHeader(practice.id, { practiceNumber: e.target.value.trim() && !Number.isNaN(n) ? n : null });
              }}
            />
          </Field>
          <Field label="Date">
            <input
              type="date"
              className="inp"
              defaultValue={practice.date}
              onBlur={(e) => e.target.value && api.updatePracticeHeader(practice.id, { date: e.target.value })}
            />
          </Field>
          <Field label="Start Time">
            <input
              className="inp"
              placeholder="Start time (6:00 PM)"
              defaultValue={practice.startTime || ""}
              onBlur={(e) => api.updatePracticeHeader(practice.id, { startTime: e.target.value.trim() })}
            />
          </Field>
          <Field label="End Time">
            <input
              className="inp"
              placeholder="End time (7:30 PM)"
              defaultValue={practice.endTime || ""}
              onBlur={(e) => api.updatePracticeHeader(practice.id, { endTime: e.target.value.trim() })}
            />
          </Field>
          <Field label="Location">
            <input
              className="inp"
              placeholder="Location"
              defaultValue={practice.location || ""}
              onBlur={(e) => api.updatePracticeHeader(practice.id, { location: e.target.value.trim() || null })}
            />
          </Field>
          <Field label="Address">
            <input
              className="inp"
              placeholder="Street address"
              defaultValue={practice.address || ""}
              onBlur={(e) => api.updatePracticeHeader(practice.id, { address: e.target.value.trim() || null })}
            />
          </Field>
        </div>
        <div className="row gap2" style={{ marginTop: 10 }}>
          <button className="btn btn-g btn-sm" onClick={() => setEditing(false)}>Done</button>
        </div>
      </div>
    );
  }

  return (
    <div ref={panelRef} className="ib pad dayadd" style={{ marginBottom: 12 }}>
      <div className="row between wrapf gap2">
        <div className="row gap2 wrapf">
          <span className="pill" style={eventPillStyle(teamColor(team), kind)}>{teamName(row.teamId) || "—"}</span>
          <span className="sb">{title}</span>
          {practice && (practice.reconciledAt ? <Pill label="Locked In" tone="emerald" icon={<LockIcon />} /> : <Pill label="Building the Plan" tone="slate" icon={<PencilIcon />} />)}
          {competition && <Pill label={competition.type === "DUAL" ? "Dual Meet" : "Tournament"} tone="slate" />}
        </div>
        <button className="btn btn-ghost btn-sm iconbtn" onClick={onClose}>Close</button>
      </div>

      <div className="grid g4" style={{ marginTop: 10 }}>
        <Field label="Team"><p className="xs">{teamName(row.teamId) || "—"}</p></Field>
        <Field label="Date"><p className="xs">{fmtLong(row.date)}</p></Field>
        <Field label="Time"><p className="xs">{time}</p></Field>
        <Field label="Location"><p className="xs">{row.location || <span className="muted">—</span>}</p></Field>
      </div>
      {row.address && <p className="muted xs" style={{ marginTop: 6 }}>{row.address}</p>}

      <div className="row gap2 wrapf" style={{ marginTop: 10 }}>
        {practice ? (
          <>
            <button className="btn btn-g btn-sm" onClick={() => go("dashboard", "practiceday", practice.id)}>Open Practice →</button>
            <button className="btn btn-ghost btn-sm" onClick={() => go("practice", "detail", practice.id)}>Practice Plan →</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit</button>
          </>
        ) : (
          <button className="btn btn-g btn-sm" onClick={() => go("dashboard", "competition", competition.id)}>Open Competition →</button>
        )}
      </div>
    </div>
  );
}

/**
 * A team event has no dedicated detail page (there's nothing under it to
 * plan — no plan, no weigh-ins, no results) so unlike EventPreview this
 * panel edits inline, in place, rather than linking off to one.
 */
function TeamEventPreview({ id, onClose }) {
  const { state, api } = useApp();
  const teamName = useTeamName();
  const event = state.teamEvents.find((e) => e.id === id);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(event ? event.name : "");
  const [startTime, setStartTime] = useState(event ? event.startTime || "" : "");
  const [location, setLocation] = useState(event ? event.location || "" : "");
  const [address, setAddress] = useState(event ? event.address || "" : "");
  const panelRef = useRef(null);

  useEffect(() => {
    if (panelRef.current) panelRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [id]);

  if (!event) return null;
  const team = state.teams.find((t) => t.id === event.teamId);

  if (editing) {
    return (
      <div ref={panelRef} className="ib pad dayadd" style={{ marginBottom: 12 }}>
        <div className="row between wrapf gap2" style={{ marginBottom: 10 }}>
          <span className="sb xs">Edit Event</span>
          <button className="btn btn-ghost btn-sm iconbtn" onClick={onClose}>Close</button>
        </div>
        <div className="grid g4">
          <Field label="Team">
            <TeamSelect value={event.teamId} onChange={(teamId) => api.updateTeamEvent(event.id, { teamId })} allLabel="All Teams" />
          </Field>
          <Field label="Event Name">
            <input
              className="inp" list="team-event-suggestions" value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => name.trim() && api.updateTeamEvent(event.id, { name: name.trim() })}
            />
          </Field>
          <Field label="Date">
            <input type="date" className="inp" value={event.date} onChange={(e) => api.updateTeamEvent(event.id, { date: e.target.value })} />
          </Field>
          <Field label="Time">
            <input
              className="inp" placeholder="Time (6:00 PM)" value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              onBlur={() => api.updateTeamEvent(event.id, { startTime })}
            />
          </Field>
          <Field label="Location">
            <input
              className="inp" placeholder="Location" value={location}
              onChange={(e) => setLocation(e.target.value)}
              onBlur={() => api.updateTeamEvent(event.id, { location: location.trim() || null })}
            />
          </Field>
          <Field label="Address">
            <input
              className="inp" placeholder="Street address" value={address}
              onChange={(e) => setAddress(e.target.value)}
              onBlur={() => api.updateTeamEvent(event.id, { address: address.trim() || null })}
            />
          </Field>
        </div>
        <datalist id="team-event-suggestions">{TEAM_EVENT_SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>
        <div className="row gap2" style={{ marginTop: 10 }}>
          <button className="btn btn-g btn-sm" disabled={!name.trim()} onClick={() => setEditing(false)}>Done</button>
        </div>
      </div>
    );
  }

  return (
    <div ref={panelRef} className="ib pad dayadd" style={{ marginBottom: 12 }}>
      <div className="row between wrapf gap2">
        <div className="row gap2 wrapf">
          <span className="pill" style={eventPillStyle(teamColor(team), "event")}>{teamName(event.teamId) || "All Teams"}</span>
          <span className="sb">{event.name || "Team Event"}</span>
        </div>
        <button className="btn btn-ghost btn-sm iconbtn" onClick={onClose}>Close</button>
      </div>

      <div className="grid g4" style={{ marginTop: 10 }}>
        <Field label="Team"><p className="xs">{teamName(event.teamId) || "All Teams"}</p></Field>
        <Field label="Date"><p className="xs">{fmtLong(event.date)}</p></Field>
        <Field label="Time"><p className="xs">{event.startTime || "No time set"}</p></Field>
        <Field label="Location"><p className="xs">{event.location || <span className="muted">—</span>}</p></Field>
      </div>
      {event.address && <p className="muted xs" style={{ marginTop: 6 }}>{event.address}</p>}

      <div className="row gap2 wrapf" style={{ marginTop: 10 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit</button>
        <DeleteTeamEventButton eventId={event.id} label="Delete Event" onDeleted={onClose} />
      </div>
    </div>
  );
}

function DayAddPanel({ dateStr, defaultTeamId, onClose, go }) {
  const { state, api } = useApp();
  const teamName = useTeamName();
  const [kind, setKind] = useState("practice");
  const [justAdded, setJustAdded] = useState(null);
  const firstTeam = defaultTeamId || (state.teams[0] || {}).id || null;
  const carry = practiceDefaults(state, firstTeam, dateStr);
  const [form, setForm] = useState({
    teamId: firstTeam,
    date: dateStr,
    practiceNumber: "",
    name: "",
    type: "DUAL",
    startTime: carry.startTime,
    endTime: carry.endTime,
    location: carry.location,
    address: carry.address,
  });
  // Fields the coach has typed into are never overwritten by a carry-forward.
  const edited = useRef(new Set());
  const set = (k) => (e) => {
    edited.current.add(k);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const source = previousPractice(state.practices, form.teamId, form.date || dateStr);
  const teamHasBaseline = BASELINE_FIELDS.some((k) => {
    const t = state.teams.find((x) => x.id === form.teamId) || {};
    return (t[`default${k[0].toUpperCase()}${k.slice(1)}`] || "").trim();
  });

  /** Switching team pulls that team's usual time and room in instead. */
  function changeTeam(teamId) {
    const base = practiceDefaults(state, teamId, form.date || dateStr);
    setForm((f) => {
      const next = { ...f, teamId };
      for (const key of BASELINE_FIELDS) {
        if (!edited.current.has(key)) next[key] = base[key];
      }
      return next;
    });
  }

  function clearCarried() {
    for (const k of ["startTime", "endTime", "location", "address"]) edited.current.add(k);
    setForm((f) => ({ ...f, startTime: "", endTime: "", location: "", address: "" }));
  }

  /** A practice/competition always belongs to one team; a team event can
   * apply to every team instead, so switching away from "event" needs a
   * real team selected again. */
  function switchKind(k) {
    setKind(k);
    if (k !== "event" && !form.teamId) setForm((f) => ({ ...f, teamId: firstTeam }));
  }

  /**
   * Scheduling and planning are separate jobs. Adding an event keeps you on the
   * dashboard with the form open so a whole season's schedule can be entered in
   * one pass; the plan itself gets built later from the Practice Plans tab.
   */
  function submit() {
    const on = form.date || dateStr;
    if (kind === "practice") {
      const id = api.createPractice({
        date: on,
        teamId: form.teamId,
        practiceNumber: form.practiceNumber,
        startTime: form.startTime,
        endTime: form.endTime,
        location: form.location,
        address: form.address,
      });
      setJustAdded({ kind: "practice", id, date: on, label: "Practice" });
      setForm((f) => ({ ...f, practiceNumber: "" }));
      return;
    }
    if (!form.name.trim()) return;
    if (kind === "event") {
      const id = api.createTeamEvent({
        dateStr: on,
        teamId: form.teamId,
        name: form.name.trim(),
        startTime: form.startTime,
        location: form.location,
        address: form.address,
      });
      setJustAdded({ kind: "event", id, date: on, label: form.name.trim() });
      setForm((f) => ({ ...f, name: "", address: "" }));
      return;
    }
    const id = api.createCompetition({
      dateStr: on,
      teamId: form.teamId,
      name: form.name.trim(),
      type: form.type,
      startTime: form.startTime,
      location: form.location,
      address: form.address,
    });
    setJustAdded({ kind: "competition", id, date: on, label: form.name.trim() });
    setForm((f) => ({ ...f, name: "", address: "" }));
  }

  const panelRef = useRef(null);
  useEffect(() => {
    if (panelRef.current) panelRef.current.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [dateStr]);

  return (
    <div ref={panelRef} className="ib pad dayadd" style={{ marginBottom: 12 }}>
      <div className="row between wrapf gap2" style={{ marginBottom: 10 }}>
        <div className="row gap2 wrapf">
          <span className="sb xs">Add to {fmtFull(dateStr)}</span>
          <button className={`btn btn-sm ${kind === "practice" ? "btn-g" : "btn-ghost"}`} onClick={() => switchKind("practice")}>Practice</button>
          <button className={`btn btn-sm ${kind === "competition" ? "btn-g" : "btn-ghost"}`} onClick={() => switchKind("competition")}>Competition</button>
          <button className={`btn btn-sm ${kind === "event" ? "btn-g" : "btn-ghost"}`} onClick={() => switchKind("event")}>Event</button>
        </div>
        <button className="btn btn-ghost btn-sm iconbtn" onClick={onClose}>{justAdded ? "Done" : "Cancel"}</button>
      </div>

      <div className="grid g4">
        <Field label="Team">
          <TeamSelect value={form.teamId} onChange={changeTeam} allLabel={kind === "event" ? "All Teams" : undefined} />
        </Field>
        {kind === "practice" ? (
          <Field label="Practice #"><input className="inp" placeholder="Practice # (auto)" value={form.practiceNumber} onChange={set("practiceNumber")} /></Field>
        ) : (
          <Field label="Event Name">
            <input
              className="inp" list={kind === "event" ? "team-event-suggestions" : undefined}
              placeholder="Event name" value={form.name} onChange={set("name")}
            />
          </Field>
        )}
        {kind === "competition" && (
          <Field label="Event Type">
            <select className="inp" value={form.type} onChange={set("type")}>
              <option value="DUAL">Dual Meet</option>
              <option value="TOURNAMENT">Tournament</option>
            </select>
          </Field>
        )}
        {kind === "event" && (
          <datalist id="team-event-suggestions">{TEAM_EVENT_SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>
        )}
        <Field label="Date"><input type="date" className="inp" value={form.date} onChange={set("date")} /></Field>
        <Field label={kind === "practice" ? "Start Time" : "Time"}>
          <input className="inp" placeholder={kind === "practice" ? "Start time (6:00 PM)" : "Time (9:00 AM)"} value={form.startTime} onChange={set("startTime")} />
        </Field>
        {kind === "practice" && (
          <Field label="End Time"><input className="inp" placeholder="End time (7:30 PM)" value={form.endTime} onChange={set("endTime")} /></Field>
        )}
        <Field label="Location"><input className="inp" placeholder="Location" value={form.location} onChange={set("location")} /></Field>
        <Field label="Address">
          <input className="inp" placeholder="Street address" value={form.address} onChange={set("address")} />
        </Field>
      </div>

      {justAdded && (
        <p className="xs" style={{ marginTop: 8, color: "var(--tone-emerald-color)" }}>
          Added {justAdded.label} on {fmtFull(justAdded.date)}.
          {justAdded.kind !== "event" && (
            <>
              {" "}
              <button
                className="link xs"
                onClick={() => go("dashboard", justAdded.kind === "practice" ? "practiceday" : "competition", justAdded.id)}
              >
                Open it
              </button>
            </>
          )}
        </p>
      )}

      {kind === "practice" && (form.startTime || form.endTime || form.location || form.address) && (
        <p className="muted xs" style={{ marginTop: 8 }}>
          {teamHasBaseline
            ? `Prefilled from the ${teamName(form.teamId)} baseline.`
            : source
              ? `Carried from ${teamName(source.teamId)} #${source.practiceNumber} on ${fmtFull(source.date)}.`
              : "Prefilled."}{" "}
          <button className="link xs" onClick={clearCarried}>Clear</button>
        </p>
      )}

      <div className="row gap2" style={{ marginTop: 10 }}>
        <button className="btn btn-g btn-sm" disabled={kind !== "practice" && !form.name.trim()} onClick={submit}>
          {kind === "practice" ? "Add Practice" : kind === "competition" ? "Add Competition" : "Add Event"}
        </button>
      </div>
    </div>
  );
}

function CalendarDay({ dateStr, dayNum, inMonth, isToday, isPast, selected, entry, onAdd, onSelect, previewId, teamLabel, colorOf, go }) {
  return (
    <div className={`cal-cell${inMonth ? "" : " out"}${selected ? " sel" : ""}${isPast ? " past" : ""}`}>
      <span className={`xs sb cal-daynum${isToday ? " today" : ""}`} style={isToday ? { color: "var(--accent)" } : undefined}>{dayNum}</span>

      {entry.practices.map((p) => (
        <div key={p.id} className="cal-evt">
          <button
            className="pill"
            title="Click for details · double-click to open"
            style={{ ...eventPillStyle(colorOf(p.teamId), "practice"), outline: previewId === p.id ? "2px solid var(--accent)" : undefined }}
            onClick={() => onSelect("practice", p.id)}
            onDoubleClick={() => go("dashboard", "practiceday", p.id)}
          >
            {teamLabel && teamLabel(p.teamId) ? <>{teamLabel(p.teamId)}<br />Practice #{p.practiceNumber || "—"}</> : `Practice #${p.practiceNumber || "—"}`}
          </button>
          <DeletePracticeButton practiceId={p.id} label="✕" />
        </div>
      ))}
      {entry.competitions.map((c) => (
        <div key={c.id} className="cal-evt">
          <button
            className="pill"
            title="Click for details · double-click to open"
            style={{ ...eventPillStyle(colorOf(c.teamId), "competition"), outline: previewId === c.id ? "2px solid var(--accent)" : undefined }}
            onClick={() => onSelect("competition", c.id)}
            onDoubleClick={() => go("dashboard", "competition", c.id)}
          >
            {teamLabel && teamLabel(c.teamId) ? `${teamLabel(c.teamId)} · ` : ""}{c.name}
          </button>
          <DeleteCompetitionButton competitionId={c.id} label="✕" />
        </div>
      ))}
      {entry.events.map((ev) => (
        <div key={ev.id} className="cal-evt">
          <button
            className="pill"
            title="Click for details"
            style={{ ...eventPillStyle(colorOf(ev.teamId), "event"), outline: previewId === ev.id ? "2px solid var(--accent)" : undefined }}
            onClick={() => onSelect("event", ev.id)}
          >
            {teamLabel && teamLabel(ev.teamId) ? `${teamLabel(ev.teamId)} · ` : ""}{ev.name || "Team Event"}
          </button>
          <DeleteTeamEventButton eventId={ev.id} label="✕" />
        </div>
      ))}

      {inMonth && (
        <button className="btn btn-ghost btn-sm cal-add" style={{ padding: "0 4px" }} onClick={onAdd} title="Add to this day" aria-label="Add to this day">+</button>
      )}
    </div>
  );
}

/* ============================== PRACTICE PLANS ============================== */

function PracticeListPage() {
  const { state, api, go } = useApp();
  const teamName = useTeamName();
  const [date, setDate] = useState(todayStr());
  const [teamFilter, setTeamFilter] = useState(null);
  const [newTeamId, setNewTeamId] = useState((state.teams[0] || {}).id || null);

  // Same season-dropdown structure as Competitions: past seasons' completed
  // plans are reached by switching the season here rather than only through
  // the separate Archive tab (which stays, for date-range/skill search that
  // isn't season-bound).
  const currentSeason = seasonKey(todayStr());
  const seasons = Array.from(new Set(state.practices.map((p) => seasonKey(p.date))));
  if (!seasons.includes(currentSeason)) seasons.push(currentSeason);
  seasons.sort((a, b) => b - a);
  const [season, setSeason] = useState(currentSeason);

  const onTeam = (p) => !teamFilter || p.teamId === teamFilter;
  const colorOf = (teamId) => teamColor(state.teams.find((t) => t.id === teamId));
  // Same date, different time (e.g. two teams both practicing Dec 1) sorted
  // on date string alone leaves them in whatever order they were created —
  // break the tie by actual start time, unparsed/blank times sorting last.
  const byDateThenTime = (dir) => (a, b) => {
    const d = a.date.localeCompare(b.date);
    if (d !== 0) return dir * d;
    const at = parseClock(a.startTime);
    const bt = parseClock(b.startTime);
    if (at === null && bt === null) return 0;
    if (at === null) return 1;
    if (bt === null) return -1;
    return dir * (at - bt);
  };
  const upcoming = state.practices.filter((p) => !p.reconciledAt && onTeam(p)).sort(byDateThenTime(1));
  const reconciled = state.practices
    .filter((p) => p.reconciledAt && onTeam(p) && seasonKey(p.date) === season)
    .sort(byDateThenTime(-1));
  const label = (p) => `#${p.practiceNumber || "—"}`;

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card hdr-accent hdr-accent-warm">
        <div className="pad" style={{ paddingBottom: 0 }}><PracticeSubNav /></div>
        <div className="hdr">
          <h1 className="b" style={{ fontSize: 17 }}>Practice Plans</h1>
          <div className="row gap2 wrapf">
            <select className="inp" value={season} onChange={(e) => setSeason(Number(e.target.value))}>
              {seasons.map((s) => <option key={s} value={s}>Season {seasonLabel(s)}</option>)}
            </select>
            <TeamSelect value={teamFilter} onChange={setTeamFilter} allLabel="All Teams" style={{ maxWidth: 180 }} />
          </div>
        </div>
        <p className="muted xs" style={{ padding: "8px 16px 0" }}>
          {reconciled.length} practice{reconciled.length === 1 ? "" : "s"} completed this season.
        </p>
        <div className="pad">
          <div className="row gap2 wrapf">
            <TeamSelect value={newTeamId} onChange={setNewTeamId} style={{ maxWidth: 180 }} />
            <input type="date" className="inp" style={{ maxWidth: 180 }} value={date} onChange={(e) => setDate(e.target.value)} />
            <button
              className="btn btn-g btn-sm"
              onClick={() => go("practice", "detail", api.createPractice({ date, teamId: newTeamId }))}
            >
              + Create Practice Plan
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>On Deck</h2></div>
        <div className="divide">
          {upcoming.map((p) => (
            <div key={p.id} className="row">
              <div className="pad row between click" style={{ flex: 1 }} onClick={() => go("practice", "detail", p.id)}>
                <span className="sb">{fmtFull(p.date)}</span>
                <span className="row gap2" style={{ alignItems: "center" }}>
                  {!teamFilter && (
                    <span className="pill" style={eventPillStyle(colorOf(p.teamId), "practice")}>{teamName(p.teamId) || "—"}</span>
                  )}
                  <span className="muted xs">{label(p)} · {p.rows.length} rows</span>
                </span>
              </div>
              <div className="pad" style={{ paddingLeft: 0 }}>
                <DeletePracticeButton practiceId={p.id} />
              </div>
            </div>
          ))}
          {upcoming.length === 0 && <div className="pad muted xs">The mat's open — build your first plan above.</div>}
        </div>
      </div>

      <div className="card">
        <div className="hdr">
          <h2 className="sb" style={{ fontSize: 15 }}>Complete</h2>
          <button className="link xs" onClick={() => go("practice", "archive")}>View full archive →</button>
        </div>
        <div className="divide">
          {reconciled.map((p) => (
            <div key={p.id} className="row">
              <div className="pad row between click" style={{ flex: 1 }} onClick={() => go("practice", "detail", p.id)}>
                <span className="row gap2" style={{ alignItems: "center" }}>
                  <span className="sb">{fmtFull(p.date)}</span>
                  {!teamFilter && (
                    <span className="pill" style={eventPillStyle(colorOf(p.teamId), "practice")}>{teamName(p.teamId) || "—"}</span>
                  )}
                  <span className="muted xs">{label(p)}</span>
                </span>
                <Pill label="Locked In" tone="emerald" icon={<LockIcon />} />
              </div>
              <div className="pad" style={{ paddingLeft: 0 }}>
                <DeletePracticeButton practiceId={p.id} label="Delete" />
              </div>
            </div>
          ))}
          {reconciled.length === 0 && <div className="pad muted xs">Nothing completed this season.</div>}
        </div>
      </div>
    </div>
  );
}

/**
 * Shared by every "delete this record" button (practice, competition, team
 * event) — same ConfirmButton + undo-toast shape each time, differing only
 * in label, confirm message, a pre-delete check, and which api call to run.
 * `canDelete` returns `true` to proceed, a string to refuse with that error
 * (shown inline, e.g. a Locked In practice), or `false` to abort silently
 * (the record is already gone — nothing to tell the coach).
 */
const DELETE_RECORD_CONFIG = {
  practice: {
    defaultLabel: "Delete Draft",
    ariaText: "Delete practice",
    toastMessage: "Practice removed",
    message: () => "Delete this plan?",
    canDelete: (state, id) => {
      const practice = state.practices.find((p) => p.id === id);
      return practice && practice.reconciledAt
        ? "Locked In practices can't be deleted — reopen it for editing first."
        : true;
    },
    onDelete: (api, id) => api.deletePractice(id),
  },
  competition: {
    defaultLabel: "Delete",
    ariaText: "Delete competition",
    toastMessage: "Competition removed",
    message: (state, id) => {
      const competition = state.competitions.find((c) => c.id === id);
      const recorded = competition ? competition.weighIns.length : 0;
      return recorded
        ? `Delete this competition and ${recorded} recorded weigh-in${recorded === 1 ? "" : "s"}?`
        : "Delete this competition?";
    },
    canDelete: (state, id) => Boolean(state.competitions.find((c) => c.id === id)),
    onDelete: (api, id) => api.deleteCompetition(id),
  },
  event: {
    defaultLabel: "Delete",
    ariaText: "Delete event",
    toastMessage: "Event removed",
    message: () => "Delete this event?",
    canDelete: () => true,
    onDelete: (api, id) => api.deleteTeamEvent(id),
  },
};

function DeleteRecordButton({ kind, id, label, onDeleted }) {
  const { state, api, showUndoToast } = useApp();
  const cfg = DELETE_RECORD_CONFIG[kind];
  const resolvedLabel = label ?? cfg.defaultLabel;
  const bare = resolvedLabel === "✕";

  return (
    <ConfirmButton
      label={resolvedLabel}
      title={bare ? cfg.ariaText : undefined}
      ariaLabel={bare ? cfg.ariaText : undefined}
      message={cfg.message(state, id)}
      onConfirm={() => {
        const verdict = cfg.canDelete(state, id);
        if (verdict === false) return;
        if (typeof verdict === "string") return verdict;
        const snapshot = state;
        cfg.onDelete(api, id);
        showUndoToast(cfg.toastMessage, snapshot);
        if (onDeleted) onDeleted();
      }}
    />
  );
}

function DeletePracticeButton({ practiceId, label, onDeleted }) {
  return <DeleteRecordButton kind="practice" id={practiceId} label={label} onDeleted={onDeleted} />;
}

/**
 * Team membership toggles. A wrestler can be on any number of teams; the last
 * one can't be unchecked, so nobody ends up off every roster.
 */
function TeamCheckboxes({ wrestler }) {
  const { state, api } = useApp();
  const mine = teamsOf(wrestler);
  const teams = [...state.teams].sort((a, b) => a.order - b.order);

  return (
    <div className="row gap2 wrapf">
      {teams.map((t) => {
        const on = mine.includes(t.id);
        return (
          <label key={t.id} className="row gap2 xs" style={{ whiteSpace: "nowrap" }}>
            <input
              type="checkbox"
              checked={on}
              disabled={on && mine.length === 1}
              title={on && mine.length === 1 ? "A wrestler has to be on at least one team" : undefined}
              onChange={() => api.toggleWrestlerTeam(wrestler.id, t.id)}
            />
            {t.name}
          </label>
        );
      })}
    </div>
  );
}

/** Generic team multi-select — an empty `value` means "every team". */
function TeamIdsCheckboxes({ value, onChange }) {
  const { state } = useApp();
  const teams = [...state.teams].sort((a, b) => a.order - b.order);
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div className="row gap2 wrapf">
      {teams.map((t) => (
        <label key={t.id} className="row gap2 xs" style={{ whiteSpace: "nowrap" }}>
          <input type="checkbox" checked={value.includes(t.id)} onChange={() => toggle(t.id)} />
          {t.name}
        </label>
      ))}
    </div>
  );
}

function sameClasses(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** A weigh-in sheet's own class list — picked from the shared "Weight
 * Class Sets" library (Customize Appearance) or hand-typed as a one-off
 * just for this sheet. Never edits the library or a team's default;
 * `onChange` only ever updates the one sheet this picker is bound to. */
function WeightClassesPicker({ value, onChange }) {
  const { state } = useApp();
  const sets = state.weightClassSets || [];
  const matched = sets.find((s) => sameClasses(s.classes, value));
  const [forceCustom, setForceCustom] = useState(false);
  const [customText, setCustomText] = useState(value.join(", "));
  const showCustom = forceCustom || !matched;

  return (
    <div className="grid" style={{ gap: 6 }}>
      <select
        className="inp"
        value={showCustom ? "__custom__" : matched.id}
        onChange={(e) => {
          if (e.target.value === "__custom__") {
            setForceCustom(true);
            setCustomText(value.join(", "));
            return;
          }
          setForceCustom(false);
          const set = sets.find((s) => s.id === e.target.value);
          if (set) onChange(set.classes);
        }}
      >
        {sets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        <option value="__custom__">Custom for this sheet…</option>
      </select>
      {showCustom && (
        <input
          className="inp"
          placeholder="Comma-separated classes, lightest to heaviest"
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          onBlur={() => onChange(customText.split(",").map((s) => s.trim()).filter(Boolean))}
        />
      )}
    </div>
  );
}

function DeleteCompetitionButton({ competitionId, label, onDeleted }) {
  return <DeleteRecordButton kind="competition" id={competitionId} label={label} onDeleted={onDeleted} />;
}

function DeleteTeamEventButton({ eventId, label, onDeleted }) {
  return <DeleteRecordButton kind="event" id={eventId} label={label} onDeleted={onDeleted} />;
}

function ArchivePage() {
  const { state, go } = useApp();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState({ from: "", to: "", q: "" });

  const byId = useMemo(() => new Map(state.syllabus.map((i) => [i.id, i])), [state.syllabus]);
  const practices = state.practices
    .filter((p) => p.reconciledAt)
    .filter((p) => (filters.from ? p.date >= filters.from : true))
    .filter((p) => (filters.to ? p.date <= filters.to : true))
    .filter((p) => {
      if (!filters.q) return true;
      const needle = filters.q.toLowerCase();
      return p.rows.some((r) => {
        const item = r.syllabusItemId ? byId.get(r.syllabusItemId) : null;
        return (item ? item.name : r.adHocLabel || "").toLowerCase().includes(needle);
      });
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const hasFilters = filters.from || filters.to || filters.q;

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card">
        <div className="pad" style={{ paddingBottom: 0 }}><PracticeSubNav /></div>
        <div className="hdr"><h1 className="b" style={{ fontSize: 17 }}>Archive</h1></div>
        <div className="pad row gap2 wrapf">
          <Field label="From"><input type="date" className="inp" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><input type="date" className="inp" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <Field label="Playbook Concept/Skill" style={{ flex: 1, minWidth: 200 }}>
            <input className="inp" placeholder="Category name" value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
          <button className="btn btn-g btn-sm" style={{ alignSelf: "flex-end" }} onClick={() => setFilters({ from, to, q })}>Filter</button>
          {hasFilters && (
            <button className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-end" }} onClick={() => { setFrom(""); setTo(""); setQ(""); setFilters({ from: "", to: "", q: "" }); }}>
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="card divide">
        {practices.map((p) => {
          const counts = {
            DONE: p.rows.filter((i) => (i.outcomes || []).includes("DONE")).length,
            MODIFIED: p.rows.filter((i) => (i.outcomes || []).includes("MODIFIED")).length,
            SKIPPED: p.rows.filter((i) => (i.outcomes || []).includes("SKIPPED")).length,
            ADDED: p.rows.filter((i) => (i.outcomes || []).includes("ADDED")).length,
            REVIEW: p.rows.filter((i) => (i.outcomes || []).includes("REVIEW")).length,
          };
          return (
            <div key={p.id} className="pad row between wrapf click" onClick={() => go("practice", "detail", p.id)}>
              <span className="sb">{fmtFull(p.date)}</span>
              <div className="row gap2 wrapf">
                {counts.DONE > 0 && <Pill label={`${counts.DONE} done`} tone="emerald" />}
                {counts.MODIFIED > 0 && <Pill label={`${counts.MODIFIED} modified`} tone="amber" />}
                {counts.SKIPPED > 0 && <Pill label={`${counts.SKIPPED} skipped`} tone="red" />}
                {counts.ADDED > 0 && <Pill label={`${counts.ADDED} added`} tone="blue" />}
                {counts.REVIEW > 0 && <Pill label={`${counts.REVIEW} review`} tone="orange" />}
              </div>
            </div>
          );
        })}
        {practices.length === 0 && <div className="pad muted xs">No reconciled practices match.</div>}
      </div>
    </div>
  );
}

const TRACKER_BUCKET_BY_CATEGORY = { INSTRUCTION: "taught", DRILL: "drilled", REVIEW: "reviewed" };
const fmtTrackerDate = (s) => parseDateOnly(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/**
 * Season-long, per-team record of every Playbook skill/drill that has shown
 * up in a practice plan row — and every date it did, split by which of the
 * three category "phases" (Teach, Drill, Review) that row was. Built purely
 * from existing practice rows (every category/team/date is already there);
 * nothing new is persisted.
 */
function SkillsTrackerPage() {
  const { state } = useApp();
  const teamName = useTeamName();
  const byId = useMemo(() => new Map(state.syllabus.map((i) => [i.id, i])), [state.syllabus]);

  const currentSeason = seasonKey(todayStr());
  const seasons = Array.from(new Set(state.practices.map((p) => seasonKey(p.date))));
  if (!seasons.includes(currentSeason)) seasons.push(currentSeason);
  seasons.sort((a, b) => b - a);
  const [season, setSeason] = useState(currentSeason);
  const [teamId, setTeamId] = useState((state.teams[0] || {}).id || null);

  const order = state.categoryOrder;
  const positionOrder = sortByCustomOrder([...new Set(state.syllabus.map((i) => i.position))], order.POSITION);
  const positionRank = new Map(positionOrder.map((p, i) => [p, i]));

  const byName = useMemo(() => {
    const m = new Map();
    for (const i of state.syllabus) {
      const k = i.name.trim().toLowerCase();
      if (!m.has(k)) m.set(k, i);
    }
    return m;
  }, [state.syllabus]);

  const rows = useMemo(() => {
    const byItem = new Map();
    const today = todayStr();
    for (const p of state.practices) {
      if (p.teamId !== teamId || seasonKey(p.date) !== season) continue;
      // Only practices that have happened (or are today) — a future plan
      // hasn't taught anything yet.
      if (p.date > today) continue;
      for (const r of p.rows) {
        const bucket = TRACKER_BUCKET_BY_CATEGORY[r.category];
        if (!bucket) continue;
        // A row marked Skipped (and not also Done/Modified/Added) didn't happen.
        const outs = r.outcomes || [];
        if (outs.includes("SKIPPED") && !outs.some((o) => o === "DONE" || o === "MODIFIED" || o === "ADDED")) continue;
        // An old unlinked row whose typed name matches a Playbook item counts
        // toward that item, so it isn't listed twice.
        const label = (r.adHocLabel || "").trim();
        const item = r.syllabusItemId ? byId.get(r.syllabusItemId) : (label ? byName.get(label.toLowerCase()) || null : null);
        const name = item ? item.name : label;
        if (!name) continue;
        const key = item ? `id:${item.id}` : `adhoc:${name.toLowerCase()}`;
        if (!byItem.has(key)) {
          byItem.set(key, {
            name, position: item ? item.position : "Uncategorized",
            taught: new Set(), reviewed: new Set(), drilled: new Set(),
          });
        }
        byItem.get(key)[bucket].add(p.date);
      }
    }
    return [...byItem.values()]
      .map((v) => ({ ...v, taught: [...v.taught].sort(), reviewed: [...v.reviewed].sort(), drilled: [...v.drilled].sort() }))
      .sort((a, b) => {
        const pr = (positionRank.get(a.position) ?? 999) - (positionRank.get(b.position) ?? 999);
        return pr !== 0 ? pr : a.name.localeCompare(b.name);
      });
  }, [state.practices, teamId, season, byId, byName, positionRank]);

  // Column sorting. Default (Category ↑) matches the built-in order above.
  // Date columns sort by the earliest date in that column; rows with no date
  // ("—") always sink to the bottom regardless of direction.
  const [sort, setSort] = useState({ key: "position", dir: "asc" });
  const sortedRows = useMemo(() => {
    const mul = sort.dir === "asc" ? 1 : -1;
    const byName = (a, b) => a.name.localeCompare(b.name);
    return [...rows].sort((a, b) => {
      let c = 0;
      if (sort.key === "name") c = byName(a, b);
      else if (sort.key === "position") {
        c = (positionRank.get(a.position) ?? 999) - (positionRank.get(b.position) ?? 999);
        if (c === 0) return byName(a, b);
      } else {
        const da = a[sort.key][0], db = b[sort.key][0];
        if (!da && !db) return byName(a, b);
        if (!da) return 1;
        if (!db) return -1;
        c = da < db ? -1 : da > db ? 1 : 0;
        if (c === 0) return byName(a, b);
      }
      return c * mul;
    });
  }, [rows, sort, positionRank]);
  const toggleSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  const sortTh = (k, children) => {
    const on = sort.key === k;
    return (
      <th className={`sortable${on ? " sorted" : ""}`} aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
        <button type="button" onClick={() => toggleSort(k)}>
          {children}
          <span className="sort-ind" aria-hidden="true">{on ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}</span>
        </button>
      </th>
    );
  };

  const fmtCell = (dates) => (dates.length ? dates.map(fmtTrackerDate).join(", ") : "—");

  function exportCsv() {
    const out = [["Skill / Drill", "Category", "Taught", "Reviewed", "Drilled"]];
    for (const r of sortedRows) out.push([r.name, r.position, fmtCell(r.taught), fmtCell(r.reviewed), fmtCell(r.drilled)]);
    download(`skills-tracker-${(teamName(teamId) || "team").replace(/\s+/g, "-")}-${seasonLabel(season)}.csv`, toCsv(out));
  }

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card hdr-accent hdr-accent-warm">
        <div className="pad" style={{ paddingBottom: 0 }}><PracticeSubNav /></div>
        <div className="hdr">
          <h1 className="b" style={{ fontSize: 17 }}>Skills/Drills Tracker</h1>
          <div className="row gap2 wrapf">
            <select className="inp" value={season} onChange={(e) => setSeason(Number(e.target.value))}>
              {seasons.map((s) => <option key={s} value={s}>Season {seasonLabel(s)}</option>)}
            </select>
            <TeamSelect value={teamId} onChange={setTeamId} style={{ maxWidth: 180 }} />
            <button className="btn btn-ghost btn-sm" onClick={exportCsv}>Export CSV</button>
          </div>
        </div>
        <p className="muted xs" style={{ padding: "8px 16px 12px" }}>
          Every skill/drill {teamName(teamId) || "this team"} has been taught, reviewed, or drilled in Season {seasonLabel(season)}, and every date it happened. Future practices and rows marked Skipped aren't counted.
        </p>
      </div>

      <div className="card" style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              {sortTh("name", "Skill / Drill")}
              {sortTh("position", "Category")}
              {sortTh("taught", "Taught")}
              {sortTh("reviewed", "Reviewed")}
              {sortTh("drilled", "Drilled")}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((r) => (
              <tr key={(r.position || "") + "|" + r.name}>
                <td className="sb">{r.name}</td>
                <td className="muted xs">{r.position}</td>
                <td className="xs">{fmtCell(r.taught)}</td>
                <td className="xs">{fmtCell(r.reviewed)}</td>
                <td className="xs">{fmtCell(r.drilled)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="pad muted xs">No Teach, Review, or Drill rows logged for this team in this season yet.</div>
        )}
      </div>
    </div>
  );
}

function RichTextEditor({ value, onChange, onBlur, autoBullet, noList, autoFocus }) {
  const ref = useRef(null);
  const lastValue = useRef(null);
  const [active, setActive] = useState({});

  useEffect(() => {
    if (ref.current && value !== lastValue.current) {
      ref.current.innerHTML = value || "";
      lastValue.current = value;
    }
  }, [value]);

  useEffect(() => {
    // Force browsers to use <b>/<i>/<u>/<ul> tags instead of inline style spans,
    // so formatting state stays consistent across browsers.
    try { document.execCommand("styleWithCSS", false, false); } catch (err) { /* unsupported */ }
  }, []);

  function refreshActive() {
    try {
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        insertUnorderedList: document.queryCommandState("insertUnorderedList"),
      });
    } catch (err) { /* ignore */ }
  }

  function handleInput() {
    if (!ref.current) return;
    const html = ref.current.innerHTML;
    lastValue.current = html;
    onChange(html);
    refreshActive();
  }

  function exec(cmd) {
    if (ref.current) ref.current.focus();
    document.execCommand(cmd);
    handleInput();
  }

  function handleFocus() {
    refreshActive();
    // innerHTML (not innerText) — an already-seeded empty bullet
    // (<ul><li><br></li></ul>) has empty text but must not be re-toggled:
    // insertUnorderedList flips OFF a list it's already inside, and a
    // second focus firing for the same click (which does happen) would
    // otherwise immediately undo the bullet it just added.
    if (!autoBullet || !ref.current || ref.current.innerHTML.trim() !== "") return;
    // Deferred a tick so the browser finishes placing the caret from this
    // same focus (click/tab) before insertUnorderedList acts on the
    // selection — running it synchronously here can act on a stale range.
    setTimeout(() => {
      if (document.activeElement === ref.current && ref.current.innerHTML.trim() === "") {
        document.execCommand("insertUnorderedList");
        refreshActive();
      }
    }, 0);
  }

  function handlePaste(e) {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
    handleInput();
  }

  // Lets a progression read "Jog➜Shuffle Inside➜Skip" at the cursor instead
  // of typing the arrow character by hand each time.
  function insertArrow() {
    if (ref.current) ref.current.focus();
    document.execCommand("insertText", false, " ➜ ");
    handleInput();
  }

  const TOOLBAR = [
    { cmd: "bold", label: "B", title: "Bold" },
    { cmd: "italic", label: "I", title: "Italic" },
    { cmd: "underline", label: "U", title: "Underline" },
    ...(noList ? [] : [{ cmd: "insertUnorderedList", label: "•", title: "Bullet list" }]),
  ];

  useEffect(() => {
    if (autoFocus && ref.current) ref.current.focus();
  }, []);

  return (
    <div className="rte">
      <div className="rte-toolbar">
        {TOOLBAR.map((t) => (
          <button
            key={t.cmd}
            type="button"
            className={active[t.cmd] ? "rte-btn active" : "rte-btn"}
            title={t.title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec(t.cmd)}
          >
            {t.label}
          </button>
        ))}
        <button
          type="button"
          className="rte-btn"
          title="Insert arrow (➜)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={insertArrow}
        >
          ➜
        </button>
      </div>
      <div
        ref={ref}
        className="rte-content"
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onPaste={handlePaste}
        onKeyUp={refreshActive}
        onMouseUp={refreshActive}
        onFocus={handleFocus}
        onBlur={onBlur}
      />
    </div>
  );
}

/**
 * The Skill/Concept field on an unlinked row: a plain text input that
 * doubles as a search-the-playbook combobox. Typing filters a dropdown of
 * matching playbook items; picking one links the row to it (via the
 * onPick callback). Leaving free text and clicking away just saves it as
 * an ad-hoc, not-in-the-playbook skill, exactly as a plain text field
 * always has — there's no separate "add from playbook" step anymore.
 */
function SkillConceptField({ value, options, onChangeText, onPick, onBlur, autoFocus, onKeyDown }) {
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];
    return options
      .filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          o.position.toLowerCase().includes(q) ||
          (o.situation || "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [options, value]);

  return (
    <div style={{ position: "relative", maxWidth: 220, width: "100%" }}>
      <input
        className="inp prow-name no-print"
        style={{ width: "100%" }}
        placeholder="Skill / Concept"
        value={value}
        onChange={(e) => { onChangeText(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => { setOpen(false); onBlur(); }}
        autoFocus={autoFocus}
        onKeyDown={onKeyDown}
      />
      {/* Same print-pipeline quirk as the category <select> below — a live
          <input>'s text prints in native widget blue regardless of CSS. */}
      <span className="sb prow-name print-only">{value || "(untitled)"}</span>
      {open && filtered.length > 0 && (
        <div className="search-results" style={{ position: "absolute", top: "100%", left: 0, marginTop: 4, width: 260 }}>
          {filtered.map((o) => (
            // preventDefault on mousedown stops the input's blur (and the
            // ad-hoc save it triggers) from firing before the pick lands.
            <button key={o.id} className="search-result" onMouseDown={(e) => { e.preventDefault(); onPick(o.id); }}>
              <span className="sb xs" style={{ display: "block" }}>{o.name}</span>
              <span className="muted tiny">{[o.position, o.situation].filter(Boolean).join(" › ")}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function letterFor(i) { return String.fromCharCode(65 + i); }
function generateRotation(n) {
  const rounds = [];
  for (let shift = 1; shift <= n - 1; shift++) {
    const round = [];
    for (let i = 0; i < n; i++) round.push(`${letterFor(i)} - ${letterFor((i + shift) % n)}`);
    rounds.push(round);
  }
  return rounds;
}
function RotationTable({ size }) {
  const rounds = generateRotation(size);
  return (
    <div className="ib">
      <div className="ibhdr" style={{ padding: "3px 10px" }}><span className="sb tiny">Groups of {size}</span></div>
      <table>
        <tbody>
          {rounds.map((round, i) => (
            <tr key={i}>{round.map((pair, j) => <td key={j} className="tiny" style={{ padding: "2px 10px" }}>{pair}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function GroupRotation() {
  return (
    <div className="card">
      <div className="hdr" style={{ padding: "6px 12px" }}><h2 className="sb" style={{ fontSize: 13 }}>Live Groups</h2></div>
      <div className="pad" style={{ padding: 8 }}>
        <div className="grid g2" style={{ gap: 8 }}>
          <RotationTable size={3} />
          <RotationTable size={4} />
        </div>
      </div>
    </div>
  );
}

/**
 * The calendar's practice event, one layer above the plan itself. Adding a
 * practice to a day creates the event; the plan is nested inside it, so the
 * calendar stays a schedule and the editor stays the planning surface.
 */
function PracticeDayPage({ practiceId }) {
  const { state, api, go } = useApp();
  const teamName = useTeamName();
  const [editingWhere, setEditingWhere] = useState(false);
  const practice = state.practices.find((p) => p.id === practiceId);

  if (!practice) {
    return (
      <div className="card pad">
        <p className="sb">That practice is gone.</p>
        <button className="link xs" onClick={() => go("dashboard")}>← Back to Command Center</button>
      </div>
    );
  }

  const totalMinutes = practice.rows.reduce((sum, r) => sum + (r.durationMin || 0), 0);
  const windowMinutes = clockDuration(practice.startTime, practice.endTime);

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card pad">
        <div className="row between wrapf">
          <div>
            <div className="row gap2 wrapf">
              <button className="link xs" onClick={() => go("dashboard")}>← Command Center</button>
              <span className="b" style={{ fontSize: 17 }}>Practice{practice.practiceNumber ? ` #${practice.practiceNumber}` : ""}</span>
              {practice.reconciledAt ? <Pill label="Locked In" tone="emerald" icon={<LockIcon />} /> : <Pill label="Building the Plan" tone="slate" icon={<PencilIcon />} />}
            </div>
            <p className="muted xs" style={{ marginTop: 4 }}>
              {[
                teamName(practice.teamId),
                fmtLong(practice.date),
                practice.startTime
                  ? `${practice.startTime}${practice.endTime ? `–${practice.endTime}` : ""}${windowMinutes != null ? ` (${windowMinutes} min)` : ""}`
                  : "No time set",
                practice.location,
              ].filter(Boolean).join(" · ")}
            </p>
            {practice.address && <p className="muted xs" style={{ marginTop: 2 }}>{practice.address}</p>}
            {!practice.reconciledAt && !editingWhere && (
              <button className="link xs" style={{ marginTop: 4 }} onClick={() => setEditingWhere(true)}>Edit details</button>
            )}
          </div>
          {!practice.reconciledAt && (
            <DeletePracticeButton practiceId={practice.id} label="Delete Practice" onDeleted={() => go("dashboard")} />
          )}
        </div>

        {/*
          Rolled up once the practice has its details — the summary line above
          carries them. Opens as a full editor rather than location-only, and
          stays open while a new practice is still missing the basics.
        */}
        {!practice.reconciledAt && (editingWhere || !(practice.startTime || practice.location)) && (
          <div style={{ marginTop: 12 }}>
            <div className="grid g4">
              <Field label="Team">
                <TeamSelect value={practice.teamId} onChange={(id) => api.movePracticeToTeam(practice.id, id)} />
              </Field>
              <Field label="Practice #">
                <input
                  key={`n${practice.practiceNumber}`}
                  className="inp"
                  placeholder="Practice #"
                  defaultValue={practice.practiceNumber != null ? String(practice.practiceNumber) : ""}
                  onBlur={(e) => {
                    const n = Number(e.target.value);
                    api.updatePracticeHeader(practice.id, { practiceNumber: e.target.value.trim() && !Number.isNaN(n) ? n : null });
                  }}
                />
              </Field>
              <Field label="Date">
                <input
                  type="date"
                  className="inp"
                  defaultValue={practice.date}
                  onBlur={(e) => e.target.value && api.updatePracticeHeader(practice.id, { date: e.target.value })}
                />
              </Field>
              <Field label="Start Time">
                <input
                  className="inp"
                  placeholder="Start time (6:00 PM)"
                  defaultValue={practice.startTime || ""}
                  onBlur={(e) => api.updatePracticeHeader(practice.id, { startTime: e.target.value.trim() })}
                />
              </Field>
              <Field label="End Time">
                <input
                  className="inp"
                  placeholder="End time (7:30 PM)"
                  defaultValue={practice.endTime || ""}
                  onBlur={(e) => api.updatePracticeHeader(practice.id, { endTime: e.target.value.trim() })}
                />
              </Field>
              <Field label="Location">
                <input
                  className="inp"
                  placeholder="Location"
                  defaultValue={practice.location || ""}
                  onBlur={(e) => api.updatePracticeHeader(practice.id, { location: e.target.value.trim() || null })}
                />
              </Field>
              <Field label="Address">
                <input
                  className="inp"
                  placeholder="Street address"
                  defaultValue={practice.address || ""}
                  onBlur={(e) => api.updatePracticeHeader(practice.id, { address: e.target.value.trim() || null })}
                />
              </Field>
            </div>
            {editingWhere && (
              <div className="row gap2" style={{ marginTop: 10 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingWhere(false)}>Done</button>
                <span className="muted xs">Changing the date can put this team's numbering out of order — Settings › Teams has a renumber.</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Practice Plan</h2></div>
        <div className="pad row between wrapf">
          <span className="muted xs">
            {practice.rows.length === 0
              ? "No rows planned yet."
              : `${practice.rows.length} rows · ${totalMinutes} min on the mat`}
          </span>
          <button className="btn btn-g btn-sm" onClick={() => go("practice", "detail", practice.id)}>
            {practice.rows.length === 0 ? "Build the Plan →" : "Open Practice Plan →"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PracticeEditor({ practiceId }) {
  const { state, api, go } = useApp();
  const teamName = useTeamName();
  const practice = state.practices.find((p) => p.id === practiceId);
  const byId = useMemo(() => new Map(state.syllabus.map((i) => [i.id, i])), [state.syllabus]);

  const [startTime, setStartTime] = useState(practice ? practice.startTime : "");
  const [endTime, setEndTime] = useState(practice ? practice.endTime : "");
  const [practiceNumber, setPracticeNumber] = useState(practice && practice.practiceNumber != null ? String(practice.practiceNumber) : "");
  const [dayNotes, setDayNotes] = useState(practice ? practice.dayNotes || "" : "");
  const dayNotesRef = useAutoGrow(dayNotes);
  const [duplicating, setDuplicating] = useState(false);
  const [dupDate, setDupDate] = useState(() => {
    if (!practice) return todayStr();
    const d = parseDateOnly(practice.date);
    d.setDate(d.getDate() + 7);
    return dateKey(d);
  });

  if (!practice) {
    return (
      <div className="card pad">
        <p className="sb">That practice plan is gone.</p>
        <button className="link xs" onClick={() => go("practice")}>← Back to plans</button>
      </div>
    );
  }

  const editable = !practice.reconciledAt;
  const sortedRows = [...practice.rows].sort((a, b) => a.order - b.order);
  const totalMinutes = sortedRows.reduce((sum, r) => sum + (r.durationMin || 0), 0);
  const windowMinutes = clockDuration(practice.startTime, practice.endTime);

  const leafOptions = [...state.syllabus]
    .filter((l) => !l.retired)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((l) => ({ id: l.id, name: l.name, situation: l.situation, position: l.position }));

  function saveHeader() {
    api.updatePracticeHeader(practice.id, {
      startTime, endTime,
      practiceNumber: practiceNumber ? Number(practiceNumber) : null,
      dayNotes,
    });
  }

  function exportCsv() {
    const rows = [["#", "Category", "Minutes", "Concept/Skill", "Position", "Cues", "Teaching Notes", "Outcome"]];
    sortedRows.forEach((r, i) => {
      const item = r.syllabusItemId ? byId.get(r.syllabusItemId) : null;
      rows.push([
        i + 1,
        CATEGORY_LABEL[r.category],
        r.durationMin,
        item ? item.name : r.adHocLabel || "",
        item ? [item.position, item.situation].filter(Boolean).join(" > ") : "",
        item ? item.cues.map((c) => stripHtml(c.text)).join(" | ") : "",
        stripHtml(r.teachingCues),
        (r.outcomes || []).map((o) => OUTCOME_LABEL[o]).join(" | "),
      ]);
    });
    download(`practice-${practice.date}.csv`, toCsv(rows));
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card pad">
        <div className="row between wrapf">
          <div className="row gap2 wrapf">
            <button className="link xs" onClick={() => go("practice")}>← Plans</button>
            <span className="b" style={{ fontSize: 17 }}>{fmtLong(practice.date)}</span>
            {practice.reconciledAt ? <Pill label="Locked In" tone="emerald" icon={<LockIcon />} /> : <Pill label="Building the Plan" tone="slate" icon={<PencilIcon />} />}
          </div>
          <div className="row gap2 wrapf">
            <button className="btn btn-ghost btn-sm" onClick={() => setDuplicating((v) => !v)}>Duplicate</button>
            <button className="btn btn-ghost btn-sm" onClick={exportCsv}>Export CSV</button>
            {practice.rows.some((r) => !r.syllabusItemId && r.adHocLabel && r.adHocLabel.trim()) && (
              <button className="btn btn-ghost btn-sm" onClick={() => api.resolveAllAdHocToPlaybook(practice.id)}>
                Add All to Playbook
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print / Save as PDF</button>
            {editable ? (
              <>
                <DeletePracticeButton practiceId={practice.id} onDeleted={() => go("practice")} />
                <ConfirmButton
                  label="Reconcile Practice"
                  className="btn btn-o btn-sm"
                  confirmLabel="Reconcile"
                  message="Move to the archive as read-only?"
                  onConfirm={() => api.reconcilePractice(practice.id)}
                />
              </>
            ) : (
              <button className="btn btn-ghost btn-sm" onClick={() => api.reopenPractice(practice.id)}>Reopen for Editing</button>
            )}
          </div>
        </div>

        {duplicating && (
          <div className="row gap2 wrapf" style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--line)" }}>
            <span className="muted xs">Copy this plan's rows onto a new date:</span>
            <input type="date" className="inp" style={{ maxWidth: 160 }} value={dupDate} onChange={(e) => setDupDate(e.target.value)} />
            <button
              className="btn btn-g btn-sm"
              disabled={!dupDate}
              onClick={() => {
                const newId = api.duplicatePractice(practice.id, dupDate);
                setDuplicating(false);
                go("practice", "detail", newId);
              }}
            >
              Duplicate
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setDuplicating(false)}>Cancel</button>
          </div>
        )}

        <div className="thead" style={{ marginTop: 12 }}>
          <div>
            <span className="seclbl">Team</span>
            {editable ? (
              <>
                <span className="no-print">
                  <TeamSelect
                    value={practice.teamId}
                    onChange={(id) => api.movePracticeToTeam(practice.id, id)}
                  />
                </span>
                {/* A live <select>/<input>'s own text prints in Chromium's
                    native widget blue regardless of CSS — this plain-text
                    twin is what actually prints. */}
                <p className="xs print-only">{teamName(practice.teamId) || <span className="muted">—</span>}</p>
              </>
            ) : (
              <p className="xs">{teamName(practice.teamId) || <span className="muted">—</span>}</p>
            )}
          </div>
          <div>
            <span className="seclbl">Practice #</span>
            {editable ? (
              <>
                <input className="inp no-print" placeholder="Practice #" value={practiceNumber} onChange={(e) => setPracticeNumber(e.target.value)} onBlur={saveHeader} />
                <p className="xs print-only">{practiceNumber || <span className="muted">—</span>}</p>
              </>
            ) : (
              <p className="xs">{practice.practiceNumber != null ? practice.practiceNumber : <span className="muted">—</span>}</p>
            )}
          </div>
          <div>
            <span className="seclbl">Start Time</span>
            {editable ? (
              <>
                <input className="inp no-print" placeholder="Start time (6:00 PM)" value={startTime} onChange={(e) => setStartTime(e.target.value)} onBlur={saveHeader} />
                <p className="xs print-only">{startTime || <span className="muted">—</span>}</p>
              </>
            ) : (
              <p className="xs">{practice.startTime || <span className="muted">—</span>}</p>
            )}
          </div>
          <div>
            <span className="seclbl">End Time</span>
            {editable ? (
              <>
                <input className="inp no-print" placeholder="End time (7:30 PM)" value={endTime} onChange={(e) => setEndTime(e.target.value)} onBlur={saveHeader} />
                <p className="xs print-only">{endTime || <span className="muted">—</span>}</p>
              </>
            ) : (
              <p className="xs">{practice.endTime || <span className="muted">—</span>}</p>
            )}
          </div>
          <div>
            <span className="seclbl no-colon">Cascading Messages</span>
          </div>
          <div>
            <span className="seclbl">Duration</span>
            {/* No .xs while editable — the other fields are showing as .inp inputs then (15px,
                matching the .mp base size), and .xs (13px) reads small next to them. Once
                reconciled they're all plain .xs text again, Duration included. */}
            <p className={editable ? undefined : "xs"}>
              {windowMinutes != null ? `${windowMinutes} min` : `${totalMinutes} min planned`}
              {windowMinutes != null && windowMinutes !== totalMinutes && (
                <span className="muted"> · {totalMinutes} min planned on the mat</span>
              )}
            </p>
          </div>
          <div className="thead-wide" style={{ textAlign: "left" }}>
            {editable ? (
              <textarea ref={dayNotesRef} className="inp" value={dayNotes} onChange={(e) => setDayNotes(e.target.value)} onBlur={saveHeader} />
            ) : practice.dayNotes ? (
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {practice.dayNotes.split("\n").filter((line) => line.trim()).map((line, i) => (
                  <li key={i} className="xs">{line}</li>
                ))}
              </ul>
            ) : (
              <p className="xs muted">No messages.</p>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ padding: "6px 12px 0", justifyContent: "flex-end" }}>
          <span className="muted xs">{totalMinutes} min total</span>
        </div>
        <div className="pflow-head-row">
          <span>Category</span>
          <span>Skill / Concept</span>
          <span>Teaching Cues / Progression</span>
          <span style={{ textAlign: "right" }}>Duration</span>
        </div>
        <div className="divide">
          {sortedRows.map((row, i) => (
            <RowItem
              key={row.id}
              practiceId={practice.id}
              row={row}
              item={row.syllabusItemId ? byId.get(row.syllabusItemId) : null}
              editable={editable}
              isFirst={i === 0}
              isLast={i === sortedRows.length - 1}
              leafOptions={leafOptions}
            />
          ))}
          {sortedRows.length === 0 && <div className="pad muted xs">Build the practice below.</div>}
        </div>

        {editable && (
          <div className="pad row gap2 wrapf no-print">
            {CATEGORIES.map((c) => (
              <button key={c} className="btn btn-ghost btn-sm" onClick={() => api.addRow(practice.id, c)}>
                + {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
        )}
      </div>

      <GroupRotation />
      <PrintFooter />
    </div>
  );
}

function RowItem({ practiceId, row, item, editable, isFirst, isLast, leafOptions }) {
  const { state, api } = useApp();
  const [category, setCategory] = useState(row.category);
  const [durationMin, setDurationMin] = useState(row.durationMin);
  const [adHocLabel, setAdHocLabel] = useState(row.adHocLabel || "");
  const [teachingCues, setTeachingCues] = useState(row.teachingCues || "");

  function save(overrides) {
    const o = overrides || {};
    api.updateRow(practiceId, row.id, {
      category: o.category || category,
      durationMin: Number(durationMin) || 0,
      adHocLabel,
      teachingCues,
    });
  }

  // A typed-not-picked Skill/Concept, once the coach moves on, is folded
  // into the Playbook automatically instead of staying a one-off label —
  // see resolveAdHocToPlaybook. An empty field has nothing to fold in, so
  // it just falls back to the normal save.
  function blurSkillConcept() {
    const label = adHocLabel.trim();
    if (!label) { save(); return; }
    api.resolveAdHocToPlaybook(practiceId, row.id, {
      category, durationMin: Number(durationMin) || 0, outcomes: row.outcomes, label, teachingCues,
    });
    setAdHocLabel("");
  }

  // "Fix" mode: corrects which skill/concept a row points at — works on
  // locked (reconciled) practices too, since it's a naming correction rather
  // than a change to the plan. Picking from the dropdown relinks the row;
  // typing a new name links to (or creates) a Playbook item of that name,
  // the same way a typed label does while building a plan. Enter saves,
  // Escape cancels.
  const currentName = item ? item.name : (row.adHocLabel || "");
  const [fixing, setFixing] = useState(false);
  const [fixLabel, setFixLabel] = useState("");
  const fixCancelled = useRef(false);

  function startFix() {
    fixCancelled.current = false;
    setFixLabel(currentName);
    setFixing(true);
  }
  function commitFix() {
    setFixing(false);
    if (fixCancelled.current) return;
    const label = fixLabel.trim();
    if (!label || label === currentName.trim()) return;
    api.resolveAdHocToPlaybook(practiceId, row.id, {
      category: row.category, durationMin: row.durationMin, outcomes: row.outcomes,
      label, teachingCues: row.teachingCues || "",
    });
  }

  function toggleOutcome(o) {
    const current = row.outcomes || [];
    const next = current.includes(o) ? current.filter((x) => x !== o) : [...current, o];
    api.updateRow(practiceId, row.id, { outcomes: next });
  }

  return (
    <div className="pad prow">
      <div className="prow-grid">
        {editable ? (
          <>
            <select
              className="inp no-print"
              value={category}
              onChange={(e) => { setCategory(e.target.value); save({ category: e.target.value }); }}
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </select>
            {/* Chromium's print-to-PDF pipeline paints a <select>'s own text
                in a native platform blue no matter what CSS says — this
                plain-text twin is what actually prints. */}
            <span className="print-only">{CATEGORY_LABEL[category]}</span>
          </>
        ) : (
          <Pill label={CATEGORY_LABEL[category]} tone={CATEGORY_TONE[category]} />
        )}

        <div>
          {fixing ? (
            <div className="no-print">
              <SkillConceptField
                value={fixLabel}
                options={leafOptions}
                onChangeText={setFixLabel}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); }
                  if (e.key === "Escape") { fixCancelled.current = true; e.currentTarget.blur(); }
                }}
                onPick={(id) => {
                  fixCancelled.current = true; // the pick is the save; skip the blur's typed-name save
                  if (!item || item.id !== id) api.setRowSyllabusItem(practiceId, row.id, id);
                  setFixing(false);
                }}
                onBlur={commitFix}
              />
              <span className="muted tiny" style={{ display: "block", marginTop: 2 }}>
                Pick a Playbook skill or type a name · Enter to save · Esc to cancel
              </span>
            </div>
          ) : item ? (
            <>
              <span className="sb prow-name">{item.name}</span>
              <button type="button" className="btn btn-ghost btn-sm iconbtn no-print fixbtn" title="Change skill / concept" aria-label="Change skill / concept" onClick={startFix}><PencilIcon /></button>
              <span className="muted tiny no-print" style={{ display: "block" }}>
                {[item.position, item.situation].filter(Boolean).join(" › ")}
              </span>
            </>
          ) : editable ? (
            <>
              <SkillConceptField
                value={adHocLabel}
                options={leafOptions}
                onChangeText={setAdHocLabel}
                onPick={(id) => {
                  api.setRowSyllabusItem(practiceId, row.id, id);
                  setAdHocLabel("");
                  if (!teachingCues) {
                    const picked = state.syllabus.find((i) => i.id === id);
                    if (picked) setTeachingCues(cuesToHtml(picked.cues));
                  }
                }}
                onBlur={blurSkillConcept}
              />
              {adHocLabel.trim() && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm no-print"
                  style={{ marginTop: 4 }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={blurSkillConcept}
                >
                  + Add to Playbook
                </button>
              )}
            </>
          ) : (
            <>
              <span className="sb prow-name">{adHocLabel || "(untitled)"}</span>
              <button type="button" className="btn btn-ghost btn-sm iconbtn no-print fixbtn" title="Change skill / concept" aria-label="Change skill / concept" onClick={startFix}><PencilIcon /></button>
            </>
          )}
        </div>

        <div>
          {editable ? (
            <RichTextEditor value={teachingCues} onChange={setTeachingCues} onBlur={() => save()} autoBullet />
          ) : teachingCues ? (
            <div className="xs rte-readonly" dangerouslySetInnerHTML={{ __html: teachingCues }} />
          ) : (
            <p className="xs muted">—</p>
          )}
        </div>

        <div className="prow-dur">
          {editable ? (
            <>
              <input type="number" className="inp no-print" value={durationMin} onChange={(e) => setDurationMin(e.target.value)} onBlur={() => save()} />
              <span className="muted xs no-print"> min</span>
              <span className="print-only">{durationMin} <span className="muted">min</span></span>
            </>
          ) : (
            <span className="sb xs">{durationMin} <span className="muted">min</span></span>
          )}
        </div>
      </div>

      <div className="row between wrapf gap2 no-print" style={{ marginTop: 6 }}>
        <div className="row gap2 wrapf">
        {OUTCOMES.map((o) => (
          <button
            key={o}
            disabled={!editable}
            onClick={() => toggleOutcome(o)}
            style={{ border: "none", background: "none", padding: 0, cursor: editable ? "pointer" : "default" }}
          >
            <span
              className="pill"
              style={{
                opacity: (row.outcomes || []).includes(o) ? 1 : 0.35,
                background: `var(--tone-${OUTCOME_TONE[o]}-bg)`,
                color: `var(--tone-${OUTCOME_TONE[o]}-color)`,
                borderColor: `var(--tone-${OUTCOME_TONE[o]}-border)`,
              }}
            >
              {OUTCOME_LABEL[o]}
            </span>
          </button>
        ))}
        </div>
        {editable && (
          <div className="row gap2">
            <button className="btn btn-ghost btn-sm iconbtn" disabled={isFirst} title="Move up" aria-label="Move up" onClick={() => api.moveRow(practiceId, row.id, "up")}>↑</button>
            <button className="btn btn-ghost btn-sm iconbtn" disabled={isLast} title="Move down" aria-label="Move down" onClick={() => api.moveRow(practiceId, row.id, "down")}>↓</button>
            <button className="btn btn-ghost btn-sm iconbtn" onClick={() => api.deleteRow(practiceId, row.id)}>Remove</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================== COMPETITION ============================== */

/** A single dual's own outcome — used both for its own pill on its DualCard
 * and folded into dualsRecordFor for the competition header's summary. */
function dualOutcome(dual) {
  if (dual.teamScore == null || dual.oppScore == null) return null;
  if (dual.teamScore > dual.oppScore) return { label: "Win", tone: "emerald" };
  if (dual.teamScore < dual.oppScore) return { label: "Loss", tone: "red" };
  return { label: "Tie", tone: "slate" };
}

/** The whole event's dual record — "2-1", say, for a tri-meet — counting
 * only duals with both scores entered. Null once none of them do yet. */
function dualsRecordFor(competition) {
  let w = 0, l = 0, t = 0;
  for (const d of competition.duals || []) {
    const o = dualOutcome(d);
    if (!o) continue;
    if (o.label === "Win") w++;
    else if (o.label === "Loss") l++;
    else t++;
  }
  if (w + l + t === 0) return null;
  return { w, l, t, label: t ? `${w}-${l}-${t}` : `${w}-${l}`, tone: w >= l ? "emerald" : "red" };
}

/** Every competition in one season (Sept 1–Aug 31, keyed by seasonKey),
 * optionally narrowed to one team — falsy teamId means every team, the
 * same "no filter" convention as onRosterOf/weightClassesForTeams. */
function seasonCompetitions(state, season, teamId) {
  return state.competitions.filter((c) => seasonKey(c.date) === season && (!teamId || c.teamId === teamId));
}

/** Same accounting as dualsRecordFor, pooled across every dual in every
 * DUAL competition passed in instead of just one event's duals. */
function seasonDualRecord(competitions) {
  let w = 0, l = 0, t = 0;
  for (const c of competitions) {
    if (c.type !== "DUAL") continue;
    for (const d of c.duals || []) {
      const o = dualOutcome(d);
      if (!o) continue;
      if (o.label === "Win") w++;
      else if (o.label === "Loss") l++;
      else t++;
    }
  }
  if (w + l + t === 0) return null;
  return { w, l, t, label: t ? `${w}-${l}-${t}` : `${w}-${l}`, tone: w >= l ? "emerald" : "red" };
}

function seasonTournamentPlacements(competitions) {
  return competitions
    .filter((c) => c.type === "TOURNAMENT")
    .map((c) => ({ competitionId: c.id, name: c.name, date: c.date, placement: c.teamPlacement, teamScore: c.teamScore }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Per-wrestler win/loss across the season, pooling dual bouts (by
 * homeWrestler, exhibitions excluded — they don't count toward a record
 * any more than they count toward a dual's team score) with tournament
 * weight-class results (by their own wrestler field). Matching is by
 * name text, same as a bout's homeWrestler always has been — both fields
 * share the "dual-roster-names"-style datalist so a coach picking from
 * the roster gets consistent spelling across duals and tournaments. */
function seasonIndividualRecords(competitions) {
  const byName = new Map();
  const bucket = (name) => {
    const key = name.trim();
    if (!key) return null;
    if (!byName.has(key)) byName.set(key, { name: key, dualW: 0, dualL: 0, tourneyW: 0, tourneyL: 0, placements: [] });
    return byName.get(key);
  };
  for (const c of competitions) {
    if (c.type === "DUAL") {
      for (const d of c.duals || []) {
        for (const b of d.bouts || []) {
          if (!b.homeWrestler || !b.result) continue;
          const rec = bucket(b.homeWrestler);
          if (!rec) continue;
          if (b.result === "W") rec.dualW++;
          else rec.dualL++;
        }
      }
    } else if (c.type === "TOURNAMENT") {
      for (const r of c.results || []) {
        if (!r.wrestler) continue;
        const rec = bucket(r.wrestler);
        if (!rec) continue;
        rec.tourneyW += r.wins || 0;
        rec.tourneyL += r.losses || 0;
        if (r.placement) rec.placements.push({ competitionId: c.id, name: c.name, date: c.date, weightClass: r.weightClass, placement: r.placement });
      }
    }
  }
  return Array.from(byName.values())
    .map((r) => ({ ...r, w: r.dualW + r.tourneyW, l: r.dualL + r.tourneyL }))
    .sort((a, b) => b.w - a.w || a.name.localeCompare(b.name));
}

function CompetitionDetail({ competitionId }) {
  const { state, api, go } = useApp();
  const teamName = useTeamName();
  const competition = state.competitions.find((c) => c.id === competitionId);
  const [editingHeader, setEditingHeader] = useState(false);
  const [name, setName] = useState(competition ? competition.name : "");
  const [type, setType] = useState(competition ? competition.type : "DUAL");
  const [startTime, setStartTime] = useState(competition ? competition.startTime || "" : "");
  const [location, setLocation] = useState(competition ? competition.location || "" : "");
  const [address, setAddress] = useState(competition ? competition.address || "" : "");
  const [notes, setNotes] = useState(competition ? competition.notes || "" : "");

  if (!competition) {
    return (
      <div className="card pad">
        <p className="sb">That competition is gone.</p>
        <button className="link xs" onClick={() => go("dashboard")}>← Back to Command Center</button>
      </div>
    );
  }

  const active = state.wrestlers
    .filter((w) => w.active && onRosterOf(w, competition.teamId))
    .sort((a, b) => a.order - b.order);
  const sheet = state.weighInSheets.find((s) => s.competitionId === competition.id);
  const weighInFor = (wid) => competition.weighIns.find((w) => w.wrestlerId === wid) || { weight: null, weightClass: null, notes: null };

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card pad">
        {!editingHeader ? (
          <div className="row between wrapf">
            <div>
              <div className="row gap2 wrapf">
                <button className="link xs" onClick={() => go("dashboard")}>← Command Center</button>
                <span className="b" style={{ fontSize: 17 }}>{competition.name}</span>
                <Pill label={competition.type === "DUAL" ? "Dual Meet" : "Tournament"} tone="orange" />
                {competition.type === "DUAL"
                  ? dualsRecordFor(competition) && (
                      <Pill label={`Duals ${dualsRecordFor(competition).label}`} tone={dualsRecordFor(competition).tone} />
                    )
                  : competition.teamPlacement && <Pill label={`Place: ${competition.teamPlacement}`} tone="slate" />}
              </div>
              <p className="muted xs" style={{ marginTop: 4 }}>
                {[
                  teamName(competition.teamId),
                  fmtLong(competition.date),
                  competition.startTime,
                  competition.location,
                ].filter(Boolean).join(" · ")}
              </p>
              {competition.address && (
                <p className="muted xs" style={{ marginTop: 2 }}>{competition.address}</p>
              )}
            </div>
            <div className="row gap2 wrapf">
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingHeader(true)}>Edit</button>
              <DeleteCompetitionButton
                competitionId={competition.id}
                label="Delete Competition"
                onDeleted={() => go("dashboard")}
              />
            </div>
          </div>
        ) : (
          <div className="grid g2">
            <Field label="Team">
              <TeamSelect value={competition.teamId} onChange={(id) => api.updateCompetition(competition.id, { teamId: id })} />
            </Field>
            <Field label="Event Name">
              <input
                className="inp" placeholder="Event name" value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => api.updateCompetition(competition.id, { name })}
              />
            </Field>
            <Field label="Event Type">
              <select
                className="inp" value={type}
                onChange={(e) => { setType(e.target.value); api.updateCompetition(competition.id, { type: e.target.value }); }}
              >
                <option value="DUAL">Dual Meet</option>
                <option value="TOURNAMENT">Tournament</option>
              </select>
            </Field>
            <Field label="Time">
              <input
                className="inp" placeholder="Time (9:00 AM)" value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                onBlur={() => api.updateCompetition(competition.id, { startTime })}
              />
            </Field>
            <Field label="Location">
              <input
                className="inp" placeholder="Location" value={location}
                onChange={(e) => setLocation(e.target.value)}
                onBlur={() => api.updateCompetition(competition.id, { location: location || null })}
              />
            </Field>
            <Field label="Address">
              <input
                className="inp" placeholder="Street address" value={address}
                onChange={(e) => setAddress(e.target.value)}
                onBlur={() => api.updateCompetition(competition.id, { address: address || null })}
              />
            </Field>
            <Field label="Notes">
              <input
                className="inp" placeholder="Notes" value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={() => api.updateCompetition(competition.id, { notes: notes || null })}
              />
            </Field>
            <div className="row gap2">
              <button className="btn btn-g btn-sm" onClick={() => setEditingHeader(false)}>Done</button>
            </div>
          </div>
        )}
      </div>

      {competition.type === "DUAL" ? (
        <DualsSection competition={competition} />
      ) : (
        <TournamentResultsSection competition={competition} />
      )}

      <div className="card">
        <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Weigh-In Sheet</h2></div>
        <div className="pad row between wrapf">
          <span className="muted xs">
            {sheet
              ? `${sheetCount(sheet)} on the sheet${sheet.archivedAt ? " · archived" : ""}`
              : "No weigh-in sheet for this competition yet."}
          </span>
          {sheet ? (
            <button className="btn btn-g btn-sm" onClick={() => go("weighin", "detail", sheet.id)}>Open Weigh-In Sheet →</button>
          ) : (
            <button
              className="btn btn-g btn-sm"
              onClick={() => go("weighin", "detail", api.createWeighInSheet({
                date: competition.date,
                event: competition.name,
                homeTeam: teamName(competition.teamId) || state.program.name,
                visitorTeam: competition.type === "DUAL" ? competition.name : "",
                teamId: competition.teamId,
                competitionId: competition.id,
              }))}
            >
              + Weigh-In Sheet
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Weigh-Ins</h2></div>
        <div className="divide">
          {active.map((w) => (
            <CompetitionWeighInRow key={w.id} competitionId={competition.id} wrestler={w} weighIn={weighInFor(w.id)} />
          ))}
          {active.length === 0 && (
            <div className="pad muted xs">No active wrestlers on the squad yet — add them on the Squad page.</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================== DUAL MEET RESULTS ============================== */

function DualsSection({ competition }) {
  const { state, api } = useApp();
  const duals = competition.duals || [];
  const rosterNames = state.wrestlers.filter((w) => w.active && onRosterOf(w, competition.teamId)).sort((a, b) => a.order - b.order);

  return (
    <div className="grid" style={{ gap: 12 }}>
      <datalist id="dual-roster-names">{rosterNames.map((r) => <option key={r.id} value={r.name} />)}</datalist>
      {duals.map((d) => <DualCard key={d.id} competitionId={competition.id} dual={d} />)}
      <div className="card pad">
        <button className="btn btn-g btn-sm" onClick={() => api.addDual(competition.id)}>+ Add Dual</button>
        {duals.length === 0 && (
          <p className="muted xs" style={{ marginTop: 8 }}>
            No duals recorded yet — add one for each opponent faced at this event (more than one for a tri- or quad-meet).
            Fill in the wrestler match-ups ahead of time as a line-up sheet, then come back and add results after.
          </p>
        )}
      </div>
    </div>
  );
}

function DualCard({ competitionId, dual }) {
  const { api, state, showUndoToast } = useApp();
  const [open, setOpen] = useState(false);
  const [opponent, setOpponent] = useState(dual.opponent || "");
  const [teamScore, setTeamScore] = useState(dual.teamScore != null ? String(dual.teamScore) : "");
  const [oppScore, setOppScore] = useState(dual.oppScore != null ? String(dual.oppScore) : "");
  const [resultNote, setResultNote] = useState(dual.resultNote || "");
  const outcome = dualOutcome(dual);

  function save(patch) {
    api.updateDual(competitionId, dual.id, patch);
  }

  return (
    <div className="card">
      <div className="hdr click" onClick={() => setOpen((v) => !v)}>
        <span className="row gap2 wrapf">
          <h2 className="sb" style={{ fontSize: 15 }}>{dual.opponent || "New Dual"}</h2>
          {outcome && <Pill label={`${outcome.label} ${dual.teamScore}–${dual.oppScore}`} tone={outcome.tone} />}
        </span>
        <button className="btn btn-ghost btn-sm iconbtn" onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}>
          {open ? "▲" : "▼"}
        </button>
      </div>
      <div className="pad row gap2 wrapf">
        <Field label="Opponent">
          <input className="inp" style={{ maxWidth: 200 }} value={opponent} onChange={(e) => setOpponent(e.target.value)} onBlur={() => save({ opponent: opponent.trim() || null })} />
        </Field>
        <Field label="Your Score">
          <input className="inp numsm" value={teamScore} onChange={(e) => setTeamScore(e.target.value)} onBlur={() => save({ teamScore: teamScore.trim() ? Number(teamScore) : null })} />
        </Field>
        <Field label="Opponent Score">
          <input className="inp numsm" value={oppScore} onChange={(e) => setOppScore(e.target.value)} onBlur={() => save({ oppScore: oppScore.trim() ? Number(oppScore) : null })} />
        </Field>
        <Field label="Notes" style={{ flex: 1, minWidth: 180 }}>
          <input className="inp" placeholder="Placement, standout performances, etc." value={resultNote} onChange={(e) => setResultNote(e.target.value)} onBlur={() => save({ resultNote: resultNote.trim() || null })} />
        </Field>
        <ConfirmButton
          label="Delete Dual"
          confirmLabel="Delete"
          message="Delete this dual and its weight-class results?"
          onConfirm={() => {
            const snapshot = state;
            api.deleteDual(competitionId, dual.id);
            showUndoToast("Dual removed", snapshot);
          }}
        />
      </div>

      {open && (
        <>
          <div className="pad" style={{ paddingTop: 0, maxWidth: 320 }}>
            <Field label="Weight Classes">
              <WeightClassesPicker value={dual.weightClasses} onChange={(next) => api.updateDualWeightClasses(competitionId, dual.id, next)} />
            </Field>
          </div>

          <div className="divide">
            {dual.bouts.map((b) => <BoutRow key={b.id} competitionId={competitionId} dualId={dual.id} bout={b} />)}
            {dual.bouts.length === 0 && <div className="pad muted xs">No weight classes set yet.</div>}
          </div>

          <div className="pad" style={{ borderTop: "1px solid var(--line)" }}>
            <div className="seclbl" style={{ marginBottom: 8 }}>Exhibitions</div>
            <div className="divide">
              {dual.exhibitions.map((e) => <ExhibitionRow key={e.id} competitionId={competitionId} dualId={dual.id} exhibition={e} />)}
              {dual.exhibitions.length === 0 && <div className="muted xs" style={{ marginBottom: 8 }}>No exhibition matches recorded.</div>}
            </div>
            <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => api.addExhibition(competitionId, dual.id)}>
              + Add Exhibition
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ResultSelect({ value, onChange }) {
  return (
    <select className="inp numsm" value={value || ""} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">—</option>
      <option value="W">Win</option>
      <option value="L">Loss</option>
    </select>
  );
}

function WinTypeSelect({ value, onChange, disabled }) {
  return (
    <select className="inp numsm" value={value || ""} onChange={(e) => onChange(e.target.value || null)} disabled={disabled}>
      <option value="">Type</option>
      {WIN_TYPES.map((t) => <option key={t} value={t}>{WIN_TYPE_LABEL[t]}</option>)}
    </select>
  );
}

function BoutRow({ competitionId, dualId, bout }) {
  const { api } = useApp();
  const [home, setHome] = useState(bout.homeWrestler || "");
  const [opp, setOpp] = useState(bout.oppWrestler || "");

  function save(patch) {
    api.updateBout(competitionId, dualId, bout.id, patch);
  }

  return (
    <div className="pad row gap2 wrapf">
      <span className="sb xs" style={{ minWidth: 44 }}>{bout.weightClass}</span>
      <input
        className="inp" style={{ maxWidth: 160 }} list="dual-roster-names" placeholder="Your wrestler" value={home}
        onChange={(e) => setHome(e.target.value)} onBlur={() => save({ homeWrestler: home })}
      />
      <input
        className="inp" style={{ maxWidth: 160 }} placeholder="Opponent" value={opp}
        onChange={(e) => setOpp(e.target.value)} onBlur={() => save({ oppWrestler: opp })}
      />
      <ResultSelect value={bout.result} onChange={(v) => save({ result: v })} />
      <WinTypeSelect value={bout.winType} onChange={(v) => save({ winType: v })} disabled={!bout.result} />
    </div>
  );
}

function ExhibitionRow({ competitionId, dualId, exhibition }) {
  const { api } = useApp();
  const [weightClass, setWeightClass] = useState(exhibition.weightClass || "");
  const [home, setHome] = useState(exhibition.homeWrestler || "");
  const [opp, setOpp] = useState(exhibition.oppWrestler || "");
  const [notes, setNotes] = useState(exhibition.notes || "");

  function save(patch) {
    api.updateExhibition(competitionId, dualId, exhibition.id, patch);
  }

  return (
    <div className="pad row gap2 wrapf">
      <input className="inp numsm" placeholder="Wt" style={{ maxWidth: 60 }} value={weightClass} onChange={(e) => setWeightClass(e.target.value)} onBlur={() => save({ weightClass })} />
      <input
        className="inp" style={{ maxWidth: 150 }} list="dual-roster-names" placeholder="Your wrestler" value={home}
        onChange={(e) => setHome(e.target.value)} onBlur={() => save({ homeWrestler: home })}
      />
      <input
        className="inp" style={{ maxWidth: 150 }} placeholder="Opponent" value={opp}
        onChange={(e) => setOpp(e.target.value)} onBlur={() => save({ oppWrestler: opp })}
      />
      <ResultSelect value={exhibition.result} onChange={(v) => save({ result: v })} />
      <WinTypeSelect value={exhibition.winType} onChange={(v) => save({ winType: v })} />
      <input
        className="inp" style={{ flex: 1, minWidth: 120 }} placeholder="Notes" value={notes}
        onChange={(e) => setNotes(e.target.value)} onBlur={() => save({ notes })}
      />
      <ConfirmButton label="Delete" confirmLabel="Remove" message="Remove this exhibition?" onConfirm={() => api.deleteExhibition(competitionId, dualId, exhibition.id)} />
    </div>
  );
}

/* ============================== TOURNAMENT RESULTS ============================== */

function TournamentResultsSection({ competition }) {
  const { api, state } = useApp();
  const [teamScore, setTeamScore] = useState(competition.teamScore != null ? String(competition.teamScore) : "");
  const [teamPlacement, setTeamPlacement] = useState(competition.teamPlacement || "");
  const results = competition.results || [];
  const classes = Array.isArray(competition.weightClasses)
    ? competition.weightClasses
    : weightClassesForTeams(state, competition.teamId ? [competition.teamId] : []);
  const rosterNames = state.wrestlers.filter((w) => w.active && onRosterOf(w, competition.teamId)).sort((a, b) => a.order - b.order);

  return (
    <div className="card">
      <datalist id="tourney-roster-names">{rosterNames.map((r) => <option key={r.id} value={r.name} />)}</datalist>
      <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Tournament Results</h2></div>
      <div className="pad row gap2 wrapf">
        <Field label="Team Score">
          <input className="inp numsm" value={teamScore} onChange={(e) => setTeamScore(e.target.value)} onBlur={() => api.updateCompetition(competition.id, { teamScore: teamScore.trim() ? Number(teamScore) : null })} />
        </Field>
        <Field label="Team Placement">
          <input
            className="inp" style={{ maxWidth: 150 }} placeholder="e.g. 3rd of 12" value={teamPlacement}
            onChange={(e) => setTeamPlacement(e.target.value)}
            onBlur={() => api.updateCompetition(competition.id, { teamPlacement: teamPlacement.trim() || null })}
          />
        </Field>
        <Field label="Weight Classes" style={{ flex: 1, minWidth: 220 }}>
          <WeightClassesPicker value={classes} onChange={(next) => api.updateCompetition(competition.id, { weightClasses: next })} />
        </Field>
      </div>
      <div className="divide">
        {results.map((r) => <TournamentResultRow key={r.id} competitionId={competition.id} result={r} classes={classes} />)}
        {results.length === 0 && <div className="pad muted xs">No weight-class results yet.</div>}
      </div>
      <div className="pad">
        <button className="btn btn-ghost btn-sm" onClick={() => api.addTournamentResult(competition.id)}>+ Add Weight Class Result</button>
      </div>
    </div>
  );
}

function TournamentResultRow({ competitionId, result, classes }) {
  const { api } = useApp();
  const [wrestler, setWrestler] = useState(result.wrestler || "");
  const [placement, setPlacement] = useState(result.placement || "");
  const [wins, setWins] = useState(result.wins != null ? String(result.wins) : "");
  const [losses, setLosses] = useState(result.losses != null ? String(result.losses) : "");

  function save(patch) {
    api.updateTournamentResult(competitionId, result.id, patch);
  }

  return (
    <div className="pad row gap2 wrapf">
      <select className="inp numsm" value={result.weightClass || ""} onChange={(e) => save({ weightClass: e.target.value })}>
        <option value="">Wt</option>
        {classes.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input className="inp" style={{ maxWidth: 160 }} list="tourney-roster-names" placeholder="Wrestler" value={wrestler} onChange={(e) => setWrestler(e.target.value)} onBlur={() => save({ wrestler })} />
      <input className="inp numsm" placeholder="Place" value={placement} onChange={(e) => setPlacement(e.target.value)} onBlur={() => save({ placement: placement.trim() || null })} />
      <Field label="W"><input className="inp numsm" value={wins} onChange={(e) => setWins(e.target.value)} onBlur={() => save({ wins: wins.trim() ? Number(wins) : null })} /></Field>
      <Field label="L"><input className="inp numsm" value={losses} onChange={(e) => setLosses(e.target.value)} onBlur={() => save({ losses: losses.trim() ? Number(losses) : null })} /></Field>
      <ConfirmButton label="Delete" confirmLabel="Remove" message="Remove this result?" onConfirm={() => api.deleteTournamentResult(competitionId, result.id)} />
    </div>
  );
}

function CompetitionWeighInRow({ competitionId, wrestler, weighIn }) {
  const { api } = useApp();
  const [weight, setWeight] = useState(
    weighIn.weight != null ? String(weighIn.weight) : wrestler.weight != null ? String(wrestler.weight) : ""
  );
  const [weightClass, setWeightClass] = useState(weighIn.weightClass || wrestler.weightClass || "");
  const [notes, setNotes] = useState(weighIn.notes || "");

  function save() {
    api.setCompetitionWeighIn(competitionId, wrestler.id, {
      weight: weight ? Number(weight) : null,
      weightClass: weightClass.trim() || null,
      notes: notes || null,
    });
  }

  return (
    <div className="pad row gap2 wrapf">
      <span className="sb xs" style={{ minWidth: 140 }}>{wrestler.name}</span>
      <Field label="Weight"><input className="inp numsm" value={weight} onChange={(e) => setWeight(e.target.value)} onBlur={save} /></Field>
      <Field label="Class"><input className="inp numsm" value={weightClass} onChange={(e) => setWeightClass(e.target.value)} onBlur={save} /></Field>
      <Field label="Notes" style={{ flex: 1, minWidth: 160 }}>
        <input className="inp" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={save} />
      </Field>
    </div>
  );
}

/* ======================== SEASON COMPETITIONS SUMMARY ======================== */

function CompetitionsSummaryPage() {
  const { state, go } = useApp();
  const multiTeam = state.teams.length > 1;
  const currentSeason = seasonKey(todayStr());
  const seasons = Array.from(new Set(state.competitions.map((c) => seasonKey(c.date))));
  if (!seasons.includes(currentSeason)) seasons.push(currentSeason);
  seasons.sort((a, b) => b - a);
  const [season, setSeason] = useState(currentSeason);
  const [teamId, setTeamId] = useState("");

  const competitions = seasonCompetitions(state, season, teamId || null);
  const dualRecord = seasonDualRecord(competitions);
  const placements = seasonTournamentPlacements(competitions);
  const individuals = seasonIndividualRecords(competitions);

  const dualRows = [];
  for (const c of competitions) {
    if (c.type !== "DUAL") continue;
    // A DUAL competition starts with an empty duals[] until a coach opens it
    // and hits "+ Add Dual" — still a real, scheduled event, so it gets a
    // placeholder row rather than silently vanishing from the rollup.
    if (!c.duals || c.duals.length === 0) {
      dualRows.push({ id: c.id, competitionId: c.id, date: c.date, opponent: c.name || "Dual Meet", score: null, outcome: null, pending: true });
      continue;
    }
    for (const d of c.duals) {
      dualRows.push({
        id: d.id,
        competitionId: c.id,
        date: c.date,
        opponent: d.opponent || "Opponent",
        score: d.teamScore != null && d.oppScore != null ? `${d.teamScore}-${d.oppScore}` : null,
        outcome: dualOutcome(d),
      });
    }
  }
  dualRows.sort((a, b) => (a.date < b.date ? -1 : 1));

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card pad hdr-accent hdr-accent-emerald">
        <div className="row between wrapf">
          <h1 className="b" style={{ fontSize: 17 }}>Competitions</h1>
          <div className="row gap2 wrapf">
            <select className="inp" value={season} onChange={(e) => setSeason(Number(e.target.value))}>
              {seasons.map((s) => <option key={s} value={s}>Season {seasonLabel(s)}</option>)}
            </select>
            {multiTeam && (
              <select className="inp" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                <option value="">All Teams</option>
                {state.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            )}
          </div>
        </div>
        <p className="muted xs" style={{ marginTop: 4 }}>
          {competitions.length} competition{competitions.length === 1 ? "" : "s"} recorded this season.
        </p>
      </div>

      <div className="card">
        <div className="hdr row between">
          <h2 className="sb" style={{ fontSize: 15 }}>Dual Meet Record</h2>
          {dualRecord && <Pill label={dualRecord.label} tone={dualRecord.tone} />}
        </div>
        <div className="divide">
          {dualRows.map((r) => (
            <div key={r.id} className="pad row between wrapf click" onClick={() => go("dashboard", "competition", r.competitionId)}>
              <span className="row gap2 wrapf">
                <span className="muted xs" style={{ minWidth: 90 }}>{fmtLong(r.date)}</span>
                <span className="sb xs">{r.opponent}</span>
              </span>
              <span className="row gap2 wrapf">
                {r.score && <span className="muted xs">{r.score}</span>}
                {r.outcome ? (
                  <Pill label={r.outcome.label} tone={r.outcome.tone} />
                ) : (
                  <span className="muted xs">{r.pending ? "Scheduled — no duals added yet" : "No score yet"}</span>
                )}
              </span>
            </div>
          ))}
          {dualRows.length === 0 && <div className="pad muted xs">No dual meets recorded this season.</div>}
        </div>
      </div>

      <div className="card">
        <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Tournament Placements</h2></div>
        <div className="divide">
          {placements.map((p) => (
            <div key={p.competitionId} className="pad row between wrapf click" onClick={() => go("dashboard", "competition", p.competitionId)}>
              <span className="row gap2 wrapf">
                <span className="muted xs" style={{ minWidth: 90 }}>{fmtLong(p.date)}</span>
                <span className="sb xs">{p.name}</span>
              </span>
              <span className="row gap2 wrapf">
                {p.teamScore != null && <span className="muted xs">{p.teamScore} pts</span>}
                {p.placement ? <Pill label={p.placement} tone="slate" /> : <span className="muted xs">No placement yet</span>}
              </span>
            </div>
          ))}
          {placements.length === 0 && <div className="pad muted xs">No tournaments recorded this season.</div>}
        </div>
      </div>

      <div className="card">
        <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Individual Records</h2></div>
        <div className="divide">
          {individuals.map((r) => (
            <div key={r.name} className="pad row between wrapf">
              <span className="sb xs">{r.name}</span>
              <span className="row gap2 wrapf">
                <Pill label={`Dual ${r.dualW}-${r.dualL}`} tone="slate" />
                <Pill label={`Tourney ${r.tourneyW}-${r.tourneyL}`} tone="slate" />
                <Pill label={`Total ${r.w}-${r.l}`} tone={r.w >= r.l ? "emerald" : "red"} />
                {r.placements.map((p, i) => (
                  <Pill key={i} label={`${p.placement}${p.weightClass ? ` @ ${p.weightClass}` : ""}`} tone="amber" />
                ))}
              </span>
            </div>
          ))}
          {individuals.length === 0 && <div className="pad muted xs">No individual results recorded this season.</div>}
        </div>
      </div>
    </div>
  );
}

/* ============================== SYLLABUS ============================== */

function ImportExport({ label, onExport, onImport, columnsHint }) {
  const fileInputRef = useRef(null);
  const [message, setMessage] = useState(null);

  function onFileChosen(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = parseCsv(String(reader.result));
        if (rows.length && /name|position|first|team/i.test(rows[0].join(","))) rows.shift(); // drop header row
        const res = onImport(rows);
        setMessage(`Imported: ${res.created} added, ${res.updated} updated.`);
      } catch (err) {
        setMessage("Couldn't read that file. Expected a CSV with " + columnsHint + ".");
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsText(file);
  }

  return (
    <div className="row gap2 wrapf">
      <button className="btn btn-ghost btn-sm" onClick={onExport}>Export {label} to CSV</button>
      <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print / Save as PDF</button>
      <button className="btn btn-ghost btn-sm" onClick={() => fileInputRef.current && fileInputRef.current.click()}>
        Import {label} from CSV
      </button>
      <input ref={fileInputRef} type="file" accept=".csv,text/csv" style={{ display: "none" }} onChange={onFileChosen} />
      {message && <span className="muted xs">{message}</span>}
    </div>
  );
}

function SyllabusPage() {
  const { state, api, go } = useApp();
  const [filters, setFilters] = useState({ position: "", situation: "", structure: "" });
  const [draft, setDraft] = useState({ position: "", situation: "", structure: "" });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [jumpItemId, setJumpItemId] = useState(null);

  const order = state.categoryOrder;
  // Position follows its own fixed coaching order (Neutral/Top/Bottom/Live
  // Wrestling/Games, then Uncategorized, anything else after); Situation
  // and Concept/Skill are always plain A–Z.
  const positionOptions = sortByCustomOrder([...new Set(state.syllabus.map((i) => i.position))], order.POSITION);
  const situationOptions = [...new Set(state.syllabus.map((i) => i.situation).filter(Boolean))].sort(alphaCompare);
  const structureOptions = sortByCustomOrder([...CATEGORIES], order.STRUCTURE);

  const items = state.syllabus
    .filter((i) => !i.retired)
    .filter((i) => (filters.position ? i.position === filters.position : true))
    .filter((i) => (filters.situation ? i.situation === filters.situation : true))
    .filter((i) => (filters.structure ? i.structure === filters.structure : true))
    .sort((a, b) => a.order - b.order);

  const hasFilters = !!(filters.position || filters.situation || filters.structure);

  const searchQ = searchQuery.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!searchQ) return [];
    return state.syllabus
      .filter((i) => !i.retired && i.name.toLowerCase().includes(searchQ))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 12);
  }, [searchQ, state.syllabus]);

  function pickSearchResult(item) {
    setFilters({ position: "", situation: "", structure: "" });
    setDraft({ position: "", situation: "", structure: "" });
    setJumpItemId(item.id);
    setSearchQuery("");
    setSearchOpen(false);
  }

  function exportCsv() {
    const rows = [["Structure", "Position", "Situation", "Name", "Cues / Progression", "Why", "Common Errors"]];
    for (const i of [...state.syllabus].sort((a, b) => a.order - b.order)) {
      rows.push([
        i.structure || "", i.position, i.situation || "", i.name,
        i.cues.map((c) => stripHtml(c.text)).join(" | "), stripHtml(i.why), stripHtml(i.commonErrors),
      ]);
    }
    download("syllabus.csv", toCsv(rows));
  }

  return (
    <div className="card hdr-accent hdr-accent-violet">
      <div className="hdr">
        <h1 className="b" style={{ fontSize: 17 }}>Playbook</h1>
        <div className="row gap2 wrapf">
          <div style={{ position: "relative" }}>
            <input
              className="inp"
              placeholder="Search Concepts/Skills…"
              style={{ maxWidth: 220 }}
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setSearchOpen(true); }}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
            />
            {searchOpen && searchQ && (
              <div className="search-results" style={{ position: "absolute", top: "100%", right: 0, marginTop: 4 }}>
                {searchResults.length === 0 && <div className="pad muted xs">No matches.</div>}
                {searchResults.map((item) => (
                  <button key={item.id} className="search-result" onMouseDown={() => pickSearchResult(item)}>
                    <span className="sb">{item.name}</span>
                    <span className="muted" style={{ display: "block", fontSize: 11 }}>
                      {[item.position, item.situation].filter(Boolean).join(" › ")}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <ImportExport
            label="Playbook"
            onExport={exportCsv}
            onImport={(rows) => api.importSyllabus(rows)}
            columnsHint="Structure, Position, Situation, Name, Cues, Why, Common Errors"
          />
          <button className="btn btn-ghost btn-sm" onClick={() => go("syllabus", "organize")}>Organize Categories</button>
        </div>
      </div>

      <div className="pad row gap2 wrapf playbook-filters" style={{ paddingBottom: 12 }}>
        <Field label="Position">
          <select className="inp" value={draft.position} onChange={(e) => setDraft({ ...draft, position: e.target.value })}>
            <option value="">All</option>
            {positionOptions.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
        <Field label="Situation">
          <select className="inp" value={draft.situation} onChange={(e) => setDraft({ ...draft, situation: e.target.value })}>
            <option value="">All</option>
            {situationOptions.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Structure">
          <select className="inp" value={draft.structure} onChange={(e) => setDraft({ ...draft, structure: e.target.value })}>
            <option value="">All</option>
            {structureOptions.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </Field>
        <button className="btn btn-g btn-sm" style={{ alignSelf: "flex-end" }} onClick={() => setFilters((f) => ({ ...f, ...draft }))}>
          Filter
        </button>
        {hasFilters && (
          <button
            className="btn btn-ghost btn-sm"
            style={{ alignSelf: "flex-end" }}
            onClick={() => { setDraft({ position: "", situation: "", structure: "" }); setFilters({ position: "", situation: "", structure: "" }); }}
          >
            Clear
          </button>
        )}
      </div>

      <SyllabusFlyout
        items={items}
        positionOrder={positionOptions}
        situationOrder={situationOptions}
        hasFilters={hasFilters}
        onClearFilters={() => { setDraft({ position: "", situation: "", structure: "" }); setFilters({ position: "", situation: "", structure: "" }); }}
        jumpItemId={jumpItemId}
      />
    </div>
  );
}

const positionOf = (item) => item.position;
const situationOf = (item) => item.situation || GENERAL;

function SyllabusFlyout({ items, positionOrder, situationOrder, hasFilters, onClearFilters, jumpItemId }) {
  const { state } = useApp();
  const [sel1, setSel1] = useState(null);
  const [sel2, setSel2] = useState(null);
  const [selItemId, setSelItemId] = useState(null);
  const [panel, setPanel] = useState("detail");

  // A Playbook search pick lands here with an item id — jump straight to
  // its Position/Situation branch and open its detail panel.
  useEffect(() => {
    if (!jumpItemId) return;
    const item = state.syllabus.find((i) => i.id === jumpItemId);
    if (!item) return;
    setSel1(positionOf(item));
    setSel2(situationOf(item));
    setSelItemId(item.id);
    setPanel("detail");
  }, [jumpItemId]); // eslint-disable-line react-hooks/exhaustive-deps

  const situations = useMemo(
    () => [...new Set(state.syllabus.map((i) => i.situation).filter(Boolean))].sort(),
    [state.syllabus]
  );
  const allPositions = useMemo(() => [...new Set(state.syllabus.map((i) => i.position))].sort(), [state.syllabus]);

  const level1Values = useMemo(() => {
    const set = new Set(items.map(positionOf));
    return positionOrder.filter((v) => set.has(v));
  }, [items, positionOrder]);

  const level2Values = useMemo(() => {
    if (!sel1) return [];
    const set = new Set(items.filter((i) => positionOf(i) === sel1).map(situationOf));
    return [...set].sort(alphaCompare);
  }, [items, sel1]);

  const itemsInBranch = useMemo(() => {
    if (!sel1 || !sel2) return [];
    return items.filter((i) => positionOf(i) === sel1 && situationOf(i) === sel2).sort((a, b) => alphaCompare(a.name, b.name));
  }, [items, sel1, sel2]);

  const selectedItem = state.syllabus.find((i) => i.id === selItemId) || null;

  return (
    <div className="flyout">
      <div className="flyout-col">
        <div className="flyout-col-title">
          <span>Position</span>
          <button className="btn btn-ghost btn-sm" onClick={() => { setSelItemId(null); setPanel("new"); }}>+ New Concept/Skill</button>
        </div>
        {level1Values.map((v) => (
          <button
            key={v}
            className={`flyout-item${v === sel1 ? " chosen" : ""}`}
            onClick={() => { setSel1(v); setSel2(null); setSelItemId(null); setPanel("detail"); }}
          >
            <span>{v}</span>
            <span className="arrow">›</span>
          </button>
        ))}
        {level1Values.length === 0 && (
          <div className="flyout-empty">No concepts/skills match. Clear the filters, or add one with “+ New Concept/Skill”.</div>
        )}
      </div>

      {sel1 && (
        <div className="flyout-col">
          <div className="flyout-col-title">Situation</div>
          {level2Values.map((v) => (
            <button
              key={v}
              className={`flyout-item${v === sel2 ? " chosen" : ""}`}
              onClick={() => { setSel2(v); setSelItemId(null); setPanel("detail"); }}
            >
              <span>{v}</span>
              <span className="arrow">›</span>
            </button>
          ))}
        </div>
      )}

      {sel1 && sel2 && (
        <div className="flyout-col">
          <div className="flyout-col-title">Concepts/Skills</div>
          {itemsInBranch.map((item) => (
            <button
              key={item.id}
              className={`flyout-item${item.id === selItemId ? " chosen" : ""}`}
              onClick={() => { setSelItemId(item.id); setPanel("detail"); }}
            >
              <span>{item.name}</span>
            </button>
          ))}
          {itemsInBranch.length === 0 && <div className="flyout-empty">No concepts/skills here yet.</div>}
        </div>
      )}

      {panel === "new" && (
        <NewItemForm
          defaultSituation={sel2 && sel2 !== GENERAL ? sel2 : ""}
          defaultPosition={sel1 || ""}
          situations={situations}
          positions={allPositions}
          onCreated={(id, situation, position) => {
            setSel1(position);
            setSel2(situation || GENERAL);
            setSelItemId(id);
            setPanel("detail");
          }}
          onCancel={() => setPanel("detail")}
        />
      )}

      {panel !== "new" && selectedItem && (
        <ItemDetail
          key={selectedItem.id}
          item={selectedItem}
          editing={panel === "edit"}
          situations={situations}
          positions={allPositions}
          onEdit={() => setPanel("edit")}
          onCancelEdit={() => setPanel("detail")}
          onSaved={(newSituation, newPosition, moved) => {
            setPanel("detail");
            setSel1(newPosition);
            setSel2(newSituation || GENERAL);
            if (moved && hasFilters) onClearFilters();
          }}
          onDeleted={() => { setSelItemId(null); setPanel("detail"); }}
        />
      )}
    </div>
  );
}

function StructureSelect({ value, onChange }) {
  return (
    <Field label="Structure">
      <select className="inp" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">No structure</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
      </select>
    </Field>
  );
}

function NewItemForm({ defaultSituation, defaultPosition, situations, positions, onCreated, onCancel }) {
  const { api } = useApp();
  const [situation, setSituation] = useState(defaultSituation);
  const [position, setPosition] = useState(defaultPosition);
  const [structure, setStructure] = useState("");
  const [name, setName] = useState("");
  const [why, setWhy] = useState("");
  const [commonErrors, setCommonErrors] = useState("");
  const [cuesText, setCuesText] = useState("");

  function submit() {
    if (!position.trim() || !name.trim()) return;
    const id = api.createItem({ situation, position, structure, name, why, commonErrors, cues: richToCueList(cuesText) });
    onCreated(id, situation.trim(), position.trim());
  }

  return (
    <div className="flyout-col detail">
      <div className="flyout-col-title">New Concept/Skill</div>
      <div className="grid" style={{ gap: 8 }}>
        <Field label="Position">
          <input className="inp" list="positions-list" placeholder="Position" value={position} onChange={(e) => setPosition(e.target.value)} autoFocus />
          <datalist id="positions-list">{positions.map((p) => <option key={p} value={p} />)}</datalist>
        </Field>
        <Field label="Situation (optional)">
          <input className="inp" list="situations-list" placeholder="Concept / Situation" value={situation} onChange={(e) => setSituation(e.target.value)} />
          <datalist id="situations-list">{situations.map((s) => <option key={s} value={s} />)}</datalist>
        </Field>
        <StructureSelect value={structure} onChange={setStructure} />
        <Field label="Name"><input className="inp" placeholder="Concept / skill name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Cues / Progression (one bullet per cue)">
          <RichTextEditor value={cuesText} onChange={setCuesText} autoBullet />
        </Field>
        <Field label="Why"><RichTextEditor value={why} onChange={setWhy} /></Field>
        <Field label="Common Errors"><RichTextEditor value={commonErrors} onChange={setCommonErrors} /></Field>
        <div className="row gap2">
          <button className="btn btn-g btn-sm" disabled={!position.trim() || !name.trim()} onClick={submit}>Create</button>
          <button className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function ItemDetail({ item, editing, situations, positions, onEdit, onCancelEdit, onSaved, onDeleted }) {
  const { api } = useApp();
  const [situation, setSituation] = useState(item.situation || "");
  const [position, setPosition] = useState(item.position);
  const [structure, setStructure] = useState(item.structure || "");
  const [name, setName] = useState(item.name);
  const [why, setWhy] = useState(toRichHtml(item.why));
  const [commonErrors, setCommonErrors] = useState(toRichHtml(item.commonErrors));
  const [addingCue, setAddingCue] = useState(false);
  const [cueDraft, setCueDraft] = useState("");

  function save() {
    if (!position.trim() || !name.trim()) return;
    api.updateItem({ id: item.id, situation, position, structure, name, why, commonErrors });
    const moved = position.trim() !== item.position || (situation.trim() || null) !== item.situation;
    onSaved(situation.trim(), position.trim(), moved);
  }

  function remove() {
    api.deleteItem(item.id);
    onDeleted();
  }

  function submitCue() {
    if (isBlankRich(cueDraft)) return;
    api.addCue(item.id, sanitizeRich(cueDraft));
    setCueDraft("");
    setAddingCue(false);
  }

  if (editing) {
    return (
      <div className="flyout-col detail">
        <div className="flyout-col-title">Edit Concept/Skill</div>
        <div className="grid" style={{ gap: 8 }}>
          <Field label="Position">
            <input className="inp" list="positions-list-edit" placeholder="Position" value={position} onChange={(e) => setPosition(e.target.value)} />
            <datalist id="positions-list-edit">{positions.map((p) => <option key={p} value={p} />)}</datalist>
          </Field>
          <Field label="Situation (optional)">
            <input className="inp" list="situations-list-edit" placeholder="Concept / Situation" value={situation} onChange={(e) => setSituation(e.target.value)} />
            <datalist id="situations-list-edit">{situations.map((s) => <option key={s} value={s} />)}</datalist>
          </Field>
          <StructureSelect value={structure} onChange={setStructure} />
          <Field label="Name"><input className="inp" placeholder="Concept / skill name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Why"><RichTextEditor value={why} onChange={setWhy} /></Field>
          <Field label="Common Errors"><RichTextEditor value={commonErrors} onChange={setCommonErrors} /></Field>
          <div className="row gap2">
            <button className="btn btn-g btn-sm" onClick={save}>Save</button>
            <button className="btn btn-ghost btn-sm" onClick={onCancelEdit}>Cancel</button>
            <ConfirmButton label="Delete" message="Delete this concept/skill and its cues?" onConfirm={remove} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flyout-col detail">
      <div className="flyout-col-title">
        <span>Concept/Skill</span>
        <button className="btn btn-ghost btn-sm" onClick={onEdit}>Edit</button>
      </div>
      <div className="row gap2 wrapf" style={{ marginBottom: 6 }}>
        <span className="b" style={{ fontSize: 16 }}>{item.name}</span>
        {item.structure && <Pill label={CATEGORY_LABEL[item.structure]} tone="slate" />}
      </div>
      <div className="muted tiny" style={{ marginBottom: 10 }}>
        {[item.position, item.situation].filter(Boolean).join(" › ")}
      </div>

      <div className="seclbl" style={{ marginBottom: 4 }}>Cues / Progression</div>
      <ul style={{ margin: "0 0 8px", padding: 0, listStyle: "none" }}>
        {[...item.cues].sort((a, b) => a.order - b.order).map((cue) => (
          <CueRow key={cue.id} itemId={item.id} cue={cue} />
        ))}
        {item.cues.length === 0 && !addingCue && <li className="muted xs">No cues yet.</li>}
      </ul>
      {!addingCue ? (
        <button className="btn btn-ghost btn-sm" onClick={() => setAddingCue(true)}>+ Cue</button>
      ) : (
        <div className="grid" style={{ gap: 6, marginBottom: 8 }}>
          <RichTextEditor value={cueDraft} onChange={setCueDraft} noList autoFocus />
          <div className="row gap2">
            <button className="btn btn-g btn-sm" onClick={submitCue}>Add</button>
            <button className="btn btn-ghost btn-sm" onClick={() => { setCueDraft(""); setAddingCue(false); }}>Cancel</button>
          </div>
        </div>
      )}

      {item.why && (
        <>
          <div className="seclbl" style={{ marginTop: 10, marginBottom: 4 }}>Why</div>
          <RichText value={item.why} />
        </>
      )}
      {item.commonErrors && (
        <>
          <div className="seclbl" style={{ marginTop: 10, marginBottom: 4 }}>Common Errors</div>
          <RichText value={item.commonErrors} />
        </>
      )}
    </div>
  );
}

function CueRow({ itemId, cue }) {
  const { api } = useApp();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(toRichHtml(cue.text));

  return (
    <li className="row gap2 wrapf" style={{ padding: "2px 0" }}>
      <span className="muted" style={{ fontSize: 12 }}>•</span>
      {!editing ? (
        <>
          {/* flex-basis: 0 (not auto) is what actually matters here — auto sizes
              the item to its full unwrapped text width for the flex-wrap line-fit
              check, so a long cue got bumped to its own line below an orphaned
              bullet, with Edit pushed below that. A 0 basis with grow: 1 makes it
              fill the line instead and wrap its text in place. */}
          <RichText value={cue.text} style={{ flex: "1 1 0%", minWidth: 0 }} />
          <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit</button>
        </>
      ) : (
        <>
          <div style={{ flex: "1 1 100%", minWidth: 0 }}>
            <RichTextEditor value={draft} onChange={setDraft} noList autoFocus />
          </div>
          <button
            className="btn btn-g btn-sm"
            onClick={() => {
              // Saving it blank would leave a bulleted row with no text and no
              // way to tell what it was — clearing it and saving reads as "get
              // rid of this," so treat it as a delete instead.
              if (!isBlankRich(draft)) api.updateCue(itemId, cue.id, sanitizeRich(draft));
              else api.deleteCue(itemId, cue.id);
              setEditing(false);
            }}
          >
            Save
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => { setDraft(toRichHtml(cue.text)); setEditing(false); }}>Cancel</button>
          <button className="btn btn-ghost btn-sm iconbtn" onClick={() => api.deleteCue(itemId, cue.id)}>Delete</button>
        </>
      )}
    </li>
  );
}

function OrganizeCategoriesPage() {
  const { state, go } = useApp();
  const order = state.categoryOrder;
  const positions = sortByCustomOrder([...new Set(state.syllabus.map((i) => i.position))], order.POSITION);
  const structures = sortByCustomOrder([...CATEGORIES], order.STRUCTURE);

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card">
        <div className="hdr">
          <h1 className="b" style={{ fontSize: 17 }}>Organize Categories</h1>
          <button className="link xs" onClick={() => go("syllabus")}>← Back to Playbook</button>
        </div>
        <p className="pad muted xs">
          Drag any row to set a custom order for Position and Structure wherever they're shown or filtered.
          Situation and Concept/Skill always sort A–Z in the Playbook.
        </p>
      </div>

      <OrganizeCategoryList field="POSITION" title="Position" initialValues={positions} />
      <OrganizeCategoryList field="STRUCTURE" title="Structure" labels={CATEGORY_LABEL} initialValues={structures} />
    </div>
  );
}

function OrganizeCategoryList({ field, title, labels, initialValues }) {
  const { api } = useApp();
  const [values, setValues] = useState(initialValues);
  const dragIndex = useRef(null);

  useEffect(() => { setValues(initialValues); }, [initialValues.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  function onDrop(dropIndex) {
    const from = dragIndex.current;
    dragIndex.current = null;
    if (from === null || from === dropIndex) return;
    const next = [...values];
    const [moved] = next.splice(from, 1);
    next.splice(dropIndex, 0, moved);
    setValues(next);
    api.reorderCategory(field, next);
  }

  return (
    <div className="card">
      <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>{title}</h2></div>
      <div className="divide">
        {values.map((v, i) => (
          <div
            key={v}
            className="pad row gap2"
            style={{ cursor: "grab" }}
            draggable
            onDragStart={() => { dragIndex.current = i; }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(i)}
          >
            <span className="muted" style={{ fontSize: 15 }}>≡</span>
            <span className="xs">{(labels && labels[v]) || v}</span>
          </div>
        ))}
        {values.length === 0 && <div className="pad muted xs">No values yet.</div>}
      </div>
    </div>
  );
}

/* ============================== ROSTER ============================== */

function RosterPage({ highlightId }) {
  const { state, api } = useApp();
  const teamName = useTeamName();
  const [name, setName] = useState("");
  const [weight, setWeight] = useState("");
  const [weightClass, setWeightClass] = useState("");
  const [grade, setGrade] = useState("");
  const [level, setLevel] = useState("");
  const [teamFilter, setTeamFilter] = useState(null);
  const [newTeamId, setNewTeamId] = useState((state.teams[0] || {}).id || null);
  const addTeamId = teamFilter || newTeamId;
  const addTeamClasses = teamWeightClasses(state, state.teams.find((t) => t.id === addTeamId));

  // A Global Search jump lands here with a wrestler id — clear any team
  // filter that would hide them, then scroll their row into view.
  useEffect(() => {
    if (!highlightId) return;
    const w = state.wrestlers.find((x) => x.id === highlightId);
    if (w && teamFilter && !onRosterOf(w, teamFilter)) setTeamFilter(null);
  }, [highlightId]);
  useEffect(() => {
    if (!highlightId) return;
    const el = document.getElementById(`wrestler-row-${highlightId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightId, teamFilter]);

  const shown = [...state.wrestlers]
    .filter((w) => onRosterOf(w, teamFilter))
    .sort((a, b) => a.order - b.order);

  // Matches the club registration/roster spreadsheet column-for-column, so it
  // round-trips through importRoster's "wide" format. Active/Inactive isn't
  // part of that format — manage it in the app; exporting stays a clean 1:1
  // copy of the sheet.
  function exportCsv() {
    const rows = [[
      "Team", "First", "Last", "DOB", "Gender", "Age", "Grade", "Weight",
      "Parent", "Cell", "Email", "Emergency Contact", "Cell", "Net",
      "Discount Amount", "Discount Name", "Refunds", "Allergies", "List",
      "Insurance", "Policy #", "Address", "City", "Zip", "State",
    ]];
    for (const w of shown) {
      const names = teamsOf(w).map((id) => teamName(id)).filter(Boolean).join("; ");
      rows.push([
        names, w.firstName || "", w.lastName || "", w.dob || "", w.gender || "", w.age || "", w.grade || "",
        w.weight == null ? "" : w.weight,
        w.parentName || "", w.parentCell || "", w.email || "",
        w.emergencyContactName || "", w.emergencyContactPhone || "",
        w.net || "", w.discountAmount || "", w.discountName || "", w.refunds || "",
        w.allergies || "", w.list || "", w.insurance || "", w.policyNumber || "",
        w.address || "", w.city || "", w.zip || "", w.state || "",
      ]);
    }
    download("roster.csv", toCsv(rows));
  }

  function addWrestler() {
    if (!name.trim() || !level) return;
    api.createWrestler(name.trim(), weight ? Number(weight) : null, [addTeamId], Number(level), weightClass || null, grade.trim() || null);
    setName("");
    setWeight("");
    setWeightClass("");
    setGrade("");
    setLevel("");
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card hdr-accent hdr-accent-teal">
        <div className="hdr">
          <h1 className="b" style={{ fontSize: 17 }}>Squad</h1>
          <div className="row gap2 wrapf">
            <TeamSelect value={teamFilter} onChange={setTeamFilter} allLabel="All Teams" style={{ maxWidth: 180 }} />
            <ImportExport
              label="Squad"
              onExport={exportCsv}
              onImport={(rows) => api.importRoster(rows)}
              columnsHint="either Name, Teams, Weight Class, Active — or a club roster export: Team, First, Last, DOB, Gender, Age, Grade, Weight, Parent, Cell, Email, Emergency Contact, Cell, Net, Discount Amount, Discount Name, Refunds, Allergies, List, Insurance, Policy #, Address, City, Zip, State"
            />
          </div>
        </div>
      </div>

      <div className="card divide">
        {shown.map((w) => <WrestlerRow key={w.id} wrestler={w} showTeam={!teamFilter} highlighted={w.id === highlightId} />)}
        {shown.length === 0 && (
          <div className="pad muted xs">
            {state.wrestlers.length === 0 ? "No wrestlers yet — add one below." : "No wrestlers on this team yet."}
          </div>
        )}
      </div>

      <div className="card pad row gap2 wrapf roster-intake">
        <TeamSelect value={teamFilter || newTeamId} onChange={setNewTeamId} style={{ maxWidth: 180 }} />
        <input className="inp" style={{ maxWidth: 200 }} placeholder="Wrestler name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addWrestler()} />
        <input className="inp numsm" placeholder="Weight (lbs)" value={weight} onChange={(e) => setWeight(e.target.value)} />
        <select className="inp" style={{ maxWidth: 130 }} value={weightClass} onChange={(e) => setWeightClass(e.target.value)}>
          <option value="">Weight Class</option>
          {addTeamClasses.map((wc) => <option key={wc} value={wc}>{wc}</option>)}
        </select>
        <select className="inp" style={{ maxWidth: 100 }} value={grade} onChange={(e) => setGrade(e.target.value)}>
          <option value="">Grade</option>
          {GRADE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select className="inp" style={{ maxWidth: 150 }} value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">Level</option>
          {WRESTLER_LEVELS.map((l) => <option key={l} value={l}>{l} - {LEVEL_LABEL[l]}</option>)}
        </select>
        <button className="btn btn-g btn-sm" disabled={!name.trim() || !level} onClick={addWrestler}>+ Bring Up a Wrestler</button>
      </div>
    </div>
  );
}

function WrestlerRow({ wrestler, showTeam, highlighted }) {
  const { state, api, showUndoToast } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(wrestler.name);
  const [weight, setWeight] = useState(wrestler.weight != null ? String(wrestler.weight) : "");
  const [weightClass, setWeightClass] = useState(wrestler.weightClass || "");
  const [grade, setGrade] = useState(wrestler.grade || "");
  const [level, setLevel] = useState(wrestler.level != null ? String(wrestler.level) : "");
  const [active, setActive] = useState(wrestler.active);
  const classOptions = weightClassesForTeams(state, teamsOf(wrestler));

  return (
    <div>
      <div id={`wrestler-row-${wrestler.id}`} className="pad wrow" style={highlighted ? { outline: "2px solid var(--accent)", outlineOffset: -2 } : undefined}>
        <span className="sb xs">{wrestler.name}</span>
        <div className="row gap2 wrapf">
          {showTeam && teamsOf(wrestler).map((id) => {
            const t = state.teams.find((x) => x.id === id);
            if (!t) return null;
            return (
              <span key={id} className="pill" style={eventPillStyle(teamColor(t), "practice")}>{t.name}</span>
            );
          })}
        </div>
        <div className="row gap2 wrapf">
          {wrestler.weight != null && <Pill label={`${wrestler.weight} lbs`} tone="slate" />}
          {wrestler.weightClass && <Pill label={`Class ${wrestler.weightClass}`} tone="slate" />}
          {wrestler.grade && <Pill label={`Grade ${wrestler.grade}`} tone="slate" />}
          {!wrestler.active && <Pill label="Inactive" tone="red" />}
        </div>
        <div>
          {wrestler.level != null && <Pill label={LEVEL_LABEL[wrestler.level] || wrestler.level} tone="slate" />}
        </div>
        <div className="row gap2">
          {!editing && <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit</button>}
        </div>
      </div>

      {editing && (
        <div className="pad row gap2 wrapf" style={{ paddingTop: 0 }}>
          <input
            className="inp" style={{ maxWidth: 200 }} placeholder="Wrestler name" value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => api.updateWrestler(wrestler.id, { name })}
          />
          <TeamCheckboxes wrestler={wrestler} />
          <input
            className="inp numsm" placeholder="Weight (lbs)" value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onBlur={() => api.updateWrestler(wrestler.id, { weight: weight ? Number(weight) : null })}
          />
          <select
            className="inp" style={{ maxWidth: 130 }} value={weightClass}
            onChange={(e) => { setWeightClass(e.target.value); api.updateWrestler(wrestler.id, { weightClass: e.target.value || null }); }}
          >
            <option value="">Weight Class</option>
            {classOptions.map((wc) => <option key={wc} value={wc}>{wc}</option>)}
          </select>
          <select
            className="inp" style={{ maxWidth: 100 }} value={grade}
            onChange={(e) => { setGrade(e.target.value); api.updateWrestler(wrestler.id, { grade: e.target.value }); }}
          >
            <option value="">Grade</option>
            {GRADE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <select
            className="inp" style={{ maxWidth: 150 }} value={level}
            onChange={(e) => { setLevel(e.target.value); api.updateWrestler(wrestler.id, { level: e.target.value ? Number(e.target.value) : null }); }}
          >
            <option value="">Level (none)</option>
            {WRESTLER_LEVELS.map((l) => <option key={l} value={l}>{l} - {LEVEL_LABEL[l]}</option>)}
          </select>
          <label className="row gap2 xs">
            <input
              type="checkbox" checked={active}
              onChange={(e) => { setActive(e.target.checked); api.updateWrestler(wrestler.id, { active: e.target.checked }); }}
            /> Active
          </label>
          <button className="btn btn-g btn-sm" onClick={() => setEditing(false)}>Done</button>
          <ConfirmButton
            label="Delete"
            confirmLabel="Remove"
            message="Remove from the squad?"
            onConfirm={() => {
              const snapshot = state;
              api.deleteWrestler(wrestler.id);
              showUndoToast(`${wrestler.name || "Wrestler"} removed`, snapshot);
            }}
          />
        </div>
      )}
    </div>
  );
}

/* ============================== WEIGH-IN ============================== */

function sheetSubtitle(s) {
  return [s.event, s.homeTeam && s.visitorTeam ? `${s.homeTeam} vs ${s.visitorTeam}` : s.homeTeam || s.visitorTeam]
    .filter(Boolean)
    .join(" · ");
}

function WeighInListPage() {
  const { state, api, go } = useApp();
  const [date, setDate] = useState(todayStr());
  const [event, setEvent] = useState("");
  const [homeTeam, setHomeTeam] = useState("");
  const [visitorTeam, setVisitorTeam] = useState("");
  const [teamIds, setTeamIds] = useState([]);
  const [weightClasses, setWeightClasses] = useState(() => weightClassesForTeams(state, []));
  // Tracks whether the coach has picked a set/typed a custom list by hand —
  // once they have, changing the team checkboxes should stop overwriting it.
  const classesTouched = useRef(false);

  function changeTeamIds(next) {
    setTeamIds(next);
    if (!classesTouched.current) setWeightClasses(weightClassesForTeams(state, next));
  }

  const active = state.weighInSheets.filter((s) => !s.archivedAt).sort((a, b) => a.date.localeCompare(b.date));
  const archived = state.weighInSheets.filter((s) => s.archivedAt).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card hdr-accent hdr-accent-cool">
        <div className="hdr"><h1 className="b" style={{ fontSize: 17 }}>Weigh-In</h1></div>
        <div className="pad grid" style={{ gap: 10 }}>
          <div className="row gap2 wrapf">
            <input type="date" className="inp" style={{ maxWidth: 160 }} value={date} onChange={(e) => setDate(e.target.value)} />
            <input className="inp" style={{ maxWidth: 180 }} placeholder="Event name" value={event} onChange={(e) => setEvent(e.target.value)} />
            <input className="inp" style={{ maxWidth: 160 }} placeholder="Home team" value={homeTeam} onChange={(e) => setHomeTeam(e.target.value)} />
            <input className="inp" style={{ maxWidth: 160 }} placeholder="Visitor team" value={visitorTeam} onChange={(e) => setVisitorTeam(e.target.value)} />
            <button
              className="btn btn-g btn-sm"
              onClick={() => go("weighin", "detail", api.createWeighInSheet({ date, event, homeTeam, visitorTeam, teamIds, weightClasses }))}
            >
              + New Weigh-In
            </button>
          </div>
          <div className="row gap2 wrapf">
            <span className="muted xs">Pull roster from:</span>
            <TeamIdsCheckboxes value={teamIds} onChange={changeTeamIds} />
            {teamIds.length === 0 && <span className="muted xs">(none checked = every team)</span>}
          </div>
          <div className="row gap2 wrapf" style={{ alignItems: "flex-start" }}>
            <span className="muted xs" style={{ marginTop: 8 }}>Weight classes:</span>
            <div style={{ maxWidth: 280 }}>
              <WeightClassesPicker value={weightClasses} onChange={(next) => { classesTouched.current = true; setWeightClasses(next); }} />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Upcoming Weigh-Ins</h2></div>
        <div className="divide">
          {active.map((s) => (
            <div key={s.id} className="pad row between wrapf click" onClick={() => go("weighin", "detail", s.id)}>
              <div>
                <span className="sb">{fmtFull(s.date)}</span>
                {sheetSubtitle(s) && <span className="muted xs" style={{ marginLeft: 8 }}>{sheetSubtitle(s)}</span>}
              </div>
              <span className="muted xs">{sheetCount(s)}</span>
            </div>
          ))}
          {active.length === 0 && <div className="pad muted xs">No weigh-ins yet — create one above.</div>}
        </div>
      </div>

      <div className="card">
        <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Past Weigh-Ins</h2></div>
        <div className="divide">
          {archived.map((s) => (
            <div key={s.id} className="pad row between wrapf click" onClick={() => go("weighin", "detail", s.id)}>
              <div>
                <span className="sb">{fmtFull(s.date)}</span>
                {sheetSubtitle(s) && <span className="muted xs" style={{ marginLeft: 8 }}>{sheetSubtitle(s)}</span>}
              </div>
              <Pill label="Past Weigh-Ins" tone="emerald" icon={<CheckIcon />} />
            </div>
          ))}
          {archived.length === 0 && <div className="pad muted xs">No past weigh-ins yet.</div>}
        </div>
      </div>
    </div>
  );
}

function WeighInSheetForm({ sheetId }) {
  const { state, api, go, showUndoToast } = useApp();
  const teamName = useTeamName();
  const sheet = state.weighInSheets.find((s) => s.id === sheetId);
  const [editingHeader, setEditingHeader] = useState(false);
  const [date, setDate] = useState(sheet ? sheet.date : todayStr());
  const [event, setEvent] = useState(sheet ? sheet.event || "" : "");
  const [homeTeam, setHomeTeam] = useState(sheet ? sheet.homeTeam || "" : "");
  const [visitorTeam, setVisitorTeam] = useState(sheet ? sheet.visitorTeam || "" : "");

  if (!sheet) {
    return (
      <div className="card pad">
        <p className="sb">That weigh-in sheet is gone.</p>
        <button className="link xs" onClick={() => go("weighin")}>← Back to weigh-ins</button>
      </div>
    );
  }

  const editable = !sheet.archivedAt;
  const teamIds = sheetTeamIds(sheet);
  const rosterTeamsLabel = teamIds.length ? teamIds.map((id) => teamName(id)).filter(Boolean).join(", ") : "All Teams";
  const rosterNames = state.wrestlers.filter((w) => w.active).sort((a, b) => a.order - b.order);
  // This sheet's own snapshot (see buildWeighInSheet) — not re-derived from
  // its team(s) — so switching it to a different league's set, or hand-
  // editing it, is this sheet's alone and stays put even if the team's
  // default changes later.
  const classes = Array.isArray(sheet.weightClasses) ? sheet.weightClasses : weightClassesForTeams(state, teamIds);
  const matchedSet = (state.weightClassSets || []).find((s) => sameClasses(s.classes, classes));
  const midpoint = Math.ceil(classes.length / 2);
  const columns = [classes.slice(0, midpoint), classes.slice(midpoint)];

  const byClass = new Map();
  for (const wc of classes) byClass.set(wc, []);
  byClass.set("extra", []);
  for (const e of sheet.entries) {
    const key = e.weightClass === null || e.weightClass === undefined ? "extra" : e.weightClass;
    if (!byClass.has(key)) byClass.set(key, []);
    byClass.get(key).push(e);
  }
  for (const list of byClass.values()) list.sort((a, b) => a.order - b.order);

  function exportCsv() {
    const sorted = [...sheet.entries].sort(
      (a, b) => weightClassIndexIn(classes, a.weightClass) - weightClassIndexIn(classes, b.weightClass) || a.order - b.order
    );
    const rows = [
      ["Date", parseDateOnly(sheet.date).toLocaleDateString()],
      ["Event", sheet.event || ""],
      ["Home", sheet.homeTeam || ""],
      ["Visitor", sheet.visitorTeam || ""],
      [],
      ["Weight Class", "Wrestler", "WT", "Level"],
    ];
    for (const e of sorted) {
      rows.push([
        e.weightClass == null ? "Extra" : e.weightClass,
        e.name, e.weight == null ? "" : e.weight, e.level || "",
      ]);
    }
    rows.push([]);
    for (const line of WEIGH_IN_FOOTER_LINES) rows.push([line]);
    download(`weigh-in-${sheet.date}.csv`, toCsv(rows));
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <datalist id="roster-names">{rosterNames.map((r) => <option key={r.id} value={r.name} />)}</datalist>

      <div className="card pad">
        {!editingHeader ? (
          <div className="row between wrapf">
            <div>
              <div className="row gap2 wrapf">
                <button className="link xs" onClick={() => go("weighin")}>← Weigh-Ins</button>
                <span className="b" style={{ fontSize: 17 }}>{fmtLong(sheet.date)}</span>
                <Pill label={editable ? "Upcoming Weigh-Ins" : "Past Weigh-Ins"} tone={editable ? "slate" : "emerald"} icon={editable ? <ClockIcon /> : <CheckIcon />} />
                <Pill label={`Roster: ${rosterTeamsLabel}`} tone="slate" />
                <Pill label={`Classes: ${matchedSet ? matchedSet.name : "Custom"}`} tone="slate" />
              </div>
              <p className="muted xs" style={{ marginTop: 4 }}>{sheetSubtitle(sheet) || "No event details yet"}</p>
            </div>
            {editable && <button className="btn btn-ghost btn-sm" onClick={() => setEditingHeader(true)}>Edit</button>}
          </div>
        ) : (
          <div className="grid g2">
            <Field label="Date">
              <input
                type="date" className="inp" value={date}
                onChange={(e) => setDate(e.target.value)}
                onBlur={() => api.updateWeighInHeader(sheet.id, { date, event, homeTeam, visitorTeam })}
              />
            </Field>
            <Field label="Event">
              <input
                className="inp" placeholder="Event name" value={event}
                onChange={(e) => setEvent(e.target.value)}
                onBlur={() => api.updateWeighInHeader(sheet.id, { date, event, homeTeam, visitorTeam })}
              />
            </Field>
            <Field label="Home">
              <input
                className="inp" placeholder="Home team" value={homeTeam}
                onChange={(e) => setHomeTeam(e.target.value)}
                onBlur={() => api.updateWeighInHeader(sheet.id, { date, event, homeTeam, visitorTeam })}
              />
            </Field>
            <Field label="Visitor">
              <input
                className="inp" placeholder="Visitor team" value={visitorTeam}
                onChange={(e) => setVisitorTeam(e.target.value)}
                onBlur={() => api.updateWeighInHeader(sheet.id, { date, event, homeTeam, visitorTeam })}
              />
            </Field>
            <Field label="Roster from" style={{ gridColumn: "1 / -1" }}>
              <TeamIdsCheckboxes value={teamIds} onChange={(next) => api.updateWeighInTeams(sheet.id, next)} />
              <span className="muted xs">None checked pulls from every team.</span>
            </Field>
            <Field label="Weight Classes" style={{ gridColumn: "1 / -1" }}>
              <WeightClassesPicker value={classes} onChange={(next) => api.updateWeighInWeightClasses(sheet.id, next)} />
            </Field>
            <div className="row gap2">
              <button className="btn btn-g btn-sm" onClick={() => setEditingHeader(false)}>Done</button>
            </div>
          </div>
        )}

        <div className="row gap2 wrapf" style={{ marginTop: 12 }}>
          {editable && <button className="btn btn-ghost btn-sm" onClick={() => api.populateFromRoster(sheet.id)}>Populate from Squad</button>}
          <button className="btn btn-ghost btn-sm" onClick={exportCsv}>Export CSV</button>
          <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print / Save as PDF</button>
          {editable ? (
            <ConfirmButton
              label="Archive"
              className="btn btn-ghost btn-sm"
              confirmLabel="Archive"
              message="Make this sheet read-only?"
              onConfirm={() => api.archiveWeighInSheet(sheet.id)}
            />
          ) : (
            <button className="btn btn-ghost btn-sm" onClick={() => api.unarchiveWeighInSheet(sheet.id)}>Reopen</button>
          )}
          <ConfirmButton
            label="Delete Sheet"
            message="Delete this sheet and its recorded weights?"
            onConfirm={() => {
              const snapshot = state;
              api.deleteWeighInSheet(sheet.id);
              showUndoToast("Weigh-in sheet removed", snapshot);
              go("weighin");
            }}
          />
        </div>
      </div>

      <div className="grid g2">
        {[0, 1].map((col) => (
          <div key={col} className="grid" style={{ gap: 16 }}>
            {columns[col].map((wc) => (
              <WeightClassSection
                key={wc}
                sheetId={sheet.id}
                weightClass={wc}
                title={wc}
                entries={byClass.get(wc) || []}
                editable={editable}
                rosterNames={rosterNames}
                classes={classes}
              />
            ))}
          </div>
        ))}
      </div>

      <WeightClassSection
        sheetId={sheet.id}
        weightClass={null}
        title="Extra Wrestlers"
        entries={byClass.get("extra") || []}
        editable={editable}
        rosterNames={rosterNames}
        classes={classes}
      />

      <div className="card pad">
        {WEIGH_IN_FOOTER_LINES.map((line, i) => (
          <p key={i} className="muted xs" style={{ margin: i === 0 ? 0 : "4px 0 0" }}>{line}</p>
        ))}
      </div>
      <PrintFooter />
    </div>
  );
}

function WeightClassSection({ sheetId, weightClass, title, entries, editable, rosterNames, classes }) {
  return (
    <div className="card weighin-section">
      <div className="hdr"><h3 className="sb xs">{title}</h3></div>
      <div className="divide">
        {entries.map((e) => <EntryRow key={e.id} sheetId={sheetId} entry={e} editable={editable} classes={classes} />)}
        {entries.length === 0 && <div className="pad muted xs">No wrestlers yet.</div>}
      </div>
      {editable && <AddEntryControl sheetId={sheetId} weightClass={weightClass} rosterNames={rosterNames} />}
    </div>
  );
}

function EntryRow({ sheetId, entry, editable, classes }) {
  const { api } = useApp();
  const [name, setName] = useState(entry.name);
  const [weight, setWeight] = useState(entry.weight != null ? String(entry.weight) : "");
  const [level, setLevel] = useState(entry.level || "");
  const [weightClass, setWeightClass] = useState(entry.weightClass || "");
  const out = entry.available === false;

  function save(overrideWeightClass) {
    const wcStr = overrideWeightClass === undefined ? weightClass : overrideWeightClass;
    api.updateEntry(sheetId, entry.id, {
      weightClass: wcStr || null,
      name,
      weight: weight ? Number(weight) : null,
      level,
    });
  }

  if (!editable) {
    return (
      <div className="pad row gap2 wrapf" style={out ? { opacity: 0.45 } : undefined}>
        <span className="sb xs" style={{ minWidth: 140, textDecoration: out ? "line-through" : undefined }}>{entry.name}</span>
        {out && <Pill label="Scratched" tone="red" />}
        <span className="muted xs">{entry.weight != null ? `${entry.weight} lbs` : ""}</span>
        <span className="muted xs">{entry.level || ""}</span>
      </div>
    );
  }

  // A still-open sheet's entries are live <input>/<select> elements — same
  // Chromium print-to-PDF quirk as practice plans, where a live form
  // control's own text prints in native widget blue regardless of CSS.
  // Each field gets a plain-text .print-only twin alongside it.
  return (
    <div className="pad row gap2 wrapf" style={out ? { opacity: 0.55 } : undefined}>
      <input className="inp no-print" style={{ maxWidth: 160 }} list="roster-names" placeholder="Wrestler name" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => save()} />
      <span className="sb xs print-only" style={{ minWidth: 140 }}>{name}</span>
      <Field label="WT">
        <input className="inp numsm no-print" value={weight} onChange={(e) => setWeight(e.target.value)} onBlur={() => save()} />
        <span className="xs print-only">{weight}</span>
      </Field>
      <Field label="Level">
        <input className="inp numsm no-print" value={level} onChange={(e) => setLevel(e.target.value)} onBlur={() => save()} />
        <span className="xs print-only">{level}</span>
      </Field>
      {/* Only entries with no weight class (the Extra Wrestlers section) need
          this picker — anyone already in a class section is already showing
          it as that section's heading, so repeating it on the row was just
          the same number twice. */}
      {!entry.weightClass && (
        <Field label="Class">
          <select className="inp numsm no-print" value={weightClass} onChange={(e) => { setWeightClass(e.target.value); save(e.target.value); }}>
            <option value="">Extra</option>
            {classes.map((wc) => <option key={wc} value={wc}>{wc}</option>)}
          </select>
          <span className="xs print-only">{weightClass || "Extra"}</span>
        </Field>
      )}
      <button
        className="btn btn-ghost btn-sm"
        title={out ? "Put back on the sheet for this event" : "Scratch for this event only — stays on the squad"}
        onClick={() => api.toggleEntryAvailable(sheetId, entry.id)}
      >
        {out ? "Available" : "Scratch"}
      </button>
      <ConfirmButton
        label="Delete"
        confirmLabel="Remove"
        message="Remove this entry from the sheet?"
        onConfirm={() => api.deleteEntry(sheetId, entry.id)}
      />
    </div>
  );
}

function AddEntryControl({ sheetId, weightClass, rosterNames }) {
  const { api } = useApp();
  const [name, setName] = useState("");

  function submit() {
    const typed = name.trim();
    if (!typed) return;
    const match = rosterNames.find((r) => r.name.trim().toLowerCase() === typed.toLowerCase());
    api.addEntry(sheetId, { weightClass, name: typed, wrestlerId: match ? match.id : null });
    setName("");
  }

  return (
    <div className="pad row gap2 wrapf no-print">
      <input
        className="inp"
        style={{ maxWidth: 200 }}
        list="roster-names"
        placeholder="Wrestler name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <button className="btn btn-ghost btn-sm" disabled={!name.trim()} onClick={submit}>+ Add</button>
    </div>
  );
}

/* ============================== HISTORY ============================== */

function HistoryPage() {
  const { state } = useApp();
  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card hof-card">
        <div className="hdr">
          <span className="row gap2"><TrophyIcon size={20} /><h1 className="b" style={{ fontSize: 17 }}>Hall of Fame</h1></span>
        </div>
      </div>
      {HISTORY_CATEGORIES.map((category) => {
        const records = state.history
          .filter((r) => r.category === category)
          .sort((a, b) => maxYear(b.years) - maxYear(a.years) || a.order - b.order);
        return (
          <HistoryCategoryList key={category} category={category} title={HISTORY_CATEGORY_LABEL[category]} records={records} />
        );
      })}
    </div>
  );
}

function HistoryCategoryList({ category, title, records }) {
  return (
    <div className="card hof-card">
      <div className="hdr">
        <span className="row gap2"><TrophyIcon size={14} /><h2 className="sb" style={{ fontSize: 15 }}>{title}</h2></span>
      </div>
      <div className="divide">
        {records.map((r) => <HistoryRow key={r.id} record={r} />)}
        {records.length === 0 && <div className="pad muted xs">No champions recorded yet.</div>}
      </div>
      <AddRecordForm category={category} />
    </div>
  );
}

function HistoryRow({ record }) {
  const { state, api, showUndoToast } = useApp();
  const [editing, setEditing] = useState(false);
  const [weight, setWeight] = useState(record.weight);
  const [name, setName] = useState(record.name);
  const [yearsText, setYearsText] = useState(record.years);

  if (!editing) {
    const years = parseYears(record.years).sort((a, b) => b - a);
    return (
      <div className="pad row between wrapf">
        <div className="row gap2 wrapf">
          <Pill label={record.weight} tone="slate" />
          <span className="sb xs">{record.name}</span>
          <div className="row gap2 wrapf">
            {years.map((y) => <Pill key={y} label={String(y)} tone="amber" />)}
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit</button>
      </div>
    );
  }

  const saveField = (field, value) => {
    if (!weight.trim() || !name.trim()) return; // required fields — skip until both are filled
    api.updateHistoryRecord(record.id, { weight, name, years: yearsText, [field]: value });
  };

  return (
    <div className="pad row gap2 wrapf">
      <input
        className="inp numsm" placeholder="Weight class" value={weight}
        onChange={(e) => setWeight(e.target.value)}
        onBlur={() => saveField("weight", weight)}
      />
      <input
        className="inp" style={{ maxWidth: 200 }} placeholder="Wrestler name" value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => saveField("name", name)}
      />
      <input
        className="inp" style={{ flex: 1, minWidth: 160 }} placeholder="Years (comma separated)" value={yearsText}
        onChange={(e) => setYearsText(e.target.value)}
        onBlur={() => saveField("years", yearsText)}
      />
      <button className="btn btn-g btn-sm" disabled={!weight.trim() || !name.trim()} onClick={() => setEditing(false)}>Done</button>
      <ConfirmButton
        label="Delete"
        confirmLabel="Remove"
        message="Remove from this list?"
        onConfirm={() => {
          const snapshot = state;
          api.deleteHistoryRecord(record.id);
          showUndoToast(`${record.name || "Record"} removed`, snapshot);
        }}
      />
    </div>
  );
}

function AddRecordForm({ category }) {
  const { api } = useApp();
  const [weight, setWeight] = useState("");
  const [name, setName] = useState("");
  const [yearsText, setYearsText] = useState("");

  function submit() {
    if (!weight.trim() || !name.trim() || !yearsText.trim()) return;
    api.createHistoryRecord({ category, weight, name, years: yearsText });
    setWeight("");
    setName("");
    setYearsText("");
  }

  return (
    <div className="pad row gap2 wrapf">
      <input className="inp numsm" placeholder="Weight class" value={weight} onChange={(e) => setWeight(e.target.value)} />
      <input className="inp" style={{ maxWidth: 200 }} placeholder="Wrestler name" value={name} onChange={(e) => setName(e.target.value)} />
      <input
        className="inp"
        style={{ flex: 1, minWidth: 160 }}
        placeholder="Years (comma separated)"
        value={yearsText}
        onChange={(e) => setYearsText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <button className="btn btn-g btn-sm" disabled={!weight.trim() || !name.trim() || !yearsText.trim()} onClick={submit}>
        + Add Champion
      </button>
    </div>
  );
}

/* ============================== DOCUMENTS ============================== */

function DocumentsPage() {
  const { state, api } = useApp();
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [error, setError] = useState(null);

  const docs = [...state.documents].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  async function onFileChosen(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      await api.uploadDocument(file, user ? user.email : null);
    } catch (err) {
      setError(err.message || "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function onDownload(doc) {
    setError(null);
    setDownloadingId(doc.id);
    try {
      await api.downloadDocument(doc);
    } catch (err) {
      setError(err.message || "Download failed.");
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card hdr-accent hdr-accent-slate">
        <div className="hdr">
          <h1 className="b" style={{ fontSize: 17 }}>Documents</h1>
          <div className="row gap2 wrapf">
            <input
              ref={fileInputRef}
              type="file"
              onChange={onFileChosen}
              disabled={uploading || !supabaseEnabled}
              style={{ display: "none" }}
            />
            <button
              className="btn btn-g btn-sm"
              disabled={uploading || !supabaseEnabled}
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
            >
              {uploading ? "Uploading…" : "+ Upload Document"}
            </button>
          </div>
        </div>
        <div className="pad xs muted">
          A shared library for reusable files — handbooks, forms, waivers, anything coaches upload once and come back to.
        </div>
        {!supabaseEnabled && (
          <div className="pad xs" style={{ color: "var(--tone-red-color)" }}>
            Document storage requires Supabase to be configured for this workspace.
          </div>
        )}
        {error && <div className="pad xs" style={{ color: "var(--tone-red-color)" }}>{error}</div>}
      </div>

      <div className="card divide">
        {docs.map((doc) => (
          <div key={doc.id} className="pad row between wrapf gap2">
            <div>
              <span className="sb xs">{doc.name}</span>
              <div className="muted tiny">
                {formatBytes(doc.size)} · Uploaded {fmtShort(new Date(doc.createdAt))}
                {doc.uploadedBy ? ` by ${doc.uploadedBy}` : ""}
              </div>
            </div>
            <div className="row gap2">
              <button
                className="btn btn-ghost btn-sm"
                disabled={downloadingId === doc.id}
                onClick={() => onDownload(doc)}
              >
                {downloadingId === doc.id ? "Downloading…" : "Download"}
              </button>
              <ConfirmButton
                label="Delete"
                className="btn btn-ghost btn-sm"
                message={`Delete "${doc.name}"? This can't be undone.`}
                onConfirm={() => api.deleteDocument(doc.id)}
              />
            </div>
          </div>
        ))}
        {docs.length === 0 && <div className="pad muted xs">No documents yet — upload one above.</div>}
      </div>
    </div>
  );
}

/* ============================== USER GUIDE ============================== */

function GuideSection({ title, children }) {
  return (
    <div className="card">
      <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>{title}</h2></div>
      <div className="pad" style={{ display: "grid", gap: 12, fontSize: 14, lineHeight: 1.6 }}>{children}</div>
    </div>
  );
}

/**
 * A static, hand-written mirror of the "MatPlan User Guide" doc — kept as a
 * first-class in-app page (rather than a link out to Claude Docs) so it
 * opens as part of MatPlan itself, no external site or sign-in involved.
 */
function UserGuidePage() {
  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card pad">
        <h1 className="b" style={{ fontSize: 17 }}>MatPlan User Guide</h1>
        <p className="muted xs" style={{ marginTop: 4 }}>How the app fits together, page by page.</p>
      </div>

      <GuideSection title="How MatPlan Fits Together">
        <p>
          MatPlan has seven tabs — <b>Command Center, Playbook, Practice Plans, Squad, Weigh-In, Competitions, Hall of
          Fame</b> — plus <b>Customize</b> in the top right. They aren't separate tools; they're views onto a small
          number of connected lists, and almost everything you type in one place shows up automatically somewhere
          else. The mental model:
        </p>
        <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li><b>Customize is upstream of everything.</b> Your Teams, their default Weight Class Sets, your program's name/logo/colors, and your Quick Links are all set here, and every other page reads from these rather than storing its own copy.</li>
          <li><b>Squad and Playbook are your two source-of-truth lists.</b> Squad is <i>who</i> (your wrestlers). Playbook is <i>what</i> (your curriculum — techniques, drills, warm-ups). Creating a wrestler only happens on Squad. A technique is almost always pulled in from Playbook too — but with one exception: a Practice Plan row can also be typed as a one-off skill/drill right on the plan itself, without ever touching Playbook. It just won't be saved to the reusable library unless you separately add it there.</li>
          <li><b>Everything else is built by combining Team + Squad + Playbook on a date.</b> A Practice Plan is a Team, a date, and a sequence of Playbook items. A Competition is a Team, a date, and (for a Dual Meet) Squad wrestlers matched up weight class by weight class. A Weigh-In Sheet is a Team's (or several Teams') Squad roster, checked in against a Weight Class Set on a date.</li>
          <li><b>Command Center is the calendar view of all of it</b> — Practices, Competitions, and Team Events plotted on a month grid and a 3-week Look Ahead, filterable by Team.</li>
          <li><b>Competitions is the season-wide rollup</b> — every competition's results pooled into one team record and per-wrestler stats, separate from any one Competition's own detail page.</li>
          <li><b>Hall of Fame is the one place that's deliberately <i>not</i> connected to anything else</b> — a permanent record of past champions, entered by hand, that doesn't change when you edit your current roster or curriculum.</li>
        </ol>
        <p>
          The sections below go page by page, but the throughline worth remembering: <b>fix something at the source
          (Customize, Squad, or Playbook) and it's fixed everywhere that used it</b> — you're almost never editing
          the same fact in two places.
        </p>
      </GuideSection>

      <GuideSection title="Customize: The Foundation Everything Else Waterfalls From">
        <p>
          Customize (top-right button, titled "Customize Appearance" at the top of the page) is one long page with
          several cards. It's worth understanding each one, because they all feed downstream:
        </p>
        <table>
          <thead><tr><th>Set here</th><th>Shows up in</th></tr></thead>
          <tbody>
            <tr><td>Program name, logo, font, text/background/accent colors</td><td>Every page's header and printed sheets; a contrast warning appears if Text and Background are too close to read</td></tr>
            <tr><td><b>Teams</b> (name, color)</td><td>The Team dropdown everywhere — Squad, Practice Plans, Competitions, Weigh-In Sheets; a wrestler's team-colored pill on Squad and the calendar</td></tr>
            <tr><td><b>Team → Default Weight Class Set</b></td><td>The Weight Class options on that team's Squad roster, and the starting weight-class list for any new Weigh-In Sheet or Dual you create for that team</td></tr>
            <tr><td><b>Weight Class Sets</b> (the shared library — e.g. "GRYWL Rookie," "NYWAY")</td><td>Assignable as any team's default, <i>and</i> separately pickable on any individual Weigh-In Sheet or Dual result — so one team can weigh in against a different league's brackets for a specific event without changing its everyday default</td></tr>
            <tr><td><b>Team Baseline</b> (usual practice start/end time, location, address)</td><td>Pre-fills those fields whenever you add a new practice for that team from the calendar</td></tr>
            <tr><td><b>Quick Links</b></td><td>The Quick Links strip at the top of Command Center</td></tr>
          </tbody>
        </table>
        <p className="sb xs" style={{ marginBottom: -4 }}>A few things worth knowing:</p>
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li><b>Weight Class Sets are reusable, not owned by one team.</b> Create "GRYWL Rookie," "GRYWL Cup," and "NYWAY" once here, then assign whichever is each team's usual default. A new set starts with a blank class list — type your own comma-separated list (lightest to heaviest); nothing gets silently filled in for you.</li>
          <li><b>Deleting a team</b> moves its wrestlers, practices, competitions, and weigh-in sheets to another team rather than deleting them — you're never at risk of losing history by cleaning up your team list.</li>
          <li><b>Practice numbering runs per team, per season.</b> A season runs September 1 through August 31; each team's first practice of a season is #1, and numbering automatically restarts at #1 for every team once a new season begins on September 1. Past practices already numbered aren't retroactively renumbered when a season rolls over — there's a "Renumber Practices by Team" button here if numbering ever needs fixing (locked-in practices keep their number).</li>
        </ul>
      </GuideSection>

      <GuideSection title="Squad: Your Roster">
        <p>Squad is the single list of wrestlers every other page draws from — there is no other place in the app to "create" a wrestler.</p>
        <p className="sb xs" style={{ marginBottom: -4 }}>Three separate numbers, don't conflate them:</p>
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li><b>Weight</b> — the wrestler's actual recorded body weight (a plain number you update as it changes).</li>
          <li><b>Weight Class</b> — a dropdown, not free text, drawn from whichever Weight Class Set is that wrestler's team's default (Customize → Teams). If a wrestler is on more than one team, the dropdown offers the union of both teams' classes.</li>
          <li><b>Level</b> — required when you bring up a new wrestler (JV/Varsity-style tiering); editable afterward.</li>
        </ul>
        <p><b>Adding a wrestler</b> requires a Name and a Level before "+ Bring Up a Wrestler" is clickable; Weight, Weight Class, and Grade are optional at that point and can be filled in anytime via Edit.</p>
        <p><b>Multi-team wrestlers:</b> the checkboxes under Edit let one wrestler belong to more than one team (a Cup kid who also wrestles Elite, say) — they can't be removed from their last team, so there's always at least one.</p>
        <p><b>Import/export:</b> the CSV tools accept either your own simple format (Name, Teams, Weight Class, Active) or a 25-column club registration export (Team, First, Last, DOB, …, Weight, …) — the app detects which by column count. Importing matches existing wrestlers by full name and updates them rather than duplicating.</p>
        <p className="sb xs" style={{ marginBottom: -4 }}>Where Squad shows up elsewhere:</p>
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li>A <b>Weigh-In Sheet</b>'s "Populate from Squad" pulls in every active wrestler on the sheet's team(s), pre-filling each one's section using their <i>current</i> Squad Weight Class — but that's a one-time copy, not a live link; changing it on the sheet afterward never edits Squad, and editing Squad afterward never reshuffles a sheet that already has that wrestler on it.</li>
          <li>A <b>Dual Meet</b>'s bout rows and <b>Competition weigh-ins</b> offer Squad names via autocomplete and default a wrestler's competition weight to their Squad Weight.</li>
          <li><b>Practices and Competitions</b> filter which wrestlers show up (e.g. the Weigh-Ins list on a Competition) to only those active and on that competition's team.</li>
        </ul>
        <p className="muted">Best practice: keep Weight current for your active roster — it's the seed value nearly every downstream sheet starts from, so an out-of-date number there means re-typing it in three places on meet day instead of one.</p>
      </GuideSection>

      <GuideSection title="Playbook: Your Curriculum">
        <p>Playbook is your library of techniques, drills, and concepts — the "what" that gets scheduled into Practice Plans. Every item has three levels of grouping:</p>
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li><b>Position</b> — the broad phase (e.g. "Neutral Position," "Top Position," "Warm Up / Indy Drills").</li>
          <li><b>Situation</b> — the concept grouping within a Position (e.g. "Neutral – Offense").</li>
          <li><b>Structure</b> — how it's run in practice: Warm Up, Teach, Drill, Live, Break, or Game — shown as a colored pill everywhere the item appears.</li>
        </ul>
        <p>Each item can carry <b>Cues</b> (bulleted coaching points), a <b>Why</b>, and <b>Common Errors</b>, and Position/Situation values aren't a fixed list — they're whatever you've actually used, ordered via <b>Organize Categories</b> (drag-and-drop custom ordering, applied everywhere Position/Situation/Structure are shown or filtered).</p>
        <p><b>Connection to Practice Plans:</b> when you add a row to a Practice Plan, you either pick an existing Playbook item (pulling in its name, cues, and category automatically) or type an ad-hoc one-off. Each row also has its own <b>Teaching Cues / Progression</b> rich-text box — separate from the Playbook item's own Cues — for what you actually want to say <i>that day</i>; it auto-starts with a bullet point the moment you click into it.</p>
        <p>Import/export works the same way as Squad: CSV in, CSV out, matched by item name on import.</p>
      </GuideSection>

      <GuideSection title="Practice Plans: Where Team + Playbook Meet">
        <p>A practice belongs to exactly one <b>Team</b> and one <b>date</b>, and is built as a sequence of rows pulled from <b>Playbook</b> (or typed ad-hoc). Two sub-tabs: <b>Plans</b> (everything upcoming or in progress) and <b>Archive</b> (reconciled practices — see below).</p>
        <p className="sb xs" style={{ marginBottom: -4 }}>Two states, shown as a pill everywhere a practice appears:</p>
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li><b>Building the Plan</b> — still editable, still being planned.</li>
          <li><b>Locked In</b> — reconciled after the fact as the record of what actually happened. Reconciled practices keep the practice number they were archived under even if you later renumber — the archive is a historical record, not a live plan.</li>
        </ul>
        <p><b>Team Baseline</b> (set in Customize) pre-fills a new practice's start/end time, location, and address for that team; <b>Duplicate</b> copies an existing plan's rows onto a new date (defaults to +7 days) with the practice number auto-incremented — the fastest way to build next week's plan from a recurring structure.</p>
        <p><b>Numbering runs per team, per season.</b> The season boundary is September 1 – August 31 (this page shows a "Season 2026–27"-style pill next to the date), and numbering restarts at #1 for each team on that date, independent of other teams' numbering.</p>
        <p><b>Connection to Command Center:</b> every practice you create shows up immediately on the calendar and in Look Ahead, color-coded by team.</p>
      </GuideSection>

      <GuideSection title="Command Center: Calendar, Look Ahead, Quick Links, and Team Events">
        <p>Command Center is the hub — it doesn't hold its own data, it visualizes Practices, Competitions, and Team Events from everywhere else.</p>
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li><b>Quick Links strip</b> — the links you set up in Customize, one click away (each shows the site's favicon in the app itself).</li>
          <li><b>Look Ahead</b> — the current week plus the next two (fixed Sunday–Saturday, not a rolling 21 days), filterable by Team, showing every practice, competition, and team event in that window with one click through to its detail.</li>
          <li><b>Calendar grid</b> — the full month, click any day's <b>+</b> to add a Practice, Competition, or Event on that date. Adding a Competition here <b>automatically drafts its Weigh-In Sheet</b> in the background — pre-populated from that team's active Squad roster — so there's no separate step to remember; open the competition and the sheet is already waiting under "Open Weigh-In Sheet."</li>
          <li><b>Team Events</b> — for anything on the calendar that's neither a practice nor a competition: Parents Meetings, fundraisers, team gatherings, banquets, and the like. Unlike a Practice or Competition, an Event's Team field can be set to "All Teams" since these often apply to the whole program. There's no separate plan or results to hold, so an event is edited and deleted right in its calendar preview rather than on its own page.</li>
        </ul>
        <p className="muted">Use the Team filter (on Look Ahead and, via each day's pill, on the grid) to check one team's schedule in isolation when you're running more than one.</p>
      </GuideSection>

      <GuideSection title="Competitions and Results">
        <p>A Competition is either a <b>Dual Meet</b> or a <b>Tournament</b>, and the two track very different results:</p>
        <p><b>Dual Meet — one competition can hold several duals.</b> A tri- or quad-meet is one Competition with multiple duals inside it ("+ Add Dual"), not several separate calendar entries. Each dual has:</p>
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li>Its own opponent name, Your Score / Opponent Score, and notes — with a Win/Loss/Tie pill on the dual itself and an aggregate "Duals 2–1" record pill on the Competition header once more than one dual has scores.</li>
          <li>A <b>bout table</b>, one row per weight class in that dual's Weight Class Set: your wrestler, their wrestler, result, and win type (pin/tech fall/major/decision/forfeit/injury default/DQ). Filling in just the two names ahead of time works as a <b>line-up / match-up sheet</b>; add the result and win type after the match. Switching the dual's weight-class list reconciles the table — existing rows for classes still in the list are kept, new classes get blank rows.</li>
          <li><b>Exhibitions</b> — an open-ended add/remove list, not tied to the fixed weight-class lineup and never counted toward the score, for extra bouts coordinated outside the lineup.</li>
          <li>Team score is always a manual entry, never auto-calculated from win types — scoring rules vary too much by league to get right automatically, and you may need to hand-adjust it anyway.</li>
        </ul>
        <p><b>Tournament — one team-wide table.</b> A row per weight class: wrestler, placement, wins, losses — plus an overall Team Score and Team Placement ("3rd of 12"), shown as a "Place: …" pill on the header. The Wrestler field offers the same roster-name autocomplete as a dual's bout rows, so a name is spelled the same way whether it comes from a dual or a tournament — that consistency is what lets the Competitions tab roll up one wrestler's record across both.</p>
        <p><b>Connection to Weigh-In Sheets:</b> every Competition auto-drafts a linked Weigh-In Sheet the moment it's created (see Command Center, above) — open the Competition and it's right there under "Open Weigh-In Sheet," pre-populated from that team's Squad.</p>
        <p><b>Connection to Squad:</b> the Weigh-Ins card on a Competition lists every active wrestler on that team for recording their actual weigh-in weight/class/notes; bout and result rows autocomplete against Squad names.</p>
      </GuideSection>

      <GuideSection title="Competitions Tab: The Season Rollup">
        <p>
          The <b>Competitions</b> tab (top nav) is a different page from any one Competition's own detail page — it
          pools every competition in a season into one view, so you can see the season's overall record without
          opening each meet individually:
        </p>
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li><b>Dual Meet Record</b> — the team's pooled Win-Loss-Tie across every dual in every Dual Meet competition that season. A Dual Meet competition scheduled on the calendar but not yet opened to add its duals still shows up here as "Scheduled — no duals added yet," rather than silently disappearing until results are entered.</li>
          <li><b>Tournament Placements</b> — every tournament that season with its date, team score, and placement.</li>
          <li><b>Individual Records</b> — per-wrestler Dual and Tournament win/loss totals (and their combined Total), plus their tournament placements, matched by name across both kinds of competition.</li>
        </ul>
        <p>A <b>Season</b> dropdown (September 1 – August 31, same boundary as practice numbering) and, if you run more than one team, a <b>Team</b> filter narrow the rollup — default is the current season and every team combined.</p>
      </GuideSection>

      <GuideSection title="Weigh-In Sheets">
        <p>A Weigh-In Sheet can exist two ways: <b>auto-drafted</b> when you create a Competition (see above), or created directly from the <b>Weigh-In</b> tab for a standalone event. The standalone "+ New Weigh-In" form lets you pick:</p>
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li><b>Which team(s)' roster to pull from</b> — check one, several, or leave all unchecked for every team.</li>
          <li><b>Which Weight Class Set to use</b> — a saved set (from Customize), or a hand-typed custom list just for this one sheet, without touching the library or anyone's team default.</li>
        </ul>
        <p>The <b>Upcoming Weigh-Ins</b> list is sorted nearest date first. Each sheet's roster is grouped into weight-class sections (from its own weight-class list) plus an <b>Extra Wrestlers</b> section for anyone outside the assigned lineup. A wrestler already in a class section only shows Weight and Level on their row — the section heading already says the class, so it isn't repeated; a Class dropdown only appears in Extra Wrestlers, since that's the one place it isn't already implied and is how you'd assign one.</p>
        <p>"<b>Populate from Squad</b>" adds anyone missing, defaulting their class from Squad's current Weight Class — a one-time copy you can freely edit afterward. <b>Scratch</b> removes someone from this event without touching Squad; <b>Archive</b> makes a sheet read-only once the event has passed. Export to CSV or Print/Save as PDF for a physical copy at the scale.</p>
      </GuideSection>

      <GuideSection title="Hall of Fame: The One Deliberately Disconnected Page">
        <p>Hall of Fame is a permanent record of past champions (Intersectional/State, Section Qualifiers, Sectional Class champs), entered directly — name, weight, years. It's the one page that doesn't read from Squad or auto-populate from anything: a Hall of Fame entry survives a roster wipe, a season reset, or a wrestler graduating and being marked inactive, because it isn't <i>linked</i> to that wrestler's live Squad record at all, just a historical note that happens to share a name. Add entries by hand each season as results come in; nothing else in the app will ever silently create or remove one for you.</p>
      </GuideSection>

      <GuideSection title="Documents: A Shared File Library">
        <p>Documents is a central place for files coaches upload once and come back to repeatedly — handbooks, waiver forms, roster templates, anything that doesn't change often but needs to be easy to find. Upload a file and it's immediately available to every signed-in coach; download it again from any device, any time. Unlike every other page, Documents stores the files themselves in a separate Supabase Storage bucket rather than the shared app data — only each file's name, size, and upload info live alongside the rest of the app's data, which is what keeps uploading a large PDF from making every other edit in the app slower to save.</p>
      </GuideSection>

      <GuideSection title="Features That Cut Across Every Page">
        <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
          <li><b>Autosave, no Save button.</b> Every field saves on blur (click away) or on change — there's no explicit Save/Cancel step to remember, and no risk of losing an edit by navigating away mid-form.</li>
          <li><b>Undo toast.</b> A destructive action (deleting a wrestler, a dual, a weigh-in sheet, a team event) shows a brief "Undo" toast that restores the exact prior state — use it instead of manually re-entering anything if you delete the wrong thing.</li>
          <li><b>Global Search</b> (top nav) searches wrestlers, practices, competitions, team events, weigh-in sheets, and history records at once and jumps straight to the match — a wrestler result scrolls to and highlights their row on Squad (clearing any team filter in the way); practices, competitions, and weigh-in sheets open their own page; team events and history jump to Command Center or Hall of Fame. Faster than drilling down through tabs when you know a name.</li>
          <li><b>Multi-coach sync.</b> When signed in, MatPlan's data lives in one shared record that updates live for every signed-in coach — changes made on one device appear on another within about a second, no manual refresh or export/import needed. Invite additional coaches from the sign-in area.</li>
          <li><b>Print / Save as PDF</b> is available on Practice Plans, Weigh-In Sheets, and the Playbook — formatted to fit the page for a physical copy at the mat.</li>
          <li><b>CSV import/export</b> on Squad and Playbook round-trips through spreadsheet software for bulk edits or club-registration imports.</li>
          <li><b>Contrast guardrail</b> in Customize warns if your chosen Text and Background colors are too close to read comfortably (below the WCAG 4.5:1 ratio).</li>
        </ul>
      </GuideSection>

      <GuideSection title="Quick Reference">
        <table>
          <thead><tr><th>I want to…</th><th>Go to</th></tr></thead>
          <tbody>
            <tr><td>Set up a new season's teams and their weight classes</td><td>Customize → Teams, Weight Class Sets</td></tr>
            <tr><td>Add or update a wrestler</td><td>Squad</td></tr>
            <tr><td>Build next week's practice</td><td>Practice Plans → Duplicate, or Command Center → day's <b>+</b></td></tr>
            <tr><td>Add a technique/drill to the curriculum</td><td>Playbook → + New Concept/Skill</td></tr>
            <tr><td>Schedule a meet or tournament</td><td>Command Center → day's <b>+</b> → Competition (weigh-in sheet drafts itself)</td></tr>
            <tr><td>Schedule a parents meeting, fundraiser, or team gathering</td><td>Command Center → day's <b>+</b> → Event</td></tr>
            <tr><td>Set up a tri-meet</td><td>The Competition's page → + Add Dual, once per opponent</td></tr>
            <tr><td>Print a weigh-in sheet for the mat</td><td>Weigh-In → open the sheet → Print / Save as PDF</td></tr>
            <tr><td>Record who won at what weight</td><td>The Competition → its dual's bout table (Dual) or Tournament Results table</td></tr>
            <tr><td>See the season's overall dual record, placements, and individual stats</td><td>Competitions</td></tr>
            <tr><td>Look up a champion from three years ago</td><td>Hall of Fame, or Global Search</td></tr>
            <tr><td>See what's coming up this week and next two</td><td>Command Center → Look Ahead</td></tr>
            <tr><td>Roll into a new season</td><td>Nothing to do — numbering resets automatically every Sept 1; Customize → Teams → "Renumber Practices by Team" to fix historical numbering</td></tr>
          </tbody>
        </table>
        <p className="muted">
          <b>Recommended seasonal workflow:</b> set up Teams and Weight Class Sets once in Customize → build out Squad
          as tryouts finalize → keep Playbook growing as you plan (most coaches add items the first time they're
          needed, not all up front) → use Team Baseline once your practice schedule stabilizes so new practices need
          almost no re-typing → let Competitions auto-draft their weigh-in sheets and fill in results as each event
          happens, rather than batching it — the sooner a dual's bout table is filled in, the more useful it is as
          next practice's game plan too.
        </p>
      </GuideSection>
    </div>
  );
}

/* ============================== SETTINGS ============================== */

function SettingsPage() {
  const { state, api } = useApp();
  const p = state.program;
  const [font, setFont] = useState(p.fontFamily);
  const [text, setText] = useState(p.textColor);
  const [bg, setBg] = useState(p.backgroundColor);
  const [accent, setAccent] = useState(p.accentColor);
  const fileInputRef = useRef(null);

  function onLogoFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => api.updateLogo(String(reader.result));
    reader.readAsDataURL(file);
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <div className="hdr"><h1 className="b" style={{ fontSize: 17 }}>Customize Appearance</h1></div>
      </div>

      <div className="card pad">
        <span className="seclbl">Team Logo</span>
        <div className="row gap2 wrapf" style={{ marginTop: 8 }}>
          {p.logoDataUrl ? (
            <img src={p.logoDataUrl} alt="Team logo" style={{ height: 48, maxWidth: 160, objectFit: "contain" }} />
          ) : (
            <span className="muted xs">No logo uploaded.</span>
          )}
          <input ref={fileInputRef} type="file" accept="image/*" onChange={onLogoFile} className="xs" />
          {p.logoDataUrl && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => { api.updateLogo(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
            >
              Remove Logo
            </button>
          )}
        </div>
      </div>

      <div className="card pad">
        <span className="seclbl">Font</span>
        <div style={{ marginTop: 8, maxWidth: 280 }}>
          <select className="inp" value={font} onChange={(e) => setFont(e.target.value)}>
            {FONT_OPTIONS.map((f) => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}
          </select>
        </div>
        <p className="xs" style={{ marginTop: 10, fontFamily: font }}>The quick brown fox jumps over the lazy dog.</p>
      </div>

      <ColorPicker label="Text Color" value={text} onChange={setText} />
      <ColorPicker label="Background Color" value={bg} onChange={setBg} />
      <ColorPicker label="Accent Color (header, tabs, buttons)" value={accent} onChange={setAccent} />

      <div className="card pad row gap2 wrapf">
        <button
          className="btn btn-g"
          onClick={() => api.updateTheme({ fontFamily: font, textColor: text, backgroundColor: bg, accentColor: accent })}
        >
          Save Changes
        </button>
        {contrastRatio(text, bg) < 4.5 && (
          <p className="xs" style={{ color: "var(--tone-amber-color)", flexBasis: "100%" }}>
            Low contrast between Text Color and Background Color ({contrastRatio(text, bg).toFixed(1)}:1) — text may be
            hard to read. WCAG recommends at least 4.5:1.
          </p>
        )}
        <ConfirmButton
          label="Reset to Defaults"
          className="btn btn-ghost"
          confirmLabel="Reset"
          message="Reset font, colors, and logo?"
          onConfirm={() => {
            api.resetTheme();
            setFont(THEME_DEFAULTS.fontFamily);
            setText(THEME_DEFAULTS.textColor);
            setBg(THEME_DEFAULTS.backgroundColor);
            setAccent(THEME_DEFAULTS.accentColor);
          }}
        />
      </div>

      <TeamsCard />
      <WeightClassSetsCard />

      <QuickLinksCard />

      {supabaseEnabled && (
        <div className="card pad">
          <span className="seclbl">Coaches</span>
          <p className="muted xs" style={{ marginTop: 6, marginBottom: 8 }}>
            Invite another coach to this shared workspace. They'll get an email to set their password.
          </p>
          <InviteCoach />
        </div>
      )}

      <div className="card pad">
        <span className="seclbl">Program Data</span>
        <p className="muted xs" style={{ marginTop: 6, marginBottom: 8 }}>
          Everything you enter is saved in this app. Resetting reloads the seeded syllabus and championship history and
          erases practices, roster, and weigh-ins.
        </p>
        <ConfirmButton
          label="Reset All Data"
          confirmLabel="Erase Everything"
          message="Erase all practices, roster, and weigh-ins?"
          onConfirm={() => api.resetAllData()}
        />
      </div>
    </div>
  );
}

/**
 * Teams are levels within one program — they share the syllabus, the
 * championship history, and this theme. Only rosters and schedules are
 * per-team, which is why this lives in Settings and not behind auth.
 */
function TeamsCard() {
  const { state, api } = useApp();
  const [newName, setNewName] = useState("");
  const teams = [...state.teams].sort((a, b) => a.order - b.order);

  const counts = (teamId) => ({
    wrestlers: state.wrestlers.filter((w) => onRosterOf(w, teamId)).length,
    practices: state.practices.filter((p) => p.teamId === teamId).length,
  });


  function add() {
    if (!newName.trim()) return;
    api.createTeam(newName);
    setNewName("");
  }

  return (
    <div className="card">
      <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Teams</h2></div>
      <div className="divide">
        {teams.map((t) => {
          const c = counts(t.id);
          const fallback = teams.find((x) => x.id !== t.id);
          return (
            <div key={t.id} className="pad row between wrapf gap2" style={{ alignItems: "flex-start" }}>
              <div className="row gap2">
                <input
                  type="color"
                  value={teamColor(t)}
                  title="Team color"
                  onChange={(e) => api.updateTeam(t.id, { color: e.target.value })}
                  style={{ width: 32, height: 30, padding: 0, border: "1px solid var(--line)", borderRadius: 6 }}
                />
                <input
                  className="inp"
                  style={{ maxWidth: 240 }}
                  value={t.name}
                  onChange={(e) => api.updateTeam(t.id, { name: e.target.value })}
                />
              </div>
              <div className="row gap2 wrapf">
                <span className="muted xs">{c.wrestlers} wrestlers · {c.practices} practices</span>
                <TeamBaseline team={t} />
                <TeamWeightClasses team={t} />
                <TeamScheduleGenerator team={t} />
                {teams.length > 1 && (
                  <ConfirmButton
                    label="Delete"
                    confirmLabel="Delete & Move"
                    message={`Move its wrestlers and practices to ${fallback.name}?`}
                    onConfirm={() => api.deleteTeam(t.id, fallback.id)}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="pad row gap2 wrapf">
        <input
          className="inp"
          style={{ maxWidth: 240 }}
          placeholder="Team name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <button className="btn btn-g btn-sm" onClick={add}>+ Add Team</button>
      </div>
      <div className="pad" style={{ paddingTop: 0 }}>
        <p className="muted xs" style={{ marginBottom: 8 }}>
          Practice numbering runs separately per team and restarts at #1 each new season (Sept 1–Aug 31). Deleting a
          team moves its wrestlers, practices, competitions, and weigh-in sheets to another team rather than erasing them.
        </p>
        <ConfirmButton
          label="Renumber Practices by Team"
          className="btn btn-ghost btn-sm"
          confirmLabel="Renumber"
          message="Renumber each team's practices 1–n by date, restarting at 1 each season (Sept 1–Aug 31)? Locked In practices keep their numbers."
          onConfirm={() => api.renumberAllPractices()}
        />
      </div>
    </div>
  );
}

/**
 * Managed here rather than on the Dashboard so adding or editing a link
 * doesn't clutter the daily view — the Dashboard only ever shows the
 * resulting list, read-only.
 */
function QuickLinksCard() {
  const { state, api, showUndoToast } = useApp();
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const links = state.links;

  function add() {
    if (!label.trim() || !url.trim()) return;
    api.createLink({ label, url });
    setLabel("");
    setUrl("");
  }

  return (
    <div className="card">
      <div className="hdr"><h2 className="sb" style={{ fontSize: 15 }}>Team Links</h2></div>
      {links.length > 0 && (
        <div className="divide">
          {links.map((l, i) => (
            <div key={l.id} className="pad row between wrapf gap2">
              <div className="row gap2 wrapf" style={{ flex: 1, minWidth: 0 }}>
                <img className="qlink-icon" src={faviconFor(l.url)} alt="" onError={(e) => { e.target.style.display = "none"; }} />
                <input
                  className="inp"
                  style={{ maxWidth: 200 }}
                  value={l.label}
                  onChange={(e) => api.updateLink(l.id, { label: e.target.value })}
                />
                <input
                  className="inp"
                  style={{ maxWidth: 260 }}
                  value={l.url}
                  onChange={(e) => api.updateLink(l.id, { url: e.target.value })}
                />
              </div>
              <div className="row gap2">
                <button className="btn btn-ghost btn-sm iconbtn" disabled={i === 0} title="Move up" aria-label="Move up" onClick={() => api.moveLink(l.id, "up")}>↑</button>
                <button className="btn btn-ghost btn-sm iconbtn" disabled={i === links.length - 1} title="Move down" aria-label="Move down" onClick={() => api.moveLink(l.id, "down")}>↓</button>
                <ConfirmButton
                  label="Remove"
                  message={`Remove "${l.label}" from Team Links?`}
                  onConfirm={() => {
                    const snapshot = state;
                    api.removeLink(l.id);
                    showUndoToast(`"${l.label}" removed from Team Links`, snapshot);
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="pad row gap2 wrapf">
        <input
          className="inp"
          style={{ maxWidth: 200 }}
          placeholder="Label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <input
          className="inp"
          style={{ maxWidth: 260 }}
          placeholder="https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <button className="btn btn-g btn-sm" onClick={add}>+ Add Link</button>
      </div>
      <div className="pad" style={{ paddingTop: 0 }}>
        <p className="muted xs">
          Shown on the Command Center for one-click access to resources outside the app — team calendars, rosters on other
          sites, handbooks, and the like.
        </p>
      </div>
    </div>
  );
}

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Fills a stretch of season with a team's repeating practice days. */
function TeamScheduleGenerator({ team }) {
  const { state, api } = useApp();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState([2, 4]); // Tue/Thu
  const [result, setResult] = useState(null);

  const last = state.practices
    .filter((p) => p.teamId === team.id)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const now = new Date();
  const dayAfter = last
    ? dateKey(new Date(parseDateOnly(last.date).getFullYear(), parseDateOnly(last.date).getMonth(), parseDateOnly(last.date).getDate() + 1))
    : todayStr();
  // Default through the end of the season's March.
  const marchYear = now.getMonth() > 2 ? now.getFullYear() + 1 : now.getFullYear();
  const [from, setFrom] = useState(dayAfter);
  const [to, setTo] = useState(dateKey(new Date(marchYear, 2, 31)));

  if (!open) {
    return <button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>Generate practices</button>;
  }

  return (
    <div className="ib pad" style={{ width: "100%", marginTop: 8 }}>
      <div className="row between wrapf gap2" style={{ marginBottom: 8 }}>
        <span className="sb xs">Repeat {team.name} practices</span>
        <button className="btn btn-ghost btn-sm iconbtn" onClick={() => { setOpen(false); setResult(null); }}>Done</button>
      </div>
      <div className="row gap2 wrapf" style={{ marginBottom: 8 }}>
        {WEEKDAY_LABELS.map((label, i) => (
          <label key={label} className="row gap2 xs" style={{ whiteSpace: "nowrap" }}>
            <input
              type="checkbox"
              checked={days.includes(i)}
              onChange={() => setDays((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))}
            />
            {label}
          </label>
        ))}
      </div>
      <div className="grid g2">
        <Field label="From"><input type="date" className="inp" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="Through"><input type="date" className="inp" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
      </div>
      <div className="row gap2 wrapf" style={{ marginTop: 10 }}>
        <ConfirmButton
          label="Create practices"
          className="btn btn-g btn-sm"
          confirmLabel="Create"
          message={`Add ${days.map((d) => WEEKDAY_LABELS[d]).join("/") || "—"} practices through ${to}?`}
          onConfirm={() => {
            if (!days.length) return "Pick at least one weekday.";
            if (!from || !to || from > to) return "Check the date range.";
            const n = api.generatePractices(team.id, from, to, days);
            setResult(n);
          }}
        />
        {result != null && (
          <span className="xs" style={{ color: "var(--tone-emerald-color)" }}>
            {result === 0 ? "Nothing to add — those dates already have practices." : `Added ${result} practices.`}
          </span>
        )}
      </div>
      <p className="muted xs" style={{ marginTop: 8 }}>
        Uses this team's baseline for time and venue. Dates that already have a practice are skipped.
      </p>
    </div>
  );
}

/**
 * A team's standing slot and room. New practices start from it, and it can be
 * pushed onto existing ones — either filling gaps or overwriting. Individual
 * practices are still edited on the dashboard or in Practice Plans.
 */
function TeamBaseline({ team }) {
  const { state, api } = useApp();
  const [open, setOpen] = useState(false);

  const field = (key) => `default${key[0].toUpperCase()}${key.slice(1)}`;
  const value = (key) => team[field(key)] || "";
  const set = (key) => (e) => api.updateTeam(team.id, { [field(key)]: e.target.value });
  const hasBaseline = BASELINE_FIELDS.some((k) => value(k).trim());
  const open2 = state.practices.filter((p) => p.teamId === team.id && !p.reconciledAt).length;

  const summary = [value("startTime") && `${value("startTime")}${value("endTime") ? `–${value("endTime")}` : ""}`, value("location")]
    .filter(Boolean)
    .join(" · ");

  if (!open) {
    return (
      <button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
        {hasBaseline ? `Baseline: ${summary || "set"}` : "Set baseline"}
      </button>
    );
  }

  return (
    <div className="ib pad" style={{ width: "100%", marginTop: 8 }}>
      <div className="row between wrapf gap2" style={{ marginBottom: 8 }}>
        <span className="sb xs">{team.name} baseline</span>
        <button className="btn btn-ghost btn-sm iconbtn" onClick={() => setOpen(false)}>Done</button>
      </div>
      <div className="grid g4">
        <Field label="Start Time"><input className="inp" placeholder="Start time (6:00 PM)" value={value("startTime")} onChange={set("startTime")} /></Field>
        <Field label="End Time"><input className="inp" placeholder="End time (7:15 PM)" value={value("endTime")} onChange={set("endTime")} /></Field>
        <Field label="Location"><input className="inp" placeholder="Location" value={value("location")} onChange={set("location")} /></Field>
        <Field label="Address"><input className="inp" placeholder="Street address" value={value("address")} onChange={set("address")} /></Field>
      </div>
      <p className="muted xs" style={{ marginTop: 8 }}>
        New practices for this team start from these. {open2
          ? `${open2} existing practice${open2 === 1 ? "" : "s"} can be updated:`
          : "No practices on deck to update yet."}
      </p>
      {open2 > 0 && (
        <div className="row gap2 wrapf" style={{ marginTop: 8 }}>
          <ConfirmButton
            label="Fill blanks only"
            className="btn btn-ghost btn-sm"
            confirmLabel="Fill"
            message={`Fill missing times and venue on ${open2} practice${open2 === 1 ? "" : "s"}?`}
            onConfirm={() => {
              if (!hasBaseline) return "Set a baseline value first.";
              api.applyTeamBaseline(team.id, true);
            }}
          />
          <ConfirmButton
            label="Overwrite all"
            className="btn btn-o btn-sm"
            confirmLabel="Overwrite"
            message={`Replace times and venue on all ${open2}? Locked In practices are skipped.`}
            onConfirm={() => {
              if (!hasBaseline) return "Set a baseline value first.";
              api.applyTeamBaseline(team.id, false);
            }}
          />
        </div>
      )}
    </div>
  );
}

/** Each team weighs in against its own bracket — a youth Cup roster and a
 * scholastic Elite roster don't share one. Edited as a single comma list
 * rather than one row per class, matching this app's other free-text
 * editors and keeping reordering (lightest to heaviest) a plain retype. */
/** A team's *default* weight-class set — used for its Squad roster's
 * Weight Class dropdown and as the starting point for a new Weigh-In
 * Sheet. The set itself lives in the shared library (WeightClassSetsCard,
 * below) so more than one team can share it, and any sheet can switch to
 * a different one — or a one-off custom list — without touching this. */
function TeamWeightClasses({ team }) {
  const { state, api } = useApp();
  const sets = state.weightClassSets || [];
  const currentSet = sets.find((s) => s.id === team.weightClassSetId);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
        Default Classes: {currentSet ? currentSet.name : "Unassigned"}
      </button>
    );
  }

  return (
    <div className="ib pad" style={{ width: "100%", marginTop: 8 }}>
      <div className="row between wrapf gap2" style={{ marginBottom: 8 }}>
        <span className="sb xs">{team.name} default weight classes</span>
        <button className="btn btn-ghost btn-sm iconbtn" onClick={() => setOpen(false)}>Done</button>
      </div>
      <Field label="Default set">
        <select
          className="inp"
          value={team.weightClassSetId || ""}
          onChange={(e) => api.updateTeam(team.id, { weightClassSetId: e.target.value || null })}
        >
          <option value="">Unassigned ({DEFAULT_WEIGHT_CLASSES.length}-class fallback)</option>
          {sets.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.classes.length})</option>)}
        </select>
      </Field>
      <p className="muted xs" style={{ marginTop: 8 }}>
        Fills the Weight Class options on this team's Squad roster and starts off a new Weigh-In Sheet — any sheet
        can still be switched to a different set, or a custom one-off list, from its own page. Manage the sets
        themselves below, under Weight Class Sets.
      </p>
    </div>
  );
}

/** The shared library of named weight-class sets — one league might use
 * different brackets than another (GRYWL vs. NYWAY), so a set is reusable
 * across teams rather than baked into one, and a Weigh-In Sheet can pick
 * any of them (or a hand-typed list) regardless of which team it's for. */
function WeightClassSetsCard() {
  const { state, api } = useApp();
  const sets = [...(state.weightClassSets || [])];
  const [newName, setNewName] = useState("");

  function add() {
    if (!newName.trim()) return;
    api.createWeightClassSet(newName, []);
    setNewName("");
  }

  return (
    <div className="card">
      <div className="hdr">
        <h2 className="sb" style={{ fontSize: 15 }}>Weight Class Sets</h2>
      </div>
      <div className="divide">
        {sets.map((s) => <WeightClassSetRow key={s.id} set={s} />)}
        {sets.length === 0 && (
          <div className="pad muted xs">No sets yet — add one below, or assign a team's Default Classes to create one.</div>
        )}
      </div>
      <div className="pad row gap2 wrapf">
        <input
          className="inp" style={{ maxWidth: 240 }} placeholder="Set name (e.g. GRYWL Rookie, NYWAY)"
          value={newName} onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <button className="btn btn-g btn-sm" onClick={add}>+ Add Set</button>
      </div>
      <p className="muted xs pad" style={{ paddingTop: 0 }}>
        Assign a set as a team's default under Teams, above, or pick one directly on any Weigh-In Sheet.
      </p>
    </div>
  );
}

function WeightClassSetRow({ set }) {
  const { state, api } = useApp();
  const [name, setName] = useState(set.name);
  const [text, setText] = useState(set.classes.join(", "));
  const usedByTeams = state.teams.filter((t) => t.weightClassSetId === set.id);

  function saveClasses() {
    const parsed = text.split(",").map((s) => s.trim()).filter(Boolean);
    api.updateWeightClassSet(set.id, { classes: parsed });
  }

  return (
    <div className="pad row gap2 wrapf" style={{ alignItems: "flex-start" }}>
      <input
        className="inp" style={{ maxWidth: 200 }} value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => api.updateWeightClassSet(set.id, { name })}
      />
      <input
        className="inp" style={{ flex: 1, minWidth: 240 }} placeholder="Comma-separated classes, lightest to heaviest"
        value={text} onChange={(e) => setText(e.target.value)} onBlur={saveClasses}
      />
      <ConfirmButton
        label="Delete"
        confirmLabel="Delete"
        message={
          usedByTeams.length
            ? `${usedByTeams.map((t) => t.name).join(", ")} default${usedByTeams.length === 1 ? "s" : ""} to this set — they'll fall back to the built-in list. Delete anyway?`
            : "Delete this weight class set?"
        }
        onConfirm={() => api.deleteWeightClassSet(set.id)}
      />
    </div>
  );
}

function ColorPicker({ label, value, onChange }) {
  return (
    <div className="card pad">
      <span className="seclbl">{label}</span>
      <div className="row gap2 wrapf" style={{ marginTop: 8 }}>
        {COLOR_SWATCHES.map((c) => (
          <button
            key={c.hex}
            title={c.name}
            onClick={() => onChange(c.hex)}
            style={{
              width: 26, height: 26, borderRadius: 6, background: c.hex,
              border: String(value).toLowerCase() === c.hex ? "2px solid var(--accent)" : "1px solid var(--line)",
              padding: 0,
            }}
          />
        ))}
        <span className="row gap2" style={{ marginLeft: 8 }}>
          <span className="muted xs">More Colors</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            style={{ width: 32, height: 26, padding: 0, border: "1px solid var(--line)", borderRadius: 6 }}
          />
        </span>
      </div>
    </div>
  );
}

/* ============================== ROOT ============================== */

function Screen() {
  const { view } = useApp();
  switch (view.tab) {
    case "syllabus":
      return view.sub === "organize" ? <OrganizeCategoriesPage /> : <SyllabusPage />;
    case "practice":
      if (view.sub === "detail") return <PracticeEditor key={view.id} practiceId={view.id} />;
      if (view.sub === "archive") return <ArchivePage />;
      if (view.sub === "tracker") return <SkillsTrackerPage />;
      return <PracticeListPage />;
    case "roster":
      return <RosterPage highlightId={view.id} />;
    case "weighin":
      return view.sub === "detail" ? <WeighInSheetForm key={view.id} sheetId={view.id} /> : <WeighInListPage />;
    case "competitions":
      return <CompetitionsSummaryPage />;
    case "history":
      return <HistoryPage />;
    case "documents":
      return <DocumentsPage />;
    case "settings":
      return <SettingsPage />;
    case "guide":
      return <UserGuidePage />;
    case "dashboard":
    default:
      if (view.sub === "competition") return <CompetitionDetail key={view.id} competitionId={view.id} />;
      if (view.sub === "practiceday") return <PracticeDayPage key={view.id} practiceId={view.id} />;
      return <Dashboard />;
  }
}

function MatPlan() {
  const { state, update, loaded } = usePersistentState();
  const api = useMemo(() => makeApi(update), [update]);
  const [view, setView] = useState({ tab: "dashboard" });
  const go = React.useCallback((tab, sub, id) => {
    setView({ tab, sub, id });
    if (typeof window !== "undefined" && window.scrollTo) window.scrollTo(0, 0);
  }, []);

  // A brief "Removed — Undo" toast after a delete. showUndoToast takes a
  // snapshot of state from just before the delete; Undo restores that whole
  // snapshot rather than re-inserting the one record, so it's correct
  // regardless of which delete it's covering (a practice's cascading
  // weigh-in-sheet unlink included) at the cost of also reverting any other
  // edit made in the few seconds the toast is up — an acceptable trade for
  // a lightweight, universal undo.
  const [undo, setUndo] = useState(null);
  const undoTimer = useRef(null);
  const showUndoToast = React.useCallback((message, snapshot) => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndo({ message, snapshot });
    undoTimer.current = setTimeout(() => setUndo(null), 7000);
  }, []);
  const undoLast = React.useCallback(() => {
    setUndo((cur) => {
      if (cur) {
        if (undoTimer.current) clearTimeout(undoTimer.current);
        update(() => cur.snapshot);
      }
      return null;
    });
  }, [update]);

  if (!loaded || !state) {
    return (
      <div className="mp">
        <style>{CSS}</style>
        <div className="wrap"><div className="card pad muted">Taking the mat…</div></div>
      </div>
    );
  }

  const p = state.program;
  const rootStyle = {
    fontFamily: `${p.fontFamily}, "Segoe UI", system-ui, -apple-system, Arial, sans-serif`,
    "--text": p.textColor,
    "--bg": p.backgroundColor,
    "--accent": p.accentColor,
  };

  return (
    <AppCtx.Provider value={{ state, api, view, go, showUndoToast }}>
      <div id="mp-root" className="mp" style={rootStyle} onFocus={selectOnFocus}>
        <style>{CSS}</style>
        <div className="wrap">
          <AppHeader logoDataUrl={p.logoDataUrl} />
          <TabNav />
          <Screen />
        </div>
        {undo && (
          <div className="undo-toast no-print" role="status">
            <button className="btn btn-g btn-sm" title={undo.message} aria-label={`Undo: ${undo.message}`} onClick={undoLast}>Undo</button>
          </div>
        )}
      </div>
    </AppCtx.Provider>
  );
}

export default MatPlan;
