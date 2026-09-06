import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import clsx from 'clsx';
import type { DensityScale } from '../lib/timeScale';
import type { TimelineEvent } from '../lib/types';
import { CATEGORY_META } from '../lib/types';
import { useStage } from './StageContext';

interface Props {
  scale: DensityScale;
  heroWidth: number;
  countsByYear: Map<number, number>;
  visible: TimelineEvent[];
  isFiltered: boolean;
}

export function Minimap({ scale, heroWidth, countsByYear, visible, isFiltered }: Props) {
  const stage = useStage();
  const win = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const W = scale.width;

  useEffect(
    () =>
      stage.subscribe(({ left, viewportWidth }) => {
        const el = win.current;
        if (!el) return;
        const l = Math.max(0, left - heroWidth) / W;
        const w = viewportWidth / W;
        el.style.left = `${(l * 100).toFixed(3)}%`;
        el.style.width = `${(Math.min(1 - l, w) * 100).toFixed(3)}%`;
      }),
    [stage, heroWidth, W],
  );

  const maxCount = Math.max(1, ...scale.years.map((y) => y.count));

  // Jump so the clicked point sits under the middle of the viewport.
  const seek = (clientX: number, immediate: boolean) => {
    const rect = inner.current!.getBoundingClientRect();
    const frac = (clientX - rect.left) / rect.width;
    stage.scrollToTrackX(heroWidth + Math.max(0, Math.min(1, frac)) * W, { center: true, immediate });
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    inner.current?.setPointerCapture(e.pointerId);
    setDragging(true);
    seek(e.clientX, true);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    seek(e.clientX, true);
  };
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    try {
      inner.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  };


  return (
    <div className="minimap" data-no-drag>
      <div
        className={clsx('minimap-inner', dragging && 'is-dragging')}
        ref={inner}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        role="slider"
        aria-label="Timeline overview"
        aria-valuemin={scale.years[0]?.year}
        aria-valuemax={scale.years[scale.years.length - 1]?.year}
        tabIndex={-1}
      >
        <svg preserveAspectRatio="none" viewBox={`0 0 ${W} 100`} aria-hidden>
          {/* Unfiltered: yearly density. Filtered or searching: only the matches,
              one tick each, so the results are legible along the whole timeline. */}
          {!isFiltered &&
            scale.years.map((y) => {
              const shown = countsByYear.get(y.year) ?? 0;
              const h = 12 + (y.count / maxCount) * 78;
              const hv = shown === 0 ? 0 : 12 + (shown / maxCount) * 78;
              const w = Math.max(0.5, y.x1 - y.x0 - 1);
              return (
                <g key={y.year}>
                  <rect x={y.x0} y={100 - h} width={w} height={h} fill="var(--grid-2)" />
                  {hv > 0 && <rect x={y.x0} y={100 - hv} width={w} height={hv} fill="var(--c-closed)" opacity={0.55} />}
                </g>
              );
            })}
          {isFiltered &&
            visible.map((e) => (
              <rect
                key={e.id}
                x={Math.max(0, scale.x(e.date) - 1.5)}
                y={12}
                width={3}
                height={76}
                rx={1.5}
                fill={CATEGORY_META[e.category].color}
              />
            ))}
        </svg>
        {scale.years
          .filter((y) => (y.x1 - y.x0) / W > 0.035)
          .map((y) => (
            <span key={y.year} className="minimap-year" style={{ left: `${(((y.x0 + y.x1) / 2) / W) * 100}%` }}>
              {y.year}
            </span>
          ))}
        <div className="minimap-window" ref={win} />
        <span className="minimap-hint">{isFiltered ? `${visible.length} shown` : 'Click or drag to jump'}</span>
      </div>
    </div>
  );
}
