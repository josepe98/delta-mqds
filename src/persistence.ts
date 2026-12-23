import { AppData, Traveler, UserSettings, THEMES } from './types';
import { defaultSettings } from './store';

// Talks to the local data store served by the Vite dev/preview server
// (see server/dataStore.ts). Data is saved to one JSON file on this machine.

const ENDPOINT = '/api/data';

export function createTraveler(name: string): Traveler {
  return { id: crypto.randomUUID(), name, entries: [], settings: defaultSettings() };
}

export function defaultAppData(): AppData {
  const traveler = createTraveler('Me');
  return { version: 1, activeTravelerId: traveler.id, travelers: [traveler] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Accepts whatever is in the file and returns well-formed AppData, filling in
// any settings added since the file was written. Throws if the file does not
// look like this app's data, so it is never silently replaced.
export function normalizeAppData(raw: unknown): AppData {
  if (!isRecord(raw) || !Array.isArray(raw.travelers) || raw.travelers.length === 0) {
    throw new Error('The saved data file is not in the expected format.');
  }
  if (raw.version !== 1) {
    throw new Error(`The saved data file is version ${String(raw.version)}, which this app does not understand.`);
  }
  const travelers: Traveler[] = raw.travelers.map((t: unknown) => {
    if (!isRecord(t) || typeof t.id !== 'string' || typeof t.name !== 'string' || !Array.isArray(t.entries)) {
      throw new Error('The saved data file contains a traveler that is not in the expected format.');
    }
    const settings = { ...defaultSettings(), ...(isRecord(t.settings) ? t.settings : {}) } as UserSettings;
    return { id: t.id, name: t.name, entries: t.entries as Traveler['entries'], settings };
  });
  const activeTravelerId =
    typeof raw.activeTravelerId === 'string' && travelers.some((t) => t.id === raw.activeTravelerId)
      ? raw.activeTravelerId
      : travelers[0].id;
  const theme = THEMES.find((t) => t.id === raw.theme)?.id;
  return { version: 1, activeTravelerId, travelers, ...(theme ? { theme } : {}) };
}

async function errorFrom(res: Response): Promise<Error> {
  let detail = '';
  try {
    const body: unknown = await res.json();
    if (isRecord(body) && typeof body.error === 'string') detail = body.error;
  } catch {
    // response had no JSON body
  }
  return new Error(detail || `The local data store answered with status ${res.status}.`);
}

export interface LoadResult {
  data: AppData;
  file: string;
  isNew: boolean;
}

export async function loadAppData(): Promise<LoadResult> {
  const res = await fetch(ENDPOINT, { cache: 'no-store' });
  if (!res.ok) throw await errorFrom(res);
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('The local data store is not running. Start the app with "npm run dev" or "npm run preview".');
  }
  const body: unknown = await res.json();
  if (!isRecord(body) || !('data' in body)) {
    throw new Error('The local data store sent an unexpected answer.');
  }
  const file = typeof body.file === 'string' ? body.file : '';
  if (body.data === null) return { data: defaultAppData(), file, isNew: true };
  return { data: normalizeAppData(body.data), file, isNew: false };
}

export async function saveAppData(data: AppData, keepalive = false): Promise<void> {
  const res = await fetch(ENDPOINT, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-MQD-Tracker': '1' },
    body: JSON.stringify(data),
    keepalive,
  });
  if (!res.ok) throw await errorFrom(res);
  const body: unknown = await res.json();
  if (!isRecord(body) || body.ok !== true) {
    throw new Error('The local data store did not confirm the save.');
  }
}
