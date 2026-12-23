# MQD Tracker — Requirements Document

## 1. Purpose

A web-based tool that helps airline loyalty program members track their Medallion Qualifying Dollars (MQDs) toward status goals. Users upload their Account Activity PDF, and the site parses, de-duplicates, and visualizes their progress. The app runs only on the user's own computer and saves its data there, so progress can be tracked across sessions and years for more than one traveler.

## 2. Functional Requirements

### 2.1 PDF Import & Parsing
- Parse Account Activity PDFs client-side using pdf.js (pdfjs-dist)
- Extract all MQD-relevant entries: flights, MQD Boost, MQD Headstart, Delta Cars & Stays (including Delta.com hotel and rental-car bookings), Delta Vacations, Seat Upgrade, Choice Benefit (an MQD boost chosen as a Medallion Choice Benefit)
- Find posted entries by structure (a title line followed by a line starting with the activity date), not by a list of known titles, so an unfamiliar kind of activity becomes its own entry instead of being merged into the one above it. Unfamiliar activity that earned MQDs is imported as category "Other"; unfamiliar activity with no MQDs is skipped. When a later import recognises an entry that was saved as "Other", it replaces that entry with the categorized one rather than adding a copy.
- Handle both posted (complete) and pending entries
- Support year filtering to exclude prior-year data from multi-year PDFs
- Skip non-MQD entries: refunds, award redemptions, seat purchases
- Enforce 20 MB file size limit with a user-facing error message
- Detect codeshare flights credited to Delta (e.g. Air France operating as DL codeshare)

### 2.2 De-duplication
- Fingerprint entries by date + category + amount + flight number
- On re-import, detect and skip duplicates
- Update pending entries that have since completed

### 2.3 Dashboard
- Shows the selected traveler and the selected year only (both chosen in the header)
- Hero card showing Earned, Pending, and Total MQDs against the user's target
- Color-segmented progress bar (green = earned, yellow = pending)
- MQDs by Category table (Complete / Pending / Total)
- MQDs by Trip table
- Monthly Timeline with Earned, Pending, Cumulative, and % of Target columns
- Projected Year-End hero card showing Earned + Pending + Projected = Total
- Projected progress bar with color segments (green/yellow/blue) and target marker when exceeding 100%
- Spending Forecast card with per-card monthly spend/MQDs table
- Anticipated Trips card for manually adding future trip MQD estimates

### 2.3b Appearance
- Five color schemes (Glass, Midnight and gold, Slate and teal, Paper and ink, Night), chosen in Settings or from the footer; the choice applies to the whole app and is saved in the data file
- Each scheme is a set of CSS variables selected by a `data-theme` attribute on the page; components do not hold colors of their own
- The Dashboard's headline figure is the amount still needed to reach the target (or the amount above it)

### 2.3a By Year
- For the selected traveler, a table of MQDs by category with one column per year that has saved activity, plus an all-years column when there is more than one year
- Total row (complete and pending together), a pending row when any MQDs are pending, and the Medallion status reached each year under the standard thresholds
- Selecting a year heading opens that year on the Dashboard

### 2.4 Activity Table
- Full list of the selected traveler's entries for the selected year
- Filtering by category and status
- Inline editing of entries
- Manual entry creation
- Delete entries

### 2.5 Settings
- Travelers: add, rename and remove travelers. Each traveler has their own activity, status target, cards, custom categories and anticipated trips. At least one traveler always exists.
- Status target selection: Silver ($5,000), Gold ($10,000), Platinum ($15,000), Diamond ($28,000)
- Credit card configuration for spending forecast (auto-detected from PDF, with editable monthly spend and MQD rate)
- Custom MQD categories for future incentives
- Data management: export the selected traveler's activity to CSV, clear the selected traveler's activity

### 2.6 Projections
- Credit card spending projection: monthly MQD boost x months remaining (including partial current month). A past year has zero months remaining; a future year has twelve.
- Anticipated trips: user-entered future trip MQDs
- Combined projection shown in Projected Year-End bar

### 2.7 CSV Export
- Export all activity entries as a CSV file
- Columns: Date, Category, Description, Origin, Destination, Flight, Base MQDs, Bonus MQDs, Total MQDs, Status, Trip
- Proper escaping for commas, quotes, and newlines
- Formula injection protection (prefix `=`, `+`, `-`, `@` cells with single quote)

### 2.8 How to Use Page
- Step-by-step instructions for using the site
- Privacy and security information

### 2.9 Import Tab
- Imports into the selected traveler; de-duplication checks that traveler's saved entries in every year
- Drag-and-drop or click-to-upload PDF
- Year filter selector
- Review screen showing new entries, updates, and duplicates before confirming
- Import button above review tables
- Auto-navigate to Dashboard after import

