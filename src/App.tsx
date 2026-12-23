import { useCallback, useEffect, useRef, useState } from 'react';
import { AppData, MQDEntry, UserSettings, Tab, Traveler, THEMES, ThemeId, DEFAULT_THEME } from './types';
import { loadAppData, saveAppData } from './persistence';
import { Dashboard } from './components/Dashboard';
import { YearComparison } from './components/YearComparison';
import { ActivityTable } from './components/ActivityTable';
import { ImportPanel } from './components/ImportPanel';
import { Settings } from './components/Settings';
import { HowToUse } from './components/HowToUse';
import './App.css';

type LoadState = 'loading' | 'ready' | 'error';
type SaveState = 'saved' | 'saving' | 'error';

const SAVE_DELAY_MS = 400;

function yearOf(entry: MQDEntry): number {
  return parseInt(entry.date.slice(0, 4));
}

export default function App() {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState('');
  const [data, setData] = useState<AppData | null>(null);
  const [dataFile, setDataFile] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState('');
  const [tab, setTab] = useState<Tab>('dashboard');
  const [tipDismissed, setTipDismissed] = useState(false);
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);

  // Saving: the latest data waits in `pending` until it has been written.
  // `latest` mirrors `data` so two changes made in one event handler build on each other.
  const latest = useRef<AppData | null>(null);
  const pending = useRef<AppData | null>(null);
  const saving = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (saving.current || !pending.current) return;
    saving.current = true;
    setSaveState('saving');
    try {
      while (pending.current) {
        const toSave: AppData = pending.current;
        await saveAppData(toSave);
        // Only clear it if nothing newer arrived while this save was in flight.
        if (pending.current === toSave) pending.current = null;
      }
      setSaveState('saved');
      setSaveError('');
    } catch (e) {
      console.error('Saving MQD data failed:', e);
      setSaveError(e instanceof Error ? e.message : 'Unknown error');
      setSaveState('error');
    } finally {
      saving.current = false;
    }
  }, []);

  const load = useCallback(async () => {
    setLoadState('loading');
    try {
      const result = await loadAppData();
      latest.current = result.data;
      setData(result.data);
      setDataFile(result.file);
      setLoadState('ready');
    } catch (e) {
      console.error('Loading MQD data failed:', e);
      setLoadError(e instanceof Error ? e.message : 'Unknown error');
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // The color scheme is a data-theme attribute on <html>; App.css does the rest.
  const theme = data?.theme ?? DEFAULT_THEME;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // If the page is closed before the delayed save runs, send it on the way out.
  // Browsers cap such requests at about 64 KB, so this is a best effort; the
  // normal save has already run unless the page closes within SAVE_DELAY_MS.
  useEffect(() => {
    function onPageHide() {
      if (pending.current && !saving.current) {
        window.clearTimeout(timer.current);
        void saveAppData(pending.current, true).catch((e: unknown) => {
          console.error('Saving MQD data on page close failed:', e);
        });
      }
    }
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  // Every change to saved data goes through here, so nothing can be changed without being saved.
  const update = useCallback(
    (change: (current: AppData) => AppData) => {
      if (!latest.current) return;
      const next = change(latest.current);
      latest.current = next;
      pending.current = next;
      setData(next);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush]
  );

  if (loadState === 'loading') {
    return (
      <div className="app">
        <main className="app-main">
          <p className="load-message">Loading saved data&hellip;</p>
        </main>
      </div>
    );
  }

  if (loadState === 'error' || !data) {
    return (
      <div className="app">
        <main className="app-main">
          <div className="data-alert">
            <strong>Your saved data could not be loaded.</strong>
            <span>{loadError}</span>
            <span>Nothing has been changed. The app will not start until the data loads, so it cannot overwrite your file.</span>
            <button className="btn" onClick={() => void load()}>Try again</button>
          </div>
        </main>
      </div>
    );
  }

  const traveler = data.travelers.find((t) => t.id === data.activeTravelerId) ?? data.travelers[0];
  const entries = traveler.entries;
  const settings = traveler.settings;
  const yearEntries = entries.filter((e) => yearOf(e) === year);
  const years = [...new Set([currentYear, year, ...entries.map(yearOf)])]
    .filter((y) => !Number.isNaN(y))
    .sort((a, b) => b - a);

  function updateTraveler(change: (t: Traveler) => Traveler) {
    const id = traveler.id;
    update((d) => ({ ...d, travelers: d.travelers.map((t) => (t.id === id ? change(t) : t)) }));
  }

  const setTheme = (next: ThemeId) => update((d) => ({ ...d, theme: next }));
  const setEntries = (next: MQDEntry[]) => updateTraveler((t) => ({ ...t, entries: next }));
  const setSettings = (next: UserSettings) => updateTraveler((t) => ({ ...t, settings: next }));
  // The Activity tab edits one year's entries; the other years are kept as they are.
  const setYearEntries = (next: MQDEntry[]) =>
    updateTraveler((t) => ({ ...t, entries: [...t.entries.filter((e) => yearOf(e) !== year), ...next] }));

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-brand">
          <div className="logo-pill">
            <img src="/logo-white.svg" alt="MQD Tracker" className="app-logo" />
          </div>
          <div className="header-text">
            <h1 className="app-title">MQD Tracker <span className="beta-badge">Beta</span></h1>
          </div>
          <div className="header-selectors">
            <select
              aria-label="Traveler"
              value={traveler.id}
              onChange={(e) => update((d) => ({ ...d, activeTravelerId: e.target.value }))}
            >
              {data.travelers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <select aria-label="Year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
        <nav className="tab-nav">
          <button className={tab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>
            Dashboard
          </button>
          <button className={tab === 'by-year' ? 'active' : ''} onClick={() => setTab('by-year')}>
            By Year
          </button>
          <button className={tab === 'activity' ? 'active' : ''} onClick={() => setTab('activity')}>
            Activity
          </button>
          <button className={tab === 'import' ? 'active' : ''} onClick={() => setTab('import')}>
            Import
          </button>
          <button className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>
            Settings
          </button>
          <button className={tab === 'how-to-use' ? 'active' : ''} onClick={() => setTab('how-to-use')}>
            How to Use
          </button>
        </nav>
      </header>

      <main className="app-main">
        {saveState === 'error' && (
          <div className="data-alert sticky" role="alert">
            <strong>Your latest changes are not saved.</strong>
            <span>{saveError}</span>
            <button className="btn" onClick={() => void flush()}>Try saving again</button>
          </div>
        )}
        {entries.length === 0 && !tipDismissed && tab !== 'import' && tab !== 'how-to-use' && (
          <div className="getting-started-tip">
            <span>
              Get started by uploading your MQD Account Activity PDF
              {' '}<button className="tip-link" onClick={() => setTab('import')}>Go to Import &rarr;</button>
            </span>
            <button className="tip-dismiss" onClick={() => setTipDismissed(true)}>&times;</button>
          </div>
        )}
        {tab === 'dashboard' && (
          <Dashboard
            key={traveler.id}
            entries={yearEntries}
            year={year}
            settings={settings}
            onSettingsChange={setSettings}
          />
        )}
        {tab === 'by-year' && (
          <YearComparison
            travelerName={traveler.name}
            entries={entries}
            selectedYear={year}
            onSelectYear={(y) => {
              setYear(y);
              setTab('dashboard');
            }}
          />
        )}
        {tab === 'activity' && (
          <ActivityTable
            key={`${traveler.id}-${year}`}
            entries={yearEntries}
            customCategories={settings.customCategories}
            onEntriesChange={setYearEntries}
          />
        )}
        {tab === 'import' && (
          <ImportPanel
            key={traveler.id}
            entries={entries}
            settings={settings}
            onEntriesChange={setEntries}
            onSettingsChange={setSettings}
            onNavigate={setTab}
          />
        )}
        {tab === 'settings' && (
          <Settings
            key={traveler.id}
            theme={theme}
            onThemeChange={setTheme}
            settings={settings}
            entries={entries}
            onSettingsChange={setSettings}
            onEntriesChange={setEntries}
            travelers={data.travelers}
            activeTravelerId={traveler.id}
            onTravelersChange={(travelers, activeTravelerId) =>
              update((d) => ({ ...d, travelers, activeTravelerId }))
            }
          />
        )}
        {tab === 'how-to-use' && <HowToUse dataFile={dataFile} />}
      </main>

      <footer className="app-footer">
        <p>&copy; 2026 Erik Josephson. All rights reserved.</p>
        <p>
          Your data is saved on this computer only and is never sent anywhere.{' '}
          <span className={`save-status ${saveState}`}>
            {saveState === 'saved' ? 'All changes saved.' : saveState === 'saving' ? 'Saving\u2026' : 'Not saved.'}
          </span>
        </p>
        {data && (
          <p className="footer-theme">
            <label>
              Color scheme
              <select value={theme} onChange={(e) => setTheme(e.target.value as ThemeId)}>
                {THEMES.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </label>
          </p>
        )}
        <p className="disclaimer">
          This app is not affiliated with, endorsed by, or in any way officially connected to Delta Air Lines, Inc.
          All trademarks and service marks are the property of their respective owners.
        </p>
      </footer>
    </div>
  );
}
