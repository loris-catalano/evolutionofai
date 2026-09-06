# Evolution of AI

An interactive, horizontally scrolling timeline of the models, papers, products and
policy moves that shaped artificial intelligence, from the 1956 Dartmouth workshop to
the latest frontier releases.

## Stack

- React 19 + TypeScript, built with Vite
- `d3-scale` for a **non-linear, density-warped time scale**: each calendar year gets
  horizontal space in proportion to how many (and how important) events it contains
- GSAP + ScrollTrigger for the pinned horizontal scroll, Lenis for smooth scrolling
- Motion (`motion/react`) with `layout` + `AnimatePresence` for filter transitions
- Radix primitives (Toggle Group, Popover, Switch, Dialog) for the filter bar and event dialog
- Plain CSS with design tokens, no UI framework

## Running

```bash
npm install
npm run dev
```

`npm run build` produces a static site in `dist/`. `npm run lint` runs oxlint.

## Navigation

- Mouse wheel / trackpad (vertical or horizontal), click-and-drag, arrow keys
- `←` `→` jump between markers, `+` `−` zoom, `Enter` opens the marker under the centre,
  `Home` / `End` jump to either end
- Minimap at the bottom is click- and drag-scrubbable and tracks the viewport live; while a
  filter or search is active it shows one tick per match instead of yearly density
- Clicking the "Evolution of AI" wordmark returns to the hero
- Clusters (a numbered marker) open a list of the events they hold
- Deep links: `/#event-id` opens that event on load; every ordinary reload starts at the hero
- `prefers-reduced-motion` disables smoothing, springs and the hero animation

## Filters and zoom

- Category chips toggle the five lanes: closed models, open weights, research,
  industry & products, policy & safety
- "All labs" opens a popover to filter by organisation and to force minor events at every zoom
- Zoom levels: `1×` shows key events (importance 2 and 3); `1.6×` and above reveal
  minor events. Markers that would overlap inside a lane are clustered into a counter
  badge; clicking a cluster zooms in on it (or lists its events at max zoom)
- Search matches title, blurb, tags and organisation and ignores the importance threshold

## Adding events

Events live in `src/data/events-*.ts`, one file per era, and are merged and sorted
by `src/data/index.ts`. Add an object of type `TimelineEvent` (see `src/lib/types.ts`):

```ts
{
  id: 'unique-kebab-id',
  date: '2026-09-03',           // ISO date; set dateApprox: true when only the month is known
  title: 'GPT-6 Astra',
  short: 'One-line hook shown on the marker and dialog',
  category: 'closed',           // closed | open | research | industry | policy
  org: 'openai',                // see ORG_META in src/lib/types.ts
  importance: 3,                // 3 = disruption, 2 = major, 1 = minor (hidden at 1× zoom)
  tags: ['GPT', 'agents'],
  details: 'A short paragraph of context.',
  facts: [{ label: 'Price', value: '$10 / $50 per M tokens' }],
  sources: [
    { label: 'Official announcement', url: 'https://…', kind: 'official' },
    { label: 'X: @OpenAI', url: 'https://x.com/OpenAI', kind: 'x' },
  ],
}
```

Then bump `LAST_UPDATED` in `src/data/index.ts`. New organisations need an entry in
`ORG_META`; new categories need an entry in `CATEGORY_META` (which also defines the lane).

Source `kind` values: `official`, `paper`, `x`, `press`, `wiki`, `code`. Links marked `x`
currently point to the announcing account; swap them for the specific post URL when you have it.
