import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { CATEGORY_META, ORG_META, type Category } from '../lib/types';
import { fmtDate, type LabelSlot, type Placed } from '../lib/layout';
import { usePastHero } from '../hooks/usePastHero';

const LANES = (Object.keys(CATEGORY_META) as Category[]).sort((a, b) => CATEGORY_META[a].lane - CATEGORY_META[b].lane);
const LANE_COUNT = LANES.length;
const SLOT_CLASS: Record<LabelSlot, string> = { 0: 'at-right', 1: 'at-above', 2: 'at-below' };

interface Props {
  width: number;
  placed: Placed[];
  activeId: string | null;
  onSelect: (p: Placed) => void;
}

export function Lanes({ width, placed, activeId, onSelect }: Props) {
  return (
    <div className="lanes" style={{ width }}>
      {LANES.map((cat, i) => (
        <div
          key={cat}
          className="lane"
          style={{ top: `${(i / LANE_COUNT) * 100}%`, height: `${100 / LANE_COUNT}%`, ['--lane-color' as string]: CATEGORY_META[cat].color }}
          aria-hidden
        >
          <div className="lane-line" />
        </div>
      ))}
      <AnimatePresence initial={false}>
        {placed.map((p) => (
          <Marker key={p.key} placed={p} active={p.events.some((e) => e.id === activeId)} onSelect={onSelect} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function Marker({ placed, active, onSelect }: { placed: Placed; active: boolean; onSelect: (p: Placed) => void }) {
  const { lead, events, x, lane, kind, labels } = placed;
  const first = events[0];
  const last = events[events.length - 1];
  const firstMonth = fmtDate(first.date, true);
  const lastMonth = fmtDate(last.date, true);
  const range = firstMonth === lastMonth ? firstMonth : `${firstMonth} – ${lastMonth}`;

  const describe =
    kind === 'cluster'
      ? `${events.length} events between ${range}. Choose one.`
      : kind === 'stack'
        ? `${events.length} events on ${fmtDate(first.date, first.dateApprox)}. Choose one.`
        : `${lead.title}, ${fmtDate(lead.date, lead.dateApprox)}. Open details.`;

  return (
    <motion.div
      layout="position"
      className={clsx('marker', `i${lead.importance}`, kind !== 'single' && `is-${kind}`, active && 'is-active')}
      data-cat={lead.category}
      style={{ left: x, top: `${((lane + 0.5) / LANE_COUNT) * 100}%` }}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.4 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.8 }}
    >
      <button
        className="marker-btn"
        onClick={() => onSelect(placed)}
        aria-label={describe}
        data-event-id={kind === 'single' ? lead.id : undefined}
      >
        {kind === 'stack' ? <StackedDots count={events.length} /> : <span className="marker-dot">{kind === 'cluster' ? events.length : null}</span>}
      </button>

      {labels.map(({ event, slot, flip, maxWidth }) => (
        <span
          key={event.id}
          className={clsx('marker-label', `i${event.importance}`, SLOT_CLASS[slot], flip && 'flip')}
          style={{ maxWidth }}
        >
          <span className="t">{kind === 'cluster' ? `${events.length} events` : event.title}</span>
          <span className="d">
            {kind !== 'cluster' && <b>{ORG_META[event.org].short}</b>}
            {kind === 'cluster' ? range : fmtDate(event.date, event.dateApprox)}
          </span>
        </span>
      ))}
    </motion.div>
  );
}

/** Two or three overlapping dots: several events share this date. */
function StackedDots({ count }: { count: number }) {
  const n = Math.min(count, 3);
  const step = 6.4;
  const r = 4.7;
  const width = 2 * r + (n - 1) * step + 3;
  return (
    <span className="marker-dot marker-dot--stack">
      <svg width={width} height={13} viewBox={`0 0 ${width} 13`} aria-hidden>
        {Array.from({ length: n }, (_, i) => (
          <g key={i}>
            {i > 0 && <circle cx={r + 1.5 + i * step} cy={6.5} r={r + 1.8} fill="var(--bg)" />}
            <circle cx={r + 1.5 + i * step} cy={6.5} r={r} fill="currentColor" />
          </g>
        ))}
      </svg>
    </span>
  );
}

export function LaneLabels({ heroWidth }: { heroWidth: number }) {
  const past = usePastHero(heroWidth, 0.35);
  return (
    <div className={clsx('lanes lanes-labels', past && 'is-visible')} style={{ pointerEvents: 'none', right: 0, left: 0 }} aria-hidden>
      {LANES.map((cat, i) => (
        <div
          key={cat}
          className="lane"
          style={{ top: `${(i / LANE_COUNT) * 100}%`, height: `${100 / LANE_COUNT}%`, border: 0, ['--lane-color' as string]: CATEGORY_META[cat].color }}
        >
          <span className="lane-label">
            <i />
            {CATEGORY_META[cat].label}
          </span>
        </div>
      ))}
    </div>
  );
}
