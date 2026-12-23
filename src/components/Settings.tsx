import { useState } from 'react';
import { UserSettings, StatusLevel, STATUS_THRESHOLDS, STATUS_COLORS, MQDEntry, Traveler, THEMES, ThemeId } from '../types';
import { createTraveler } from '../persistence';
import { createCard, exportCSV } from '../store';
import { formatMQDs } from '../utils/formatters';

interface Props {
  settings: UserSettings;
  entries: MQDEntry[];
  onSettingsChange: (settings: UserSettings) => void;
  onEntriesChange: (entries: MQDEntry[]) => void;
  travelers: Traveler[];
  activeTravelerId: string;
  onTravelersChange: (travelers: Traveler[], activeTravelerId: string) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
}

export function Settings({
  settings,
  entries,
  onSettingsChange,
  onEntriesChange,
  travelers,
  activeTravelerId,
  onTravelersChange,
  theme,
  onThemeChange,
}: Props) {
  const activeTraveler = travelers.find((t) => t.id === activeTravelerId) ?? travelers[0];
  const [newTravelerName, setNewTravelerName] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newCardName, setNewCardName] = useState('');
  const [newCardSpend, setNewCardSpend] = useState(0);
  const [newCardRate, setNewCardRate] = useState(10);

  function handleTargetChange(level: StatusLevel) {
    onSettingsChange({ ...settings, targetLevel: level });
  }

  function addCategory() {
    if (newCategory && !settings.customCategories.includes(newCategory)) {
      onSettingsChange({
        ...settings,
        customCategories: [...settings.customCategories, newCategory],
      });
      setNewCategory('');
    }
  }

  function removeCategory(cat: string) {
    onSettingsChange({
      ...settings,
      customCategories: settings.customCategories.filter((c) => c !== cat),
    });
  }

  function addCard() {
    if (newCardName) {
      onSettingsChange({
        ...settings,
        cards: [...settings.cards, createCard(newCardName, newCardSpend, newCardRate)],
      });
      setNewCardName('');
      setNewCardSpend(0);
      setNewCardRate(10);
    }
  }

  function removeCard(id: string) {
    onSettingsChange({
      ...settings,
      cards: settings.cards.filter((c) => c.id !== id),
    });
  }

  function updateCard(id: string, field: string, value: number | string) {
    onSettingsChange({
      ...settings,
      cards: settings.cards.map((c) =>
        c.id === id ? { ...c, [field]: value } : c
      ),
    });
  }

  function handleExport() {
    const csv = exportCSV(entries);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mqd-activity-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleClearData() {
    if (confirm(`This will delete all saved activity for ${activeTraveler.name}, in every year. Are you sure?`)) {
      onEntriesChange([]);
    }
  }

  function addTraveler() {
    const name = newTravelerName.trim();
    if (!name) return;
    const traveler = createTraveler(name);
    onTravelersChange([...travelers, traveler], traveler.id);
    setNewTravelerName('');
  }

  function renameTraveler(id: string, name: string) {
    onTravelersChange(travelers.map((t) => (t.id === id ? { ...t, name } : t)), activeTravelerId);
  }

  function removeTraveler(target: Traveler) {
    if (travelers.length <= 1) return;
    const count = target.entries.length;
    if (!confirm(`This will delete ${target.name} and their ${count} saved ${count === 1 ? 'entry' : 'entries'}. Are you sure?`)) return;
    const remaining = travelers.filter((t) => t.id !== target.id);
    onTravelersChange(remaining, target.id === activeTravelerId ? remaining[0].id : activeTravelerId);
  }

  return (
    <div className="settings-panel">
      <h2>Settings</h2>

      <div className="card">
        <h3>Appearance</h3>
        <p className="card-description">The color scheme applies to the whole app, for every traveler.</p>
        <div className="theme-grid">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-btn${t.id === theme ? ' active' : ''}`}
              aria-pressed={t.id === theme}
              onClick={() => onThemeChange(t.id)}
            >
              <span className="theme-swatches" aria-hidden="true">
                {t.swatches.map((c, i) => (
                  <span key={i} style={{ background: c }} />
                ))}
              </span>
              {t.name}
              <span className="theme-note">{t.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Travelers</h3>
        <p className="card-description">
          Each traveler has their own activity, status target, cards and anticipated trips.
          The settings below apply to <strong>{activeTraveler.name}</strong>.
        </p>
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th className="num">Saved entries</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {travelers.map((t) => (
              <tr key={t.id}>
                <td>
                  <input
                    className="traveler-name-input"
                    aria-label="Traveler name"
                    value={t.name}
                    onChange={(e) => renameTraveler(t.id, e.target.value)}
                  />
                </td>
                <td className="num">{t.entries.length}</td>
                <td>
                  {travelers.length > 1 && (
                    <button className="btn-icon danger" aria-label={`Remove ${t.name}`} onClick={() => removeTraveler(t)}>
                      &times;
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="form-row compact">
          <input
            placeholder="Traveler name"
            value={newTravelerName}
            onChange={(e) => setNewTravelerName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTraveler()}
          />
          <button className="btn" onClick={addTraveler}>Add Traveler</button>
        </div>
      </div>

      <div className="card">
        <h3>Status Target</h3>
        <div className="target-grid">
          {(Object.keys(STATUS_THRESHOLDS) as Exclude<StatusLevel, 'Custom'>[]).map((level) => (
            <button
              key={level}
              className={`target-btn ${settings.targetLevel === level ? 'active' : ''}`}
              onClick={() => handleTargetChange(level)}
              style={{ '--tier-color': STATUS_COLORS[level] } as React.CSSProperties}
            >
              <span className="tier-badge" />
              <span className="target-level">{level}</span>
              <span className="target-amount">{formatMQDs(STATUS_THRESHOLDS[level])}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Credit Cards (for spending forecast)</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Card</th>
              <th className="num">Monthly Spend</th>
              <th className="num">$ per MQD</th>
              <th className="num">MQDs/mo</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {settings.cards.map((card) => (
              <tr key={card.id}>
                <td className="card-name">{card.name}</td>
                <td className="num">
                  <input
                    type="number"
                    value={card.monthlySpend || ''}
                    onChange={(e) => updateCard(card.id, 'monthlySpend', Number(e.target.value))}
                    className="table-input"
                    placeholder="0"
                    style={{ width: '6em' }}
                  />
                </td>
                <td className="num">
                  <input
                    type="number"
                    value={card.mqdRate}
                    onChange={(e) => updateCard(card.id, 'mqdRate', Number(e.target.value))}
                    className="table-input"
                    style={{ width: '4em' }}
                  />
                </td>
                <td className="num">
                  {formatMQDs(Math.round(card.monthlySpend / card.mqdRate))}
                </td>
                <td>
                  <button className="btn-icon danger" onClick={() => removeCard(card.id)}>
                    &times;
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="form-row compact">
          <input placeholder="Card name" value={newCardName} onChange={(e) => setNewCardName(e.target.value)} />
          <input type="number" placeholder="Monthly spend" value={newCardSpend || ''} onChange={(e) => setNewCardSpend(Number(e.target.value))} />
          <input type="number" placeholder="$ per MQD" value={newCardRate || ''} onChange={(e) => setNewCardRate(Number(e.target.value))} />
          <button className="btn" onClick={addCard}>Add Card</button>
        </div>
      </div>

      <div className="card">
        <h3>Custom MQD Categories</h3>
        <p className="card-description">
          Add categories for any additional Delta incentives or promotions that earn MQDs.
        </p>
        {settings.customCategories.length > 0 && (
          <div className="tag-list">
            {settings.customCategories.map((cat) => (
              <span key={cat} className="tag">
                {cat}
                <button className="tag-remove" onClick={() => removeCategory(cat)}>
                  &times;
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="form-row compact">
          <input
            placeholder="Category name"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addCategory()}
          />
          <button className="btn" onClick={addCategory}>Add</button>
        </div>
      </div>

      <div className="card">
        <h3>Data Management</h3>
        <div className="button-row">
          <button className="btn" onClick={handleExport}>Export Activity (CSV)</button>
          <button className="btn danger" onClick={handleClearData}>Clear Activity for {activeTraveler.name}</button>
        </div>
      </div>
    </div>
  );
}
