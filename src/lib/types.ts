export type Category = 'closed' | 'open' | 'research' | 'industry' | 'policy';

export type Org =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'meta'
  | 'xai'
  | 'deepseek'
  | 'alibaba'
  | 'moonshot'
  | 'zai'
  | 'mistral'
  | 'microsoft'
  | 'nvidia'
  | 'apple'
  | 'amazon'
  | 'stability'
  | 'midjourney'
  | 'academia'
  | 'government'
  | 'other';

export type Importance = 1 | 2 | 3; // 3 = disruption, 2 = major, 1 = minor

export interface SourceLink {
  label: string;
  url: string;
  kind?: 'official' | 'paper' | 'x' | 'press' | 'wiki' | 'code';
}

export interface TimelineEvent {
  id: string;
  date: string; // ISO yyyy-mm-dd
  dateApprox?: boolean; // true when only the month is known
  title: string;
  short: string; // one line
  category: Category;
  org: Org;
  importance: Importance;
  tags?: string[];
  details: string; // paragraph
  facts?: { label: string; value: string }[];
  sources: SourceLink[];
}

export const CATEGORY_META: Record<Category, { label: string; color: string; lane: number }> = {
  closed: { label: 'Closed models', color: 'var(--c-closed)', lane: 0 },
  open: { label: 'Open weights', color: 'var(--c-open)', lane: 1 },
  research: { label: 'Research', color: 'var(--c-research)', lane: 2 },
  industry: { label: 'Industry & products', color: 'var(--c-industry)', lane: 3 },
  policy: { label: 'Policy & safety', color: 'var(--c-policy)', lane: 4 },
};

export const ORG_META: Record<Org, { label: string; short: string }> = {
  openai: { label: 'OpenAI', short: 'OAI' },
  anthropic: { label: 'Anthropic', short: 'ANT' },
  google: { label: 'Google DeepMind', short: 'GDM' },
  meta: { label: 'Meta', short: 'META' },
  xai: { label: 'xAI', short: 'xAI' },
  deepseek: { label: 'DeepSeek', short: 'DS' },
  alibaba: { label: 'Alibaba Qwen', short: 'QWEN' },
  moonshot: { label: 'Moonshot Kimi', short: 'KIMI' },
  zai: { label: 'Z.ai (GLM)', short: 'GLM' },
  mistral: { label: 'Mistral', short: 'MIS' },
  microsoft: { label: 'Microsoft', short: 'MSFT' },
  nvidia: { label: 'NVIDIA', short: 'NVDA' },
  apple: { label: 'Apple', short: 'AAPL' },
  amazon: { label: 'Amazon', short: 'AMZN' },
  stability: { label: 'Stability AI', short: 'SAI' },
  midjourney: { label: 'Midjourney', short: 'MJ' },
  academia: { label: 'Academia', short: 'ACAD' },
  government: { label: 'Governments', short: 'GOV' },
  other: { label: 'Other', short: '—' },
};
