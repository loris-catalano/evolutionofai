import { useEffect, useRef } from 'react';
import type { DensityScale } from '../lib/timeScale';
import { useStage } from './StageContext';

interface Props {
  scale: DensityScale;
  heroWidth: number;
  countsByYear: Map<number, number>;
}

export function Minimap({ scale, heroWidth, countsByYear }: Props) {
  const stage = useStage();
  const win = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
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

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = inner.current!.getBoundingClientRect();
    const frac = (e.clientX - rect.left) / rect.width;
    stage.scrollToTrackX(heroWidth + frac * W, { center: true });
  };

  return (
    <div className="minimap" data-no-drag>
      <div className="minimap-inner" ref={inner} onClick={onClick} role="slider" aria-label="Timeline overview" tabIndex={-1}>
        <svg preserveAspectRatio="none" viewBox={`0 0 ${W} 100`} aria-hidden>
          {scale.years.map((y) => {
            const visible = countsByYear.get(y.year) ?? 0;
            const h = 12 + (y.count / maxCount) * 78;
            const hv = visible === 0 ? 0 : 12 + (visible / maxCount) * 78;
            return (
              <g key={y.year}>
                <rect x={y.x0} y={100 - h} width={Math.max(0.5, y.x1 - y.x0 - 1)} height={h} fill="var(--grid-2)" />
                {hv > 0 && <rect x={y.x0} y={100 - hv} width={Math.max(0.5, y.x1 - y.x0 - 1)} height={hv} fill="var(--c-closed)" opacity={0.55} />}
              </g>
            );
          })}
        </svg>
        {scale.years
          .filter((y) => (y.x1 - y.x0) / W > 0.035)
          .map((y) => (
            <span key={y.year} className="minimap-year" style={{ left: `${(((y.x0 + y.x1) / 2) / W) * 100}%` }}>
              {y.year}
            </span>
          ))}
        <div className="minimap-window" ref={win} />
        <span className="minimap-hint">Click to jump</span>
      </div>
    </div>
  );
}
