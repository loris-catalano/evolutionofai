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

export interface Placed {
  key: string; // stable key for animation
  x: number;
  lane: number;
  events: TimelineEvent[]; // 1 = single marker, >1 = cluster
  lead: TimelineEvent; // most important event in the cluster
  slot: 0 | 1 | 2; // label placement: 0 right, 1 above, 2 below
}

/**
 * Cluster markers that would overlap inside the same lane. Greedy sweep,
 * events are already sorted by date. A cluster's key is derived from its
 * member ids so identity survives re-layouts when membership is unchanged.
 */
export function placeEvents(events: TimelineEvent[], scale: DensityScale, clusterPx = 40, labelPx = 180): Placed[] {
  const byLane = new Map<number, TimelineEvent[]>();
  for (const e of events) {
    const lane = CATEGORY_META[e.category].lane;
    if (!byLane.has(lane)) byLane.set(lane, []);
    byLane.get(lane)!.push(e);
  }

  const out: Placed[] = [];
  for (const [lane, list] of byLane) {
    const clusters: { xs: number[]; events: TimelineEvent[] }[] = [];
    for (const e of list) {
      const x = scale.x(e.date);
      const last = clusters[clusters.length - 1];
      if (last && x - last.xs[last.xs.length - 1] < clusterPx) {
        last.xs.push(x);
        last.events.push(e);
      } else {
        clusters.push({ xs: [x], events: [e] });
      }
    }
    // Track where the last label in each slot ends, so a label only takes a
    // slot when the previous occupant of that slot no longer overlaps it.
    const slotEnd: number[] = [-Infinity, -Infinity, -Infinity];
    const xs = clusters.map((c) => c.xs.reduce((a, b) => a + b, 0) / c.xs.length);
    clusters.forEach((c, i) => {
      const x = xs[i];
      const lead = [...c.events].sort((a, b) => b.importance - a.importance)[0];
      const title = c.events.length > 1 ? `${c.events.length} events` : lead.title;
      const w = estimateLabelWidth(title, lead.importance, labelPx);
      // A side label (slot 0) would run underneath the next marker's dot if
      // that marker is close; in that case stack above/below instead.
      const nextX = xs[i + 1] ?? Infinity;
      const sideFree = x + 14 >= slotEnd[0] && nextX > x + 14 + w + 10;
      let slot: 0 | 1 | 2;
      if (sideFree) slot = 0;
      else if (x - 6 >= slotEnd[1]) slot = 1;
      else if (x - 6 >= slotEnd[2]) slot = 2;
      else slot = 0;
      slotEnd[slot] = (slot === 0 ? x + 14 : x - 6) + w + 16;
      out.push({
        key: c.events.length === 1 ? c.events[0].id : `c:${c.events.map((e) => e.id).join('+')}`,
        x,
        lane,
        events: c.events,
        lead,
        slot,
      });
    });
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
