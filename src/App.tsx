import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { EVENTS, LAST_UPDATED } from './data';
import { CATEGORY_META, type Category, type Org, type TimelineEvent } from './lib/types';
import { buildDensityScale, toDate } from './lib/timeScale';
import { applyFilters, fmtDate, importanceForZoom, placeEvents, ZOOM_LEVELS, type Placed } from './lib/layout';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { usePastHero } from './hooks/usePastHero';
import clsx from 'clsx';
import { Stage } from './components/Stage';
import type { StageApi } from './components/StageContext';
import { Hero } from './components/Hero';
import { TimeAxis } from './components/TimeAxis';
import { Lanes, LaneLabels } from './components/Lanes';
import { FilterBar } from './components/FilterBar';
import { Minimap } from './components/Minimap';
import { EventDialog } from './components/EventDialog';

const ALL_CATEGORIES = new Set(Object.keys(CATEGORY_META) as Category[]);
const TOTAL_SOURCES = EVENTS.reduce((n, e) => n + e.sources.length, 0);
const YEAR_SPAN: [number, number] = [toDate(EVENTS[0].date).getUTCFullYear(), toDate(EVENTS[EVENTS.length - 1].date).getUTCFullYear()];

function useViewportWidth() {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    let t = 0;
    const on = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => setW(window.innerWidth), 120);
    };
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}

/** The Claude burst mark, drawn as twelve tapering rays. */
function ClaudeMark({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Claude" role="img">
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle, i) => {
        const long = i % 2 === 0;
        return (
          <rect
            key={angle}
            x={11.05}
            y={long ? 1.5 : 4.2}
            width={1.9}
            height={long ? 10.5 : 7.8}
            rx={0.95}
            fill="currentColor"
            transform={`rotate(${angle} 12 12)`}
          />
        );
      })}
    </svg>
  );
}

function KeysHint({ heroWidth }: { heroWidth: number }) {
  const past = usePastHero(heroWidth, 0.35);
  return (
    <div className={clsx('keys-hint', past && 'is-visible')} aria-hidden>
      <span>
        <kbd>←</kbd>
        <kbd>→</kbd>events
      </span>
      <span>
        <kbd>+</kbd>
        <kbd>−</kbd>zoom
      </span>
      <span>
        <kbd>↵</kbd>open
      </span>
    </div>
  );
}

