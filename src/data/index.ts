import type { TimelineEvent } from '../lib/types';
import { earlyEvents } from './events-early';
import { events2018to2022 } from './events-2018-2022';
import { events2023 } from './events-2023';
import { events2024 } from './events-2024';
import { events2025 } from './events-2025';
import { events2026 } from './events-2026';

export const EVENTS: TimelineEvent[] = [
  ...earlyEvents,
  ...events2018to2022,
  ...events2023,
  ...events2024,
  ...events2025,
  ...events2026,
].sort((a, b) => a.date.localeCompare(b.date));

export const LAST_UPDATED = '2026-09-23';
