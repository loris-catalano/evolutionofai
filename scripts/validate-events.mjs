// Validates the timeline data (ids, dates, categories, orgs, sources) and,
// against a git ref, how much it changed. The daily news routine runs it
// before pushing; see docs/routine-prompt.md.
//
//   npm run validate                         structural checks only
//   npm run validate -- --recent 45          also list events from the last 45 days
//   npm run validate -- --max-new 3          fail if more than 3 events were added since --base
//   npm run validate -- --check-links        request source URLs that are new since --base
//   --base <ref>        git ref to compare with (default HEAD)
//   --allow-removals    permit deleting events that exist at --base
import { execFile, execFileSync } from 'node:child_process';
import { runnerImport } from 'vite';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : undefined;
};

const load = async (path) => (await runnerImport(path, { configFile: false, logLevel: 'silent' })).module;
const { EVENTS, LAST_UPDATED } = await load('./src/data/index.ts');
const { ORG_META, CATEGORY_META } = await load('./src/lib/types.ts');

const errors = [];
const warnings = [];
const DAY = 864e5;
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
// one day of slack so a run just after midnight UTC is not flagged
const tomorrow = isoDay(Date.now() + DAY);
const KINDS = new Set(['official', 'paper', 'x', 'press', 'wiki', 'code']);
const MAX_TITLE = 40;

const isIsoDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && isoDay(Date.parse(s)) === s;

// 1. structure of every event
const ids = new Set();
const insecure = []; // http:// sources, allowed only if they predate --base
for (const e of EVENTS) {
  const at = `${e.id ?? '(missing id)'}:`;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id ?? '')) errors.push(`${at} id must be kebab-case`);
  if (ids.has(e.id)) errors.push(`${at} duplicate id`);
  ids.add(e.id);
  if (!isIsoDate(e.date)) errors.push(`${at} date "${e.date}" is not a valid yyyy-mm-dd date`);
  else if (e.date > tomorrow) errors.push(`${at} date ${e.date} is in the future`);
  if (!(e.category in CATEGORY_META)) errors.push(`${at} unknown category "${e.category}"`);
  if (!(e.org in ORG_META)) errors.push(`${at} unknown org "${e.org}" (add it to ORG_META first)`);
  if (![1, 2, 3].includes(e.importance)) errors.push(`${at} importance must be 1, 2 or 3`);
  for (const field of ['title', 'short', 'details']) {
    if (typeof e[field] !== 'string' || !e[field].trim()) errors.push(`${at} ${field} is empty`);
  }
  if (!Array.isArray(e.sources) || e.sources.length === 0) errors.push(`${at} needs at least one source`);
  const urls = new Set();
  for (const s of e.sources ?? []) {
    if (!s.label?.trim()) errors.push(`${at} source without a label`);
    if (s.kind && !KINDS.has(s.kind)) errors.push(`${at} unknown source kind "${s.kind}"`);
    let url;
    try {
      url = new URL(s.url);
    } catch {
      errors.push(`${at} invalid source URL "${s.url}"`);
      continue;
    }
    if (url.protocol === 'http:') insecure.push({ at, url: s.url });
    else if (url.protocol !== 'https:') errors.push(`${at} source URL must use https: ${s.url}`);
    if (urls.has(s.url)) errors.push(`${at} duplicate source ${s.url}`);
    urls.add(s.url);
  }
}

const newest = EVENTS.reduce((max, e) => (e.date > max ? e.date : max), '');
if (!isIsoDate(LAST_UPDATED)) errors.push(`LAST_UPDATED "${LAST_UPDATED}" is not a valid date`);
else if (LAST_UPDATED > tomorrow) errors.push(`LAST_UPDATED ${LAST_UPDATED} is in the future`);
else if (LAST_UPDATED < newest) errors.push(`LAST_UPDATED ${LAST_UPDATED} is older than the newest event (${newest})`);

