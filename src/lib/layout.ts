import type { Category, Org, TimelineEvent, Importance } from './types';
import { CATEGORY_META } from './types';
import type { DensityScale } from './timeScale';

export interface Filters {
  categories: Set<Category>;
  orgs: Set<Org>; // empty set = all orgs
  minImportance: Importance;
  query: string;
}

export const ZOOM_LEVELS = [1, 1.6, 2.5, 4, 6.5] as const;

/** Default view shows major events (importance >= 2); minor ones appear once zoomed in. */
export function importanceForZoom(zoom: number, showAll: boolean): Importance {
  if (showAll) return 1;
  if (zoom >= 1.6) return 1;
  return 2;
}

export function applyFilters(events: TimelineEvent[], f: Filters): TimelineEvent[] {
  const q = f.query.trim().toLowerCase();
  return events.filter((e) => {
    if (!f.categories.has(e.category)) return false;
    if (f.orgs.size > 0 && !f.orgs.has(e.org)) return false;
    if (e.importance < f.minImportance) return false;
    if (q) {
      const hay = `${e.title} ${e.short} ${e.tags?.join(' ') ?? ''} ${e.org}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export type LabelSlot = 0 | 1 | 2; // 0 = beside the marker, 1 = above, 2 = below

export interface PlacedLabel {
  event: TimelineEvent;
  slot: LabelSlot;
  /** true when the label is right-aligned to the left of the marker */
  flip: boolean;
  /** the width budget this placement was reserved with, in px — the DOM must
   * be capped to this (via inline max-width) or a wide title can visually
   * spill past the space the layout accounted for and collide with the next. */
  maxWidth: number;
}

interface Placement {
  slot: LabelSlot;
  flip: boolean;
}

/** Placement preference: run right from the marker first, then left of it. */
const PLACEMENTS: Placement[] = [
  { slot: 0, flip: false },
  { slot: 1, flip: false },
  { slot: 2, flip: false },
  { slot: 1, flip: true },
  { slot: 2, flip: true },
  { slot: 0, flip: true },
];

export interface Placed {
  key: string; // stable key for animation
  x: number;
  lane: number;
  events: TimelineEvent[];
  lead: TimelineEvent; // most important event under the marker
  /** single = one event, stack = a few sharing a date, cluster = collapsed counter */
  kind: 'single' | 'stack' | 'cluster';
  labels: PlacedLabel[];
}

/** Events within this many pixels are drawn as one stacked marker. */
const SAME_X_PX = 7;
/** A stack larger than this shows a counter instead of a label per event. */
const MAX_STACK_LABELS = 3;
/** Narrowest a label may be squeezed before its marker folds into a counter. */
const MIN_LABEL_PX = 116;

/** Row order preferred when one marker carries several labels. */
const STACK_ROWS: Record<number, LabelSlot[]> = {
  1: [1],
  2: [1, 2],
  3: [1, 0, 2],
};

type Kind = Placed['kind'];

/**
 * Lay markers out along a lane.
 *
 * Events sharing a date become one stacked marker that still shows a label per
 * event, above and below the lane. Everything else is swept left to right and
 * given the first free row; a marker that cannot get one folds into its
 * neighbour as a counter, which opens a picker rather than hiding the events.
 */
export function placeEvents(events: TimelineEvent[], scale: DensityScale, labelPx = 190): Placed[] {
  const byLane = new Map<number, TimelineEvent[]>();
  for (const e of events) {
    const lane = CATEGORY_META[e.category].lane;
    if (!byLane.has(lane)) byLane.set(lane, []);
    byLane.get(lane)!.push(e);
  }

  const out: Placed[] = [];
  for (const [lane, list] of byLane) {
    // 1. events on the same date (or the same pixel) share one marker
    const stacks: { x: number; events: TimelineEvent[] }[] = [];
    for (const e of list) {
      const x = scale.x(e.date);
      const last = stacks[stacks.length - 1];
      if (last && x - last.x <= SAME_X_PX) last.events.push(e);
      else stacks.push({ x, events: [e] });
    }

    // 2. sweep left to right; each row remembers how far right it is spoken for
    const rowEnd: number[] = [-Infinity, -Infinity, -Infinity];
    interface Entry {
      x: number;
      events: TimelineEvent[];
      kind: Kind;
      labels: PlacedLabel[];
      rowEndBefore: number[];
    }
    const entries: Entry[] = [];

    // The reserved content width (no gutter) — this is what the DOM's
    // max-width must also be capped to, or a long title can render wider
    // than the row space the layout math accounted for and collide anyway.
    const contentWidthOf = (event: TimelineEvent, budget: number, text?: string) =>
      estimateLabelWidth(text ?? event.title, event.importance, budget);

    /** Try to give every label of one marker a free row. */
    const attempt = (x: number, events: TimelineEvent[], kind: Kind, nextX: number, prevX: number): PlacedLabel[] | null => {
      const stacked = kind === 'stack';
      const gap = stacked ? 20 : 14;
      // a label running right stops short of the next marker, and vice versa
      const rightBudget = Math.min(labelPx, Math.max(MIN_LABEL_PX, nextX - x - gap - 26));
      const leftBudget = Math.min(labelPx, Math.max(MIN_LABEL_PX, x - prevX - gap - 26));
      const ordered = [...events].sort((a, b) => b.importance - a.importance);
      const rows = kind === 'stack' ? (STACK_ROWS[ordered.length] ?? STACK_ROWS[3]) : null;
      const text = kind === 'cluster' ? `${events.length} events` : undefined;
      const labelled = kind === 'cluster' ? [ordered[0]] : ordered;

      const staged: { row: LabelSlot; end: number }[] = [];
      const rowFree = (row: LabelSlot, from: number) => from >= Math.max(rowEnd[row], ...staged.filter((s) => s.row === row).map((s) => s.end), -Infinity);
      const labels: PlacedLabel[] = [];

      for (let k = 0; k < labelled.length; k++) {
        const event = labelled[k];
        // a stack needs each of its labels to head straight for a distinct row;
        // a single marker or a counter just wants whatever placement is free,
        // beside the marker first, same as before.
        const preferred = rows?.[k];
        const order: Placement[] = preferred == null ? PLACEMENTS : [
          ...PLACEMENTS.filter((pl) => pl.slot === preferred),
          ...PLACEMENTS.filter((pl) => pl.slot !== preferred),
        ];
        let done: PlacedLabel | null = null;
        for (const pl of order) {
          const cw = contentWidthOf(event, pl.flip ? leftBudget : rightBudget, text);
          const w = cw + 16; // gutter reserved between neighbouring labels
          const box = pl.flip
            ? { from: (pl.slot === 0 ? x - gap : x + 6) - w, to: pl.slot === 0 ? x - gap : x + 6 }
            : { from: pl.slot === 0 ? x + gap : x - 6, to: (pl.slot === 0 ? x + gap : x - 6) + w };
          // a label level with the lane must not cover a neighbouring marker
          if (pl.slot === 0 && !pl.flip && nextX < box.to + 10) continue;
          if (pl.slot === 0 && pl.flip && prevX > box.from - 10) continue;
          if (!rowFree(pl.slot, box.from)) continue;
          staged.push({ row: pl.slot, end: box.to });
          done = { event, slot: pl.slot, flip: pl.flip, maxWidth: Math.round(cw) };
          break;
        }
        if (!done) return null;
        labels.push(done);
      }
      for (const st of staged) rowEnd[st.row] = Math.max(rowEnd[st.row], st.end);
      return labels;
    };

    const commit = (x: number, events: TimelineEvent[], kind: Kind, labels: PlacedLabel[], rowEndBefore: number[]) => {
      entries.push({ x, events, kind, labels, rowEndBefore });
    };

    for (let i = 0; i < stacks.length; i++) {
      const nextX = stacks[i + 1]?.x ?? Infinity;
      let x = stacks[i].x;
      let events = stacks[i].events;
      let kind: Kind = events.length > MAX_STACK_LABELS ? 'cluster' : events.length > 1 ? 'stack' : 'single';
      let prevX = stacks[i - 1]?.x ?? -Infinity;
      let before = [...rowEnd];

      let labels = attempt(x, events, kind, nextX, prevX);
      // a stack that will not fit is worth more as a counter than as a collision
      if (!labels && kind === 'stack') {
        kind = 'cluster';
        labels = attempt(x, events, kind, nextX, prevX);
      }
      // still nothing: fold into the marker on the left and try again as one counter
      while (!labels && entries.length > 0) {
        const prev = entries.pop()!;
        rowEnd.splice(0, 3, ...prev.rowEndBefore);
        before = [...prev.rowEndBefore];
        events = [...prev.events, ...events];
        x = (prev.x + x) / 2;
        kind = 'cluster';
        prevX = entries[entries.length - 1]?.x ?? -Infinity;
        labels = attempt(x, events, kind, nextX, prevX);
      }
      if (!labels) {
        // nothing to fold into: put the counter above and move on, squeezed
        // down to the narrowest a label is allowed to get
        const lead = [...events].sort((a, b) => b.importance - a.importance)[0];
        const text = events.length > 1 ? `${events.length} events` : undefined;
        labels = [{ event: lead, slot: 1, flip: false, maxWidth: Math.round(contentWidthOf(lead, MIN_LABEL_PX, text)) }];
      }
      commit(x, events, kind, labels, before);
    }

    for (const en of entries) {
      const lead = [...en.events].sort((a, b) => b.importance - a.importance)[0];
      const prefix = en.kind === 'cluster' ? 'c' : en.kind === 'stack' ? 's' : '';
      out.push({
        key: en.events.length === 1 ? en.events[0].id : `${prefix}:${en.events.map((e) => e.id).join('+')}`,
        x: en.x,
        lane,
        events: en.events,
        lead,
        kind: en.kind,
        labels: en.labels,
      });
    }
  }
  return out;
}

/** Rough rendered width of a marker label, used for collision avoidance. */
function estimateLabelWidth(title: string, importance: Importance, maxPx: number): number {
  const perChar = importance === 3 ? 10.5 : importance === 2 ? 8.5 : 6.8;
  const cap = importance === 3 ? maxPx + 50 : importance === 2 ? maxPx : maxPx - 20;
  return Math.min(cap, title.length * perChar);
}

export function fmtDate(iso: string, approx?: boolean): string {
  const d = new Date(iso + 'T12:00:00Z');
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  return approx ? `${month} ${d.getUTCFullYear()}` : `${month} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
