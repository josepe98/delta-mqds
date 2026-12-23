export interface MQDEntry {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  category: string;
  description: string;
  origin?: string;
  destination?: string;
  flightNumber?: string;
  baseMiles: number;
  bonusMiles: number;
  totalMiles: number;
  baseMQDs: number;
  bonusMQDs: number;
  totalMQDs: number;
  ticketNumber?: string;
  postedDate?: string;
  trip?: string;
  status: 'Complete' | 'Pending';
}

export interface CardConfig {
  id: string;
  name: string;
  monthlySpend: number;
  mqdRate: number; // dollars spent per $1 MQD (e.g., 10 for Reserve, 20 for Platinum)
}

export interface AnticipatedTrip {
  id: string;
  description: string;
  mqds: number;
}

export type StatusLevel = 'Silver' | 'Gold' | 'Platinum' | 'Diamond' | 'Custom';

export interface UserSettings {
  targetLevel: StatusLevel;
  customTarget?: number;
  cards: CardConfig[];
  customCategories: string[];
  anticipatedTrips: AnticipatedTrip[];
}

export const STATUS_THRESHOLDS: Record<Exclude<StatusLevel, 'Custom'>, number> = {
  Silver: 5000,
  Gold: 10000,
  Platinum: 15000,
  Diamond: 28000,

};

export const STATUS_COLORS: Record<Exclude<StatusLevel, 'Custom'>, string> = {
  Silver: '#a8a9ad',
  Gold: '#d4a843',
  Platinum: '#7b8794',
  Diamond: '#1a5276',
};

export const DEFAULT_CATEGORIES = [
  'Flight',
  'MQD Boost',
  'MQD Headstart',
  'Delta Cars & Stays',
  'Delta Vacations',
  'Seat Upgrade',
  'Choice Benefit',
];

export type Tab = 'dashboard' | 'by-year' | 'activity' | 'import' | 'settings' | 'how-to-use';

export interface Traveler {
  id: string;
  name: string;
  entries: MQDEntry[];
  settings: UserSettings;
}

// Everything the app saves to disk.
export interface AppData {
  version: 1;
  activeTravelerId: string;
  travelers: Traveler[];
  // Color scheme; absent means the default.
  theme?: ThemeId;
}

// Color schemes. Each id matches a [data-theme] block in App.css; the swatches
// are only for the picker's preview (page, card, accent, headline figure).
export const THEMES = [
  { id: 'glass', name: 'Glass', note: 'Indigo on frosted white', swatches: ['#EEF2FF', '#4F46E5', '#10B981', '#FDE68A'] },
  { id: 'midnight-gold', name: 'Midnight and gold', note: 'Navy and gold on cream', swatches: ['#F5F1E8', '#12203A', '#D4A72C', '#F2C94C'] },
  { id: 'slate-teal', name: 'Slate and teal', note: 'Neutral grays, teal accent', swatches: ['#F1F3F5', '#1F2933', '#14B8A6', '#5EEAD4'] },
  { id: 'paper-ink', name: 'Paper and ink', note: 'Black on white, one accent', swatches: ['#FFFFFF', '#FAFAF7', '#111111', '#D9400B'] },
  { id: 'night', name: 'Night', note: 'Dark, emerald and amber', swatches: ['#0E1116', '#171C24', '#34D399', '#FBBF24'] },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];
export const DEFAULT_THEME: ThemeId = 'glass';
