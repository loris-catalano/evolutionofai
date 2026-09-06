import { useEffect, useMemo, useRef } from 'react';
import { useStage } from './StageContext';
import clsx from 'clsx';
import { axisSegments, monthTicks, type DensityScale } from '../lib/timeScale';

interface Props {
  scale: DensityScale;
  countsByYear: Map<number, number>; // visible events per year
  offset: number; // track-space x where the timeline starts (hero width)
}

export function TimeAxis({ scale, countsByYear, offset }: Props) {
  const segments = useMemo(() => axisSegments(scale.years), [scale]);
  const months = useMemo(() => monthTicks(scale.years), [scale]);
  const stage = useStage();
  const axisRef = useRef<HTMLDivElement>(null);

  // Keep the current year's numeral pinned to the viewport's left edge while
  // the viewport is inside that year (a sticky label inside a transformed track).
  useEffect(() => {
    return stage.subscribe(({ left }) => {
      const root = axisRef.current;
      if (!root) return;
      const vx = left - offset; // viewport left edge in timeline space
      const nums = root.querySelectorAll<HTMLElement>('.axis-year.is-year');
      nums.forEach((el) => {
        const x0 = parseFloat(el.dataset.x0 ?? '0');
        const x1 = parseFloat(el.dataset.x1 ?? '0');
        const num = el.firstElementChild as HTMLElement | null;
        if (!num) return;
        if (vx > x0 && vx < x1) {
          const shift = Math.min(vx - x0, x1 - x0 - num.offsetWidth - 20);
          num.style.transform = `translateX(${Math.max(0, shift).toFixed(1)}px)`;
        } else if (num.style.transform) {
          num.style.transform = '';
        }
      });
    });
  }, [stage, offset, scale]);

  return (
    <>
      <svg className="track-grid" width={scale.width} height="100%" aria-hidden>
        {segments.map((s) => (
          <line key={s.label} x1={s.x0} x2={s.x0} y1={0} y2="100%" className={clsx(s.kind === 'range' && 'is-range')} />
        ))}
      </svg>
      <div className="axis" style={{ width: scale.width }} aria-hidden ref={axisRef}>
        {segments.map((s) => {
          const w = s.x1 - s.x0;
          const count = s.kind === 'year' && s.year != null ? countsByYear.get(s.year) ?? 0 : 0;
          const quiet = s.kind === 'year' && w < 150;
          return (
            <div
              key={s.label}
              className={clsx('axis-year', s.kind === 'range' ? 'is-range' : 'is-year', quiet && 'is-quiet')}
              style={{ left: s.x0, width: w }}
              data-x0={s.x0}
              data-x1={s.x1}
            >
              {w >= 24 && (
                <span className="num" style={s.kind === 'range' && w < 70 ? { writingMode: 'vertical-rl', top: 8 } : undefined}>
                  {s.label}
                </span>
              )}
              {s.kind === 'year' && w > 96 && count > 0 && (
                <span className="count">
                  {count} {count === 1 ? 'event' : 'events'}
                </span>
              )}
            </div>
          );
        })}
        {months.map((m) => (
          <div key={`${m.year}-${m.month}`} className="axis-month" style={{ left: m.x }}>
            {m.label}
          </div>
        ))}
        <div className="axis-baseline" />
      </div>
    </>
  );
}
