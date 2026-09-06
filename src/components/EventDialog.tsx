import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import { CATEGORY_META, ORG_META, type TimelineEvent } from '../lib/types';
import { fmtDate } from '../lib/layout';

interface Props {
  event: TimelineEvent | null;
  list: TimelineEvent[] | null; // cluster listing mode
  onClose: () => void;
  onPick: (e: TimelineEvent) => void;
  prev: TimelineEvent | null;
  next: TimelineEvent | null;
  reducedMotion: boolean;
}

const KIND_LABEL: Record<NonNullable<TimelineEvent['sources'][number]['kind']>, string> = {
  official: 'Official',
  paper: 'Paper',
  x: 'X',
  press: 'Press',
  wiki: 'Wiki',
  code: 'Code',
};

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function EventDialog({ event, list, onClose, onPick, prev, next, reducedMotion }: Props) {
  const open = !!event || !!list;
  const color = event ? CATEGORY_META[event.category].color : list ? CATEGORY_META[list[0].category].color : 'var(--ink)';

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div className="dialog-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild aria-describedby={undefined}>
              <div
                className="dialog-shell"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' && next) onPick(next);
                  if (e.key === 'ArrowLeft' && prev) onPick(prev);
                }}
              >
                <motion.div
                  className="dialog"
                  style={{ ['--mc' as string]: color }}
                  data-lenis-prevent
                  initial={{ opacity: 0, y: reducedMotion ? 0 : 18, scale: reducedMotion ? 1 : 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: reducedMotion ? 0 : 10, scale: reducedMotion ? 1 : 0.98 }}
                  transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                >
                <Dialog.Close asChild>
                  <button className="dialog-close" aria-label="Close">
                    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                      <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  </button>
                </Dialog.Close>

                {event && (
                  <>
                    <div className="dialog-head">
                      <b>{CATEGORY_META[event.category].label}</b>
                      <span>{ORG_META[event.org].label}</span>
                      <span className="date">{fmtDate(event.date, event.dateApprox)}</span>
                      {event.importance === 3 && <span>· Disruption</span>}
                    </div>
                    <Dialog.Title asChild>
                      <h2>{event.title}</h2>
                    </Dialog.Title>
                    <p className="short">{event.short}</p>
                    <p className="details">{event.details}</p>
                    {event.facts && event.facts.length > 0 && (
                      <ul className="facts">
                        {event.facts.map((f) => (
                          <li key={f.label}>
                            <span className="k">{f.label}</span>
                            <span className="v">{f.value}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {event.tags && (
                      <div className="tags">
                        {event.tags.map((t) => (
                          <span className="tag" key={t}>
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="sources">
                      <h3>Sources &amp; links</h3>
                      <ul>
                        {event.sources.map((s) => (
                          <li key={s.url}>
                            <a href={s.url} target="_blank" rel="noopener noreferrer">
                              <span className={`kind ${s.kind ?? ''}`}>{s.kind ? KIND_LABEL[s.kind] : 'Link'}</span>
                              <span>{s.label}</span>
                              <span className="host">{host(s.url)}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="dialog-nav">
                      <button onClick={() => prev && onPick(prev)} disabled={!prev} style={{ opacity: prev ? 1 : 0.3 }}>
                        ← {prev ? prev.title : 'Start'}
                      </button>
                      <button onClick={() => next && onPick(next)} disabled={!next} style={{ opacity: next ? 1 : 0.3 }}>
                        {next ? next.title : 'End'} →
                      </button>
                    </div>
                  </>
                )}

                {list && !event && (
                  <>
                    <div className="dialog-head">
                      <b>{list.length} events</b>
                      <span className="date">
                        {fmtDate(list[0].date, true)} – {fmtDate(list[list.length - 1].date, true)}
                      </span>
                    </div>
                    <Dialog.Title asChild>
                      <h2>Pick an event</h2>
                    </Dialog.Title>
                    <ul className="cluster-list">
                      {list.map((e) => (
                        <li key={e.id}>
                          <button onClick={() => onPick(e)}>
                            <span className="d">{fmtDate(e.date, e.dateApprox)}</span>
                            <span className="t">{e.title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                </motion.div>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
