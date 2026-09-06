import { scaleLinear, type ScaleLinear } from 'd3-scale';
import type { TimelineEvent } from './types';

export interface DensityScale {
  scale: ScaleLinear<number, number>;
  years: YearBand[];
  width: number;
  start: Date;
  end: Date;
  x: (date: string | Date) => number;
  invert: (px: number) => Date;
}

export interface YearBand {
  year: number;
  x0: number;
  x1: number;
  weight: number; // density weight used to size the band
  count: number; // number of events in that year (unfiltered)
}

export interface DensityScaleOptions {
  /** px per year for a year with no events */
  minYearWidth?: number;
  /** px added per unit of density weight */
  pxPerWeight?: number;
  /** px per year for years with at least one event */
  baseYearWidth?: number;
  /** multiplier applied on top of everything (zoom) */
  zoom?: number;
  /** cap for a single year's width, before zoom */
  maxYearWidth?: number;
}

const importanceWeight = { 1: 0.45, 2: 1, 3: 1.8 } as const;

export function toDate(d: string | Date): Date {
  return d instanceof Date ? d : new Date(d + 'T12:00:00Z');
}

/**
 * Build a piecewise-linear time scale where each calendar year is allotted
 * horizontal space in proportion to how many (and how important) events it
 * contains. d3's scaleLinear accepts multi-segment domains, which gives us a
 * continuous, invertible mapping from time to pixels for free.
 */
export function buildDensityScale(events: TimelineEvent[], opts: DensityScaleOptions = {}): DensityScale {
  const {
    minYearWidth = 9,
    baseYearWidth = 120,
    pxPerWeight = 62,
    zoom = 1,
    maxYearWidth = 2400,
  } = opts;

  if (events.length === 0) {
    const s = scaleLinear<number, number>().domain([0, 1]).range([0, 1]);
    return { scale: s, years: [], width: 1, start: new Date(), end: new Date(), x: () => 0, invert: () => new Date() };
  }

  const firstYear = toDate(events[0].date).getUTCFullYear();
  const lastYear = Math.max(toDate(events[events.length - 1].date).getUTCFullYear(), new Date().getUTCFullYear());

  const weights = new Map<number, number>();
  const counts = new Map<number, number>();
  for (const ev of events) {
    const y = toDate(ev.date).getUTCFullYear();
    weights.set(y, (weights.get(y) ?? 0) + importanceWeight[ev.importance]);
    counts.set(y, (counts.get(y) ?? 0) + 1);
  }

  const years: YearBand[] = [];
  const domain: number[] = [];
  const range: number[] = [];
  let cursor = 0;

  // The final year only runs up to "now" plus a short horizon, so the track
  // does not end with months of empty space.
  const yearMs = 365.25 * 24 * 3600 * 1000;
  const horizon = Date.now() + 45 * 24 * 3600 * 1000;
  const endTime = Math.max(Date.UTC(lastYear, 2, 1), Math.min(Date.UTC(lastYear + 1, 0, 1), horizon));

  for (let y = firstYear; y <= lastYear; y++) {
    const w = weights.get(y) ?? 0;
    const c = counts.get(y) ?? 0;
    const raw = c === 0 ? minYearWidth : baseYearWidth + w * pxPerWeight;
    let widthPx = Math.min(raw, maxYearWidth) * zoom;
    const t0 = Date.UTC(y, 0, 1);
    if (y === lastYear) widthPx *= (endTime - t0) / yearMs;
    domain.push(t0);
    range.push(cursor);
    years.push({ year: y, x0: cursor, x1: cursor + widthPx, weight: w, count: c });
    cursor += widthPx;
  }
  domain.push(endTime);
  range.push(cursor);

  const scale = scaleLinear<number, number>().domain(domain).range(range).clamp(true);
  const width = years[years.length - 1].x1;

  return {
    scale,
    years,
    width,
    start: new Date(Date.UTC(firstYear, 0, 1)),
    end: new Date(endTime),
    x: (d) => scale(toDate(d).getTime()),
    invert: (px) => new Date(scale.invert(px)),
  };
}

/** Group consecutive quiet years so the axis can label them as a range. */
export interface AxisSegment {
  label: string;
  x0: number;
  x1: number;
  kind: 'year' | 'range';
  year?: number;
  years?: [number, number];
}

export function axisSegments(years: YearBand[], minLabelWidth = 34): AxisSegment[] {
  const out: AxisSegment[] = [];
  let i = 0;
  while (i < years.length) {
    const y = years[i];
    if (y.x1 - y.x0 >= minLabelWidth) {
      out.push({ label: String(y.year), x0: y.x0, x1: y.x1, kind: 'year', year: y.year });
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < years.length && years[j + 1].x1 - years[j + 1].x0 < minLabelWidth) j++;
    const a = years[i];
    const b = years[j];
    out.push({
      label: i === j ? String(a.year) : `${a.year}–${String(b.year).slice(2)}`,
      x0: a.x0,
      x1: b.x1,
      kind: 'range',
      years: [a.year, b.year],
      year: a.year,
    });
    i = j + 1;
  }
  return out;
}

/**
 * Month gridlines for the axis.
 *
 * These must come from the same `scale.x()` markers are placed with, not from
 * dividing a year's band into twelfths: the current year's band is clamped to
 * end near "today" rather than the following January (see `buildDensityScale`),
 * so its months are not evenly spaced across its rendered width, and a naive
 * 1/12 division would put every one of its month labels to the left of where
 * events for that month actually render.
 */
export function monthTicks(densityScale: DensityScale, minMonthWidth = 56): { x: number; label: string; year: number; month: number }[] {
  const ticks: { x: number; label: string; year: number; month: number }[] = [];
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const endMs = densityScale.end.getTime();
  for (const y of densityScale.years) {
    const yearTicks: { x: number; label: string; year: number; month: number }[] = [];
    for (let m = 1; m < 12; m++) {
      const t = Date.UTC(y.year, m, 1);
      if (t > endMs) break; // months past the clamped end of the final year don't render
      yearTicks.push({ x: densityScale.x(new Date(t)), label: names[m], year: y.year, month: m });
    }
    // months are evenly spaced in time but not always in px (the final year's
    // band can be compressed), so check the real gap rather than assume one
    if (yearTicks.length > 1 && yearTicks[1].x - yearTicks[0].x < minMonthWidth) continue;
    if (yearTicks.length === 1 && y.x1 - y.x0 < minMonthWidth) continue;
    ticks.push(...yearTicks);
  }
  return ticks;
}
