import * as ToggleGroup from '@radix-ui/react-toggle-group';
import * as Popover from '@radix-ui/react-popover';
import * as Switch from '@radix-ui/react-switch';
import clsx from 'clsx';
import { CATEGORY_META, ORG_META, type Category, type Org } from '../lib/types';
import { ZOOM_LEVELS } from '../lib/layout';
import { usePastHero } from '../hooks/usePastHero';
import { useStage } from './StageContext';

interface Props {
  categories: Set<Category>;
  onCategories: (c: Set<Category>) => void;
  orgs: Set<Org>;
  onOrgs: (o: Set<Org>) => void;
  orgCounts: Map<Org, number>;
  query: string;
  onQuery: (q: string) => void;
  zoomIdx: number;
  onZoom: (idx: number) => void;
  showAll: boolean;
  onShowAll: (v: boolean) => void;
  visibleCount: number;
  totalCount: number;
  heroWidth: number;
}

const CATS = (Object.keys(CATEGORY_META) as Category[]).sort((a, b) => CATEGORY_META[a].lane - CATEGORY_META[b].lane);
const ZOOM_LABEL = ['Key events', 'All events', 'Detail', 'Fine', 'Max'];

export function FilterBar(p: Props) {
  const stage = useStage();
  const pastHero = usePastHero(p.heroWidth);

  const orgList = [...p.orgCounts.entries()].sort((a, b) => b[1] - a[1]);
  const labs: Org[] = ['openai', 'anthropic', 'google', 'meta', 'xai'];
  const openLabs: Org[] = ['deepseek', 'alibaba', 'moonshot', 'zai', 'mistral'];
  const others = orgList.map(([o]) => o).filter((o) => !labs.includes(o) && !openLabs.includes(o));

  const toggleOrg = (o: Org) => {
    const next = new Set(p.orgs);
    if (next.has(o)) next.delete(o);
    else next.add(o);
    p.onOrgs(next);
  };

  const OrgChip = ({ o }: { o: Org }) => (
    <button
      className="chip is-sm"
      data-state={p.orgs.size === 0 || p.orgs.has(o) ? 'on' : 'off'}
      onClick={() => toggleOrg(o)}
      aria-pressed={p.orgs.has(o)}
    >
      {ORG_META[o].label}
      <span style={{ opacity: 0.5 }}>{p.orgCounts.get(o) ?? 0}</span>
    </button>
  );

  return (
    <div className={clsx('filters', pastHero && 'past-hero')} data-no-drag>
      <button className="brand" onClick={() => stage.scrollToTrackX(0, { center: false })} aria-label="Back to the start">
        Evolution of <em>AI</em>
      </button>

      <ToggleGroup.Root
        type="multiple"
        className="chip-group"
        value={[...p.categories]}
        onValueChange={(v) => p.onCategories(new Set(v as Category[]))}
        aria-label="Categories"
      >
        {CATS.map((c) => (
          <ToggleGroup.Item key={c} value={c} className="chip" style={{ ['--chip-color' as string]: CATEGORY_META[c].color }}>
            <i />
            {CATEGORY_META[c].label}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>

      <span className="chip-divider" />

      <Popover.Root>
        <Popover.Trigger asChild>
          <button className="chip" data-state={p.orgs.size > 0 || p.showAll ? 'on' : 'off'}>
            <i style={{ background: 'var(--ink-2)' }} />
            {p.orgs.size === 0 ? 'All labs' : `${p.orgs.size} lab${p.orgs.size > 1 ? 's' : ''}`}
            {p.showAll && ' · all events'}
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content className="popover" sideOffset={8} align="start" data-no-drag>
            <h4>Frontier labs</h4>
            <div className="row">
              {labs.map((o) => (
                <OrgChip key={o} o={o} />
              ))}
            </div>
            <h4>Open-weight labs</h4>
            <div className="row">
              {openLabs.map((o) => (
                <OrgChip key={o} o={o} />
              ))}
            </div>
            <h4>Others</h4>
            <div className="row">
              {others.map((o) => (
                <OrgChip key={o} o={o} />
              ))}
            </div>
            {p.orgs.size > 0 && (
              <div className="row" style={{ marginTop: 10 }}>
                <button className="chip is-sm" onClick={() => p.onOrgs(new Set())}>
                  Reset labs
                </button>
              </div>
            )}
            <label className="toggle-row">
              <span>Show minor events at every zoom</span>
              <Switch.Root className="switch" checked={p.showAll} onCheckedChange={p.onShowAll}>
                <Switch.Thumb className="switch-thumb" />
              </Switch.Root>
            </label>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <input
        className="search"
        type="search"
        placeholder="Search events…"
        value={p.query}
        onChange={(e) => p.onQuery(e.target.value)}
        aria-label="Search events"
      />

      <span className="spacer" />

      <span className="chip is-sm" data-state="off" style={{ cursor: 'default' }} aria-live="polite">
        {p.visibleCount} / {p.totalCount}
      </span>

      <div className="zoom" role="group" aria-label="Zoom">
        <button onClick={() => p.onZoom(p.zoomIdx - 1)} disabled={p.zoomIdx === 0} aria-label="Zoom out">
          −
        </button>
        <span className="lvl">{ZOOM_LABEL[p.zoomIdx]} · {ZOOM_LEVELS[p.zoomIdx]}×</span>
        <button onClick={() => p.onZoom(p.zoomIdx + 1)} disabled={p.zoomIdx === ZOOM_LEVELS.length - 1} aria-label="Zoom in">
          +
        </button>
      </div>
    </div>
  );
}