export default function App() {
  const reducedMotion = usePrefersReducedMotion();
  const vw = useViewportWidth();
  const isNarrow = vw < 760;
  const heroWidth = Math.round(isNarrow ? vw * 0.92 : Math.min(vw * 0.8, 1040));
  const endPad = Math.round(isNarrow ? vw * 0.95 : Math.min(vw * 0.6, 760));

  const [zoomIdx, setZoomIdx] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [categories, setCategories] = useState<Set<Category>>(ALL_CATEGORIES);
  const [orgs, setOrgs] = useState<Set<Org>>(new Set());
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<TimelineEvent | null>(null);
  const [list, setList] = useState<TimelineEvent[] | null>(null);

  const apiRef = useRef<StageApi | null>(null);
  const pendingAnchor = useRef<Date | null>(null);

  const zoom = ZOOM_LEVELS[zoomIdx];
  const scale = useMemo(
    () => buildDensityScale(EVENTS, { zoom, baseYearWidth: isNarrow ? 84 : 120, pxPerWeight: isNarrow ? 46 : 62 }),
    [zoom, isNarrow],
  );

  const minImportance = query.trim() ? 1 : importanceForZoom(zoom, showAll);
  const visible = useMemo(() => applyFilters(EVENTS, { categories, orgs, minImportance, query }), [categories, orgs, minImportance, query]);
  const placed = useMemo(() => placeEvents(visible, scale, 30, isNarrow ? 130 : 190), [visible, scale, isNarrow]);
  const placedSorted = useMemo(() => [...placed].sort((a, b) => a.x - b.x), [placed]);

  const countsByYear = useMemo(() => {
    const m = new Map<number, number>();
    for (const e of visible) {
      const y = toDate(e.date).getUTCFullYear();
      m.set(y, (m.get(y) ?? 0) + 1);
    }
    return m;
  }, [visible]);

  const orgCounts = useMemo(() => {
    const m = new Map<Org, number>();
    for (const e of EVENTS) m.set(e.org, (m.get(e.org) ?? 0) + 1);
    return m;
  }, []);

  // Only an explicit narrowing counts as filtering; the zoom-driven importance
  // threshold does not, or the minimap would never show its full density.
  const isFiltered = query.trim() !== '' || categories.size < ALL_CATEGORIES.size || orgs.size > 0;

  const trackWidth = heroWidth + scale.width + endPad;

  // Re-measure the pinned scroll distance whenever the track changes, and keep
  // the date under the viewport centre stable across zoom changes.
  useLayoutEffect(() => {
    const api = apiRef.current;
    if (!api) return;
    api.refresh();
    const anchor = pendingAnchor.current;
    if (anchor) {
      pendingAnchor.current = null;
      api.scrollToTrackX(heroWidth + scale.x(anchor), { immediate: true });
    }
  }, [trackWidth, scale, heroWidth]);

  const centerDate = useCallback((): Date => {
    const api = apiRef.current;
    if (!api) return scale.start;
    const cx = api.getViewport().center - heroWidth;
    return scale.invert(Math.max(0, Math.min(scale.width, cx)));
  }, [scale, heroWidth]);

  const changeZoom = useCallback(
    (idx: number, anchor?: Date) => {
      const next = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, idx));
      if (next === zoomIdx) return;
      pendingAnchor.current = anchor ?? centerDate();
      setZoomIdx(next);
    },
    [zoomIdx, centerDate],
  );

  const goToEvent = useCallback(
    (e: TimelineEvent, immediate = false) => {
      apiRef.current?.scrollToTrackX(heroWidth + scale.x(e.date), { immediate });
    },
    [heroWidth, scale],
  );

  const openEvent = useCallback(
    (e: TimelineEvent) => {
      setList(null);
      setActive(e);
      goToEvent(e);
    },
    [goToEvent],
  );

  const closeDialog = useCallback(() => {
    setActive(null);
    setList(null);
  }, []);

  const onSelect = useCallback(
    (p: Placed) => {
      if (p.events.length === 1) {
        openEvent(p.events[0]);
        return;
      }
      setActive(null);
      setList(p.events);
    },
    [openEvent],
  );

  // Deep link: #event-id
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    const e = EVENTS.find((x) => x.id === id);
    if (!e) return;
    const t = window.setTimeout(() => {
      setActive(e);
      goToEvent(e, true);
    }, 150);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (active || list) return; // dialog handles its own keys
      const api = apiRef.current;
      if (!api) return;
      const center = api.getViewport().center - heroWidth;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        const forward = ev.key === 'ArrowRight';
        const target = forward
          ? placedSorted.find((p) => p.x > center + 4)
          : [...placedSorted].reverse().find((p) => p.x < center - 4);
        if (target) api.scrollToTrackX(heroWidth + target.x);
        else if (!forward) api.scrollToTrackX(0, { center: false });
      } else if (ev.key === 'Home') {
        api.scrollToTrackX(0, { center: false });
      } else if (ev.key === 'End') {
        api.scrollToTrackX(heroWidth + scale.width + endPad, { center: false });
      } else if (ev.key === '+' || ev.key === '=') {
        changeZoom(zoomIdx + 1);
      } else if (ev.key === '-' || ev.key === '_') {
        changeZoom(zoomIdx - 1);
      } else if (ev.key === 'Enter') {
        const nearest = placedSorted.reduce<Placed | null>((best, p) => (!best || Math.abs(p.x - center) < Math.abs(best.x - center) ? p : best), null);
        if (nearest && Math.abs(nearest.x - center) < 80) onSelect(nearest);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, list, placedSorted, heroWidth, scale, endPad, zoomIdx, changeZoom, onSelect]);

  const visibleSorted = visible; // already sorted by date
  const activeIndex = active ? visibleSorted.findIndex((e) => e.id === active.id) : -1;
  const prev = activeIndex > 0 ? visibleSorted[activeIndex - 1] : null;
  const next = activeIndex >= 0 && activeIndex < visibleSorted.length - 1 ? visibleSorted[activeIndex + 1] : null;

  const stepMarker = (dir: 1 | -1) => {
    const api = apiRef.current;
    if (!api) return;
    const center = api.getViewport().center - heroWidth;
    const target = dir === 1 ? placedSorted.find((p) => p.x > center + 4) : [...placedSorted].reverse().find((p) => p.x < center - 4);
    if (target) api.scrollToTrackX(heroWidth + target.x);
  };

  return (
    <MotionConfig reducedMotion="user">
      <Stage
        trackWidth={trackWidth}
        reducedMotion={reducedMotion}
        apiRef={apiRef}
        overlay={
          <>
            <FilterBar
              categories={categories}
              onCategories={setCategories}
              orgs={orgs}
              onOrgs={setOrgs}
              orgCounts={orgCounts}
              query={query}
              onQuery={setQuery}
              zoomIdx={zoomIdx}
              onZoom={(i) => changeZoom(i)}
              showAll={showAll}
              onShowAll={setShowAll}
              visibleCount={visible.length}
              totalCount={EVENTS.length}
              heroWidth={heroWidth}
            />
            <LaneLabels heroWidth={heroWidth} />
            {visible.length === 0 && (
              <div className="empty">
                <b>Nothing matches these filters</b>
                Turn a category back on, clear the lab filter or change the search.
              </div>
            )}
            <KeysHint heroWidth={heroWidth} />
            
            <div className="nav-arrows">
              <button className="zoom-mobile" onClick={() => changeZoom(zoomIdx - 1)} aria-label="Zoom out" disabled={zoomIdx === 0}>
                −
              </button>
              <button className="zoom-mobile" onClick={() => changeZoom(zoomIdx + 1)} aria-label="Zoom in" disabled={zoomIdx === ZOOM_LEVELS.length - 1}>
                +
              </button>
              <button onClick={() => stepMarker(-1)} aria-label="Previous event">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                  <path d="M9 1L3 7l6 6" stroke="currentColor" strokeWidth="1.5" fill="none" />
                </svg>
              </button>
              <button onClick={() => stepMarker(1)} aria-label="Next event">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                  <path d="M5 1l6 6-6 6" stroke="currentColor" strokeWidth="1.5" fill="none" />
                </svg>
              </button>
            </div>
            <Minimap
              scale={scale}
              heroWidth={heroWidth}
              countsByYear={countsByYear}
              visible={visible}
              isFiltered={isFiltered}
            />
          </>
        }
      >
        <Hero
          width={heroWidth}
          eventCount={EVENTS.length}
          sourceCount={TOTAL_SOURCES}
          yearSpan={YEAR_SPAN}
          reducedMotion={reducedMotion}
          onStart={() => apiRef.current?.scrollToTrackX(heroWidth + scale.x(EVENTS[0].date))}
        />
        <div className="timeline" style={{ position: 'absolute', left: heroWidth, top: 0, height: '100%', width: scale.width + endPad }}>
          <TimeAxis scale={scale} countsByYear={countsByYear} offset={heroWidth} />
          <Lanes width={scale.width} placed={placed} activeId={active?.id ?? null} onSelect={onSelect} />
          <div className="outro" style={{ left: scale.width, width: endPad }}>
            <h2 className="outro-title">
              To be
              <br />
              <em>continued</em>
            </h2>
            <p>The pace is not slowing. New models, papers and policy moves are added here as they land.</p>
            <span className="stamp">Last updated {fmtDate(LAST_UPDATED)} · {EVENTS.length} events</span>
            <a className="credit" href="https://www.linkedin.com/in/loris-catalano" target="_blank" rel="noopener noreferrer">
              Made with
              <ClaudeMark />
              by <b>Loris Catalano</b>
            </a>
          </div>
        </div>
      </Stage>
      <EventDialog event={active} list={list} onClose={closeDialog} onPick={openEvent} prev={prev} next={next} reducedMotion={reducedMotion} />
    </MotionConfig>
  );
}