### 2.10 Saved Data
- All travelers, their activity and their settings are saved automatically, a moment after every change, and loaded when the app starts.
- Data is saved to one JSON file on the user's machine, outside the repository: `~/Library/Application Support/mqd-tracker/data.json` on macOS (`~/.mqd-tracker/data.json` elsewhere). `MQD_DATA_DIR` overrides the folder.
- The file is written by the local server through `GET`/`PUT /api/data` (`server/dataStore.ts`), so the same data is available in any browser and on both the dev and preview ports.
- Writes are atomic (write a temporary file, then rename). The file and folder are readable only by the user.
- Before the first save of each day the existing file is copied to `backups/data-YYYY-MM-DD.json`; the newest 14 copies are kept.
- **Failures are loud.** If the file cannot be read or is not valid, the app shows the error and does not start, so it can never overwrite a file it could not load. If a save fails, a banner stays on screen until a save succeeds, and the footer shows "Not saved."
- The footer shows the save status at all times.

## 3. Non-Functional Requirements

### 3.1 Privacy & Data Handling
- **Local server only.** The app is served by Vite's dev or preview server on `localhost`. Its only server-side code is the small data store that reads and writes the user's data file. There is no remote backend and no database.
- **Local data storage.** Data is saved to a single file on the user's own machine (see 2.10). Nothing is saved to localStorage, cookies, session storage, or any cloud service.
- **Nothing leaves the machine.** Saved data is never transmitted anywhere other than between the browser and the local server.
- **No analytics.** There are no analytics, tracking, or telemetry scripts of any kind.
- **Local PDF processing.** PDFs are parsed entirely in the browser using JavaScript. The file is never uploaded anywhere.

### 3.2 Technology Stack
- React 19 + TypeScript
- Vite 8 (build tooling)
- pdfjs-dist (Mozilla's pdf.js for client-side PDF text extraction)
- No other runtime dependencies

### 3.3 Deployment
- Local only. The app is not hosted anywhere; it is run on the user's own machine with `npm run dev`, or `npm run build && npm run preview` for the production build.
- The local server binds to `localhost` only (port 5174 for both the dev and preview servers, so only one runs at a time).
- Security headers (CSP, `X-Frame-Options`, etc.) are sent by the preview server, configured in `vite.config.ts`.
- The local server must be running for the app to work, because it stores the data. Opening the built files directly, or serving them from a plain static host, is not supported.

## 4. Security

### 4.1 Attack Surface Analysis

The primary attack surface is **client-side PDF parsing via pdf.js**.

**What a malicious PDF could attempt:**
- Exploit a vulnerability in pdf.js to execute arbitrary JavaScript in the user's browser tab
- Inject misleading text data that gets parsed as legitimate MQD entries

**What limits the blast radius:**
- **No remote server to reach.** There is no remote backend, no API keys to steal, and no database to access.
- **Stored data is limited to MQD activity.** Code running in the tab could read or overwrite the saved travelers, activity and settings through `/api/data`. It contains no credentials or account numbers. Daily backups limit the damage of an overwrite, and the Content Security Policy (`connect-src 'self'`) blocks sending the data to another host when running the preview build.
- **Browser sandbox.** All code runs in the browser's security sandbox. It cannot access the filesystem, other tabs, or the operating system.
- **Data API is closed to other sites.** `/api/data` refuses requests whose `Host` is not local or whose `Origin` is another site, and writes require a custom header that other sites cannot send. It only ever reads and writes the one data file.
- **Same-origin policy.** Malicious code cannot read data from other sites the user is logged into.
- **Text extraction only.** The app calls `page.getTextContent()` and works with plain strings. It does not render the PDF visually, execute embedded JavaScript, or follow embedded links or actions.

**Realistic worst case:**
A crafted PDF exploits an unpatched pdf.js vulnerability to run JavaScript in the user's tab. That script could read or alter the saved MQD data, redirect the user to a phishing page, or attempt cross-origin requests (limited by CORS). It could not install malware, access other tabs, or persist after the tab is closed.

**Practical risk level: Low.** pdf.js is maintained by Mozilla and used by Firefox itself. Vulnerabilities are found and patched quickly.

### 4.2 XSS (Cross-Site Scripting)
- React auto-escapes all rendered content by default
- No use of `dangerouslySetInnerHTML` anywhere in the codebase
- Parsed PDF text is treated as plain strings throughout

### 4.3 CSV Injection
- CSV export prefixes cells starting with `=`, `+`, `-`, or `@` with a single quote to prevent formula execution in Excel and Google Sheets
- Fields containing commas, quotes, or newlines are properly quoted

### 4.4 Supply Chain
- Dependencies are limited to well-maintained, widely-used packages (React, pdf.js, Vite)
- **pdfjs-dist must be kept updated** — this is the main security-sensitive dependency

### 4.5 What Is Explicitly Not Present
- No remote server; the only server-side code is the local data store
- No database (data is one local JSON file)
- No authentication or session management
- No cookies or local storage
- No file uploads to any server
- No analytics or tracking scripts
- No user-generated content shared between users

## 5. Legal
- Licensed under the MIT License. Copyright 2026 Erik Josephson.
- Disclaimer: The site is not affiliated with, endorsed by, or in any way officially connected to Delta Air Lines, Inc. All trademarks and service marks are the property of their respective owners.
- No Delta logos or branding are used.
