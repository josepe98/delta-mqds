export function HowToUse({ dataFile }: { dataFile: string }) {
  return (
    <div className="how-to-use">
      <h2>How to Use</h2>

      <div className="card">
        <h3>Getting Started</h3>
        <ol>
          <li>
            <strong>Export your MQD Account Activity.</strong> Log in to your account,
            go to your Account Activity page, and download the PDF.
          </li>
          <li>
            <strong>Choose the traveler.</strong> Pick whose MQDs you are tracking in the
            selector at the top of the page. Add or rename travelers in <strong>Settings</strong>.
            The year selector beside it chooses which year the Dashboard and Activity tabs show.
          </li>
          <li>
            <strong>Import the PDF.</strong> Go to the <strong>Import</strong> tab, select the
            year you want to track, and drag or click to upload your PDF. The parser will
            extract all your MQD activity automatically.
          </li>
          <li>
            <strong>Review and confirm.</strong> Before importing, you can review the parsed
            entries. New entries, updates to pending flights, and duplicates are clearly labeled.
            Click <strong>Import</strong> to add them to your tracker.
          </li>
          <li>
            <strong>Set your target.</strong> Go to <strong>Settings</strong> to choose your
            Medallion status goal (Silver, Gold, Platinum, or Diamond).
          </li>
          <li>
            <strong>Configure your cards.</strong> Your Delta credit cards are auto-detected
            from the PDF. In <strong>Settings</strong>, enter your monthly spend for each card
            to power the spending forecast.
          </li>
          <li>
            <strong>Add anticipated trips.</strong> On the <strong>Dashboard</strong>, use the
            Anticipated Trips card to add future trips and their estimated MQDs.
          </li>
          <li>
            <strong>Track your progress.</strong> The Dashboard shows your earned, pending, and
            projected MQDs against your target with visual progress bars.
          </li>
        </ol>
      </div>

      <div className="card">
        <h3>Other Features</h3>
        <ul>
          <li>
            <strong>Activity tab</strong> &mdash; View, filter, edit, or manually add individual
            MQD entries.
          </li>
          <li>
            <strong>Re-import</strong> &mdash; You can import the same PDF multiple times. The
            tracker will de-duplicate entries and update pending flights that have since completed.
          </li>
          <li>
            <strong>Export to CSV</strong> &mdash; Use the Data Management section in
            Settings to export your activity as a CSV file you can open in Excel or Google Sheets.
          </li>
        </ul>
      </div>

      <div className="card">
        <h3>How It Works &mdash; Privacy &amp; Security</h3>
        <ul>
          <li>
            <strong>Runs on your computer.</strong> This app runs entirely on your own computer.
            Your PDF is parsed locally in the browser &mdash; it is never uploaded anywhere.
          </li>
          <li>
            <strong>Your data is saved locally.</strong> Activity, travelers and settings are saved
            automatically to one file on this computer{dataFile ? <>: <code>{dataFile}</code></> : null}.
            They are still there the next time you open the app, in any browser.
          </li>
          <li>
            <strong>Nothing leaves this computer.</strong> There are no user accounts, no login,
            no cloud service, and no analytics or tracking of any kind.
          </li>
          <li>
            <strong>Daily backups.</strong> Before the first change of each day, the previous
            version of the file is copied into a <code>backups</code> folder beside it. The last
            14 daily copies are kept.
          </li>
        </ul>
      </div>

      <div className="card">
        <h3>Feedback</h3>
        <p style={{ fontSize: '0.9rem', lineHeight: 1.6 }}>
          Have a suggestion, found a bug, or want to request a feature? Email me
          at <a href="mailto:mqdtracker@fastmail.com">mqdtracker@fastmail.com</a>.
        </p>
      </div>
    </div>
  );
}