// 2. changes since the base ref, read straight from git so no build is needed
const base = option('base') ?? 'HEAD';
let baseIds;
let baseUrls;
try {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const files = git('ls-tree', '--name-only', base, 'src/data/').split('\n').filter((f) => /events-[^/]+\.ts$/.test(f));
  const text = files.map((f) => git('show', `${base}:${f}`)).join('\n');
  baseIds = new Set([...text.matchAll(/^\s*id: '([^']+)'/gm)].map((m) => m[1]));
  baseUrls = new Set([...text.matchAll(/url: '([^']+)'/g)].map((m) => m[1]));
} catch {
  warnings.push(`could not read ${base} from git, so change checks were skipped`);
}

for (const { at, url } of insecure) {
  if (!baseUrls) warnings.push(`${at} source URL is not https: ${url}`);
  else if (!baseUrls.has(url)) errors.push(`${at} new source URLs must use https: ${url}`);
}

if (baseIds) {
  const added = EVENTS.filter((e) => !baseIds.has(e.id));
  const removed = [...baseIds].filter((id) => !ids.has(id));
  console.log(`${added.length} new event(s) since ${base}${added.length ? ':' : ''}`);
  for (const e of added) {
    console.log(`  + ${e.date} [${e.importance}] ${e.category} ${e.id}: ${e.title}`);
    if (e.title.length > MAX_TITLE) warnings.push(`${e.id}: title is ${e.title.length} chars; titles over ${MAX_TITLE} wrap and collide on the timeline`);
  }
  if (removed.length && !flag('allow-removals')) errors.push(`events removed since ${base}: ${removed.join(', ')} (pass --allow-removals if intended)`);
  const maxNew = option('max-new');
  if (maxNew !== undefined && added.length > Number(maxNew)) {
    errors.push(`${added.length} new events exceed the limit of ${maxNew}; keep the most important and fold the rest into existing events`);
  }
} else if (option('max-new') !== undefined) {
  errors.push('--max-new needs git history to compare against');
}

const recent = option('recent');
if (recent !== undefined) {
  const since = isoDay(Date.now() - Number(recent) * DAY);
  console.log(`events since ${since}:`);
  for (const e of EVENTS.filter((ev) => ev.date >= since)) {
    console.log(`  ${e.date} [${e.importance}] ${e.category.padEnd(8)} ${e.id}: ${e.title}`);
  }
}

// 3. source links added since the base ref. Only a definite 404/410 or a
// domain that does not resolve fails; paywalls and bot walls (401/403/429)
// and server hiccups are reported as warnings.
if (flag('check-links') && baseUrls) {
  const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
  const probe = (url) =>
    new Promise((resolve) => {
      // curl rather than fetch: it honours HTTPS_PROXY in sandboxed environments
      execFile('curl', ['-sS', '-L', '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '20', '-A', UA, url], (err, stdout, stderr) => {
        resolve({ status: Number(stdout) || 0, exit: err?.code, message: (stderr || err?.message || '').trim() });
      });
    });

  const fresh = [...new Set(EVENTS.flatMap((e) => e.sources.map((s) => s.url)))].filter((u) => !baseUrls.has(u));
  const canary = fresh.length ? await probe('https://en.wikipedia.org/wiki/Artificial_intelligence') : null;
  if (!fresh.length) {
    console.log('no new source links to check');
  } else if (canary.exit === 'ENOENT') {
    warnings.push('curl is not installed, so links were not checked');
  } else if (canary.status < 200 || canary.status >= 400) {
    warnings.push(`network looks restricted (${canary.message || `HTTP ${canary.status}`}), so links were not checked`);
  } else {
    const results = await Promise.all(fresh.map(async (url) => ({ url, ...(await probe(url)) })));
    for (const r of results) {
      if (r.status >= 200 && r.status < 400) continue;
      if (r.status === 404 || r.status === 410) errors.push(`broken source link (HTTP ${r.status}): ${r.url}`);
      else if (r.exit === 6) errors.push(`source domain does not resolve: ${r.url}`);
      else warnings.push(`could not confirm ${r.url} (${r.status ? `HTTP ${r.status}` : r.message})`);
    }
    console.log(`checked ${fresh.length} new source link(s)`);
  }
}

for (const w of warnings) console.warn(`warning: ${w}`);
for (const e of errors) console.error(`error: ${e}`);
console.log(errors.length ? `✗ ${errors.length} error(s)` : `✓ ${EVENTS.length} events valid`);
process.exit(errors.length ? 1 : 0);
