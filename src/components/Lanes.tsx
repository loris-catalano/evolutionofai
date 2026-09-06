import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { CATEGORY_META, ORG_META, type Category } from '../lib/types';
import { fmtDate, type Placed } from '../lib/layout';
import { usePastHero } from '../hooks/usePastHero';

const LANES = (Object.keys(CATEGORY_META) as Category[]).sort((a, b) => CATEGORY_META[a].lane - CATEGORY_META[b].lane);
const LANE_COUNT = LANES.length;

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
  const { lead, events, x, lane, slot } = placed;
  const isCluster = events.length > 1;
  const first = events[0];
  const last = events[events.length - 1];
  const label = isCluster ? `${events.length} events` : lead.title;
  const firstMonth = fmtDate(first.date, true);
  const lastMonth = fmtDate(last.date, true);
  const sub = isCluster ? (firstMonth === lastMonth ? firstMonth : `${firstMonth} – ${lastMonth}`) : fmtDate(lead.date, lead.dateApprox);

  return (
    <motion.div
      layout="position"
      className={clsx('marker', `i${lead.importance}`, `slot-${slot}`, isCluster && 'is-cluster', active && 'is-active')}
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
        aria-label={isCluster ? `${events.length} events between ${sub}. Zoom in.` : `${lead.title}, ${sub}. Open details.`}
        data-event-id={isCluster ? undefined : lead.id}
      >
        <span className="marker-dot">{isCluster ? events.length : null}</span>
      </button>
      <span className="marker-label">
        <span className="t">{label}</span>
        <span className="d">
          {!isCluster && <b>{ORG_META[lead.org].short}</b>}
          {sub}
        </span>
      </span>
    </motion.div>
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
