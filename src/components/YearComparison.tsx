import { MQDEntry, DEFAULT_CATEGORIES, STATUS_THRESHOLDS, StatusLevel } from '../types';
import { formatMQDs } from '../utils/formatters';

interface Props {
  travelerName: string;
  entries: MQDEntry[]; // every year for this traveler
  selectedYear: number;
  onSelectYear: (year: number) => void;
}

type Tier = Exclude<StatusLevel, 'Custom'>;

// Highest Medallion tier whose threshold the total meets, if any.
function tierReached(total: number): Tier | null {
  const tiers = (Object.keys(STATUS_THRESHOLDS) as Tier[]).sort(
    (a, b) => STATUS_THRESHOLDS[b] - STATUS_THRESHOLDS[a]
  );
  return tiers.find((t) => total >= STATUS_THRESHOLDS[t]) ?? null;
}

export function YearComparison({ travelerName, entries, selectedYear, onSelectYear }: Props) {
  // category -> year -> MQDs (complete and pending together)
  const byCategory = new Map<string, Map<number, number>>();
  const yearTotals = new Map<number, number>();
  const yearPending = new Map<number, number>();

  for (const e of entries) {
    const year = parseInt(e.date.slice(0, 4));
    if (Number.isNaN(year)) continue;
    const row = byCategory.get(e.category) ?? new Map<number, number>();
    row.set(year, (row.get(year) ?? 0) + e.totalMQDs);
    byCategory.set(e.category, row);
    yearTotals.set(year, (yearTotals.get(year) ?? 0) + e.totalMQDs);
    if (e.status === 'Pending') {
      yearPending.set(year, (yearPending.get(year) ?? 0) + e.totalMQDs);
    }
  }

  const years = [...yearTotals.keys()].sort((a, b) => a - b);

  // Built-in categories first, in their usual order, then any others by name.
  const categories = [...byCategory.keys()].sort((a, b) => {
    const ia = DEFAULT_CATEGORIES.indexOf(a);
    const ib = DEFAULT_CATEGORIES.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? Infinity : ia) - (ib === -1 ? Infinity : ib);
    return a.localeCompare(b);
  });

  const rowTotal = (row: Map<number, number>) => [...row.values()].reduce((sum, v) => sum + v, 0);
  const grandTotal = [...yearTotals.values()].reduce((sum, v) => sum + v, 0);
  const anyPending = yearPending.size > 0;

  return (
    <div className="year-comparison">
      <h2>MQDs by Year &mdash; {travelerName}</h2>

      {years.length === 0 ? (
        <div className="card">
          <p className="card-description">No activity saved for {travelerName} yet.</p>
        </div>
      ) : (
        <div className="card">
          <h3>MQDs by Category</h3>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  {years.map((y) => (
                    <th key={y} className="num">
                      <button
                        className={`year-link ${y === selectedYear ? 'current' : ''}`}
                        title={`Show ${y} on the Dashboard`}
                        onClick={() => onSelectYear(y)}
                      >
                        {y}
                      </button>
                    </th>
                  ))}
                  {years.length > 1 && <th className="num">All years</th>}
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => {
                  const row = byCategory.get(cat)!;
                  return (
                    <tr key={cat}>
                      <td>{cat}</td>
                      {years.map((y) => (
                        <td key={y} className="num">
                          {row.has(y) ? formatMQDs(row.get(y)!) : <span className="muted">&mdash;</span>}
                        </td>
                      ))}
                      {years.length > 1 && <td className="num">{formatMQDs(rowTotal(row))}</td>}
                    </tr>
                  );
                })}
                <tr className="total-row">
                  <td>Total</td>
                  {years.map((y) => (
                    <td key={y} className="num">{formatMQDs(yearTotals.get(y) ?? 0)}</td>
                  ))}
                  {years.length > 1 && <td className="num">{formatMQDs(grandTotal)}</td>}
                </tr>
                {anyPending && (
                  <tr>
                    <td className="muted">of which pending</td>
                    {years.map((y) => (
                      <td key={y} className="num muted">
                        {yearPending.has(y) ? formatMQDs(yearPending.get(y)!) : <>&mdash;</>}
                      </td>
                    ))}
                    {years.length > 1 && <td />}
                  </tr>
                )}
                <tr>
                  <td>Status reached</td>
                  {years.map((y) => (
                    <td key={y} className="num">
                      {tierReached(yearTotals.get(y) ?? 0) ?? <span className="muted">&mdash;</span>}
                    </td>
                  ))}
                  {years.length > 1 && <td />}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="card-description year-comparison-note">
            Totals include pending MQDs. Status reached uses the standard thresholds
            (Silver $5,000, Gold $10,000, Platinum $15,000, Diamond $28,000). Select a year
            heading to open that year on the Dashboard.
          </p>
        </div>
      )}
    </div>
  );
}
