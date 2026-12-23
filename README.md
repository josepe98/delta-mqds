# delta-mqds

A free, local, browser-based tool for Delta Air Lines loyalty members to track Medallion Qualification Dollars (MQDs) and forecast progress toward Silver, Gold, Platinum, or Diamond status.

Upload your Delta Account Activity PDFs and see your year-to-date MQDs, pending activity, projected year-end totals, and credit card spending forecasts — all on your own computer. No data leaves your device.

## Features

- **PDF import** — client-side parsing of Delta Account Activity statements
- **De-duplication** — re-importing the same statement won't double-count entries
- **Dashboard** — YTD progress, pending MQDs, monthly timeline, and year-end projection
- **Credit card forecast** — project MQD bonuses from card spending
- **Manual entries** — add, edit, filter, and categorize activity
- **CSV export** — download your data for your own records
- **Travelers and years** — track more than one person, and switch between years
- **By Year** — compare MQDs by category across every saved year, with the status reached each year
- **Color schemes** — five switchable themes, chosen in Settings
- **Saved locally** — everything is saved automatically to one file on your computer; no cloud, no cookies, no analytics

## Stack

React 19, TypeScript, Vite, pdf.js

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5174.

To run the production build instead: `npm run build`, then `npm run preview`, and open the same address. Both use port 5174, so stop one before starting the other.

This app is local only — it is not hosted anywhere, and it contains no analytics or tracking.

## Your data

Data is saved automatically to a single file outside this repository:

- macOS: `~/Library/Application Support/mqd-tracker/data.json`
- elsewhere: `~/.mqd-tracker/data.json`

Set `MQD_DATA_DIR` to use a different folder. Before the first change of each day, the previous version is copied to a `backups` folder beside the file; the last 14 daily copies are kept. To restore one, stop the app and copy it over `data.json`.

The local server must be running for the app to work, since it is what reads and writes the file.

## License

MIT
