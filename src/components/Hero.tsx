import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useStage } from './StageContext';

interface HeroProps {
  width: number;
  eventCount: number;
  sourceCount: number;
  yearSpan: [number, number];
  reducedMotion: boolean;
  onStart: () => void;
}

const lines: string[][] = [['Evolution'], ['of', 'AI']];

export function Hero({ width, eventCount, sourceCount, yearSpan, reducedMotion, onStart }: HeroProps) {
  const ref = useRef<HTMLDivElement>(null);
  const stage = useStage();

  // Fade and drift the hero as the story begins to move.
  useEffect(() => {
    return stage.subscribe(({ left }) => {
      const el = ref.current;
      if (!el) return;
      const t = Math.min(1, left / (width * 0.55));
      el.style.opacity = String(1 - t);
      el.style.transform = reducedMotion ? '' : `translateX(${(-t * 60).toFixed(1)}px)`;
    });
  }, [stage, width, reducedMotion]);

  const item = {
    hidden: { y: '110%' },
    show: (i: number) => ({
      y: 0,
      transition: { duration: reducedMotion ? 0 : 0.9, delay: reducedMotion ? 0 : 0.1 + i * 0.09, ease: [0.22, 1, 0.36, 1] as const },
    }),
  };

  let wordIndex = 0;

  return (
    <div className="hero" ref={ref} style={{ width }}>
      <p className="hero-eyebrow">
        An interactive timeline · {yearSpan[0]} → {yearSpan[1]}
      </p>
      <h1 className="hero-title">
        {lines.map((words, li) => (
          <span className="line" key={li}>
            {words.map((w) => {
              const i = wordIndex++;
              return (
                <motion.span key={w} className="word" custom={i} variants={item} initial="hidden" animate="show">
                  {w === 'AI' ? <em>{w}</em> : w}
                  {' '}
                </motion.span>
              );
            })}
          </span>
        ))}
      </h1>
      <motion.p
        className="hero-lede"
        initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reducedMotion ? 0 : 0.6, duration: 0.7 }}
      >
        Seventy years of ideas, then everything at once. Scroll through the models, papers, products and policies that
        turned a <strong>summer workshop</strong> into the defining technology of the decade. Years stretch where the
        field moved fastest.
      </motion.p>
      <motion.div
        className="hero-meta"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: reducedMotion ? 0 : 0.8, duration: 0.6 }}
      >
        <span>
          <b>{eventCount}</b>events
        </span>
        <span>
          <b>{sourceCount}</b>sources
        </span>
        <span>
          <b>{yearSpan[1] - yearSpan[0]}</b>years
        </span>
      </motion.div>
      <motion.button
        className="hero-cta"
        onClick={onStart}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: reducedMotion ? 0 : 1, duration: 0.6 }}
      >
        Scroll, drag or press → to begin
        <span className="arrow" aria-hidden />
      </motion.button>
    </div>
  );
}
