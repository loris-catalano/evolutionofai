# Curation guide

The timeline records what shaped AI, not everything that happened in AI. It holds
about five events a month (2026 so far: ~43 in eight and a half months, ~1 a month
at importance 3). **On most days nothing qualifies, and adding nothing is the
correct result.**

## Importance

When torn between two levels, pick the lower one.

| Level | Meaning | Examples already on the timeline |
|---|---|---|
| **3** Disruption | Changes what the field can do or how it works. Rare. | GPT-4o, OpenAI o1, DeepSeek-R1, IMO gold medal, GPT-6 Astra, Mythos Preview and Project Glasswing, the OpenAI–Hugging Face incident, OpenAI's Navier–Stokes proof |
| **2** Major | A new frontier or flagship model from a tracked lab; a binding national or EU policy action; an industry-structure move on the scale of Stargate or a lab merger; a concrete, verifiable commitment by a frontier lab | Gemini 3.1 Pro, Kimi K3, Grok 4.5, EU AI Act in force, US restriction on Mythos-class access, SpaceX–xAI merger, Amodei's "We Must Pace the Frontier" plan |
| **1** Minor (hidden at 1× zoom) | A named incremental release from a tracked lab (x.1, Flash, mini, Sonnet/Haiku tiers); a new product category from a major lab; a first-of-its-kind US state law | Claude Sonnet 4.6, Gemini 3.7 Flash, DeepSeek V4.1 Flash, Codex cloud agent, ChatGPT Atlas, California AI audit laws |

"Tracked lab" means an organisation in `ORG_META` (`src/lib/types.ts`). Only add a new
organisation for an event of importance 2 or higher.

## An event gets in only if all of these hold

1. **It has happened.** Released, signed, published or disclosed. Not announced for
   later, rumoured or leaked.
2. **It is verified.** There is a primary source (official post, paper, government
   document), or at least two independent reputable outlets report it.
3. **It fits a lane** (closed, open, research, industry, policy) at importance 1–3
   under the table above.
4. **It will still matter in a year.** If it would not appear in a year-in-review of
   AI, skip it.

## Always skip

- Funding rounds, valuations, IPO plans, revenue figures, layoffs
- Price changes, rate limits, model snapshots, API or SDK features, integrations,
  partnerships, advertising deals
- Third-party benchmarks, leaderboards, evals and "benchmark saturated" posts
- Essays, interviews, internal meetings and resignations, unless they carry a
  concrete commitment from a frontier lab
- Advisories, threat reports, hearings, proposed bills and lawsuits. Only signed laws,
  binding orders and court rulings with broad effect count.
- Niche or domain models (translation, music, finance, robotics) and releases from
  labs outside `ORG_META`, unless they clearly meet importance 2
- Chips and data-centre deals below Stargate scale

## Update instead of adding

If a story continues one already on the timeline, append one sentence to that
event's `details` (and add a source) instead of creating a new event. This covers
price cuts, wider rollouts, weights published later, delays, variants, expansions and
new disclosures about the same incident.

- Grok 4.7 slipping past its promised date → `grok-4-6-2026`
- The DseWiki breakout revealed in September → `hugging-face-incident-2026`

When two related milestones land within a few days (Anthropic's Fermat formalisation
and OpenAI's Navier–Stokes proof), keep the bigger one as the event and mention the
other in its `details`. Several announcements from one organisation on one day belong
in one event.

## Limits

- **At most 3 new events per update.** `npm run validate -- --max-new 3` enforces it.
  If more qualify, keep the highest importance and best-sourced ones, and fold the
  rest into existing events or drop them.
- Never delete or reorder existing events.

## Writing

- `id`: kebab-case with a year suffix, e.g. `deepseek-v4-1-flash-2026`
- `date`: the day it happened in the announcing organisation's own dateline, not the
  day it was covered. Add `dateApprox: true` when only the month is known.
- `title`: 32 characters or fewer if possible. Longer titles wrap and collide with
  neighbouring labels; the validator warns above 40.
- `short`: one line, 70 characters or fewer. A hook, not a summary.
- `details`: two or three sentences in the present tense, with concrete numbers and
  no hype. Use British spelling (organisation, optimised, formalise) to match the
  existing entries.
- `facts`: optional, for price, size or context length
- `sources`: one to three, preferring `official`, then `paper`, then `press`, then
  `wiki`. Only use URLs that appeared in search results or that you opened; never
  build a URL by guessing. Add `x` links only when you have the specific post URL.
- `tags`: reuse existing tags (`GPT`, `Claude`, `Gemini`, `open weights`, `China`,
  `agents`, `safety`, `regulation`, `coding`, `math` …) before inventing new ones.
