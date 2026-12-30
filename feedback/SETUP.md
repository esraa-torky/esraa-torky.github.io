# Switching on the feedback cards

The feedback page (`feedback.html`) sends each note to a Google Sheet that
only you can see. Nothing appears on the site until you tick it.

You do this once. It takes about 10 minutes.

## 1. Make the sheet

1. Go to [sheets.new](https://sheets.new) while signed in to your Google account.
2. Name it something like **Website feedback**.

## 2. Add the script

1. In the sheet, open **Extensions → Apps Script**.
2. Delete what's in `Code.gs`, then paste the whole of `feedback/apps-script.gs`.
3. Click **Save**.

## 3. Publish it as a web app

1. Click **Deploy → New deployment**.
2. Next to "Select type", click the gear and pick **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
   - "Anyone" only lets the site send notes and read the ones you approved.
     It does not open your sheet to anyone.
4. Click **Deploy**. Google asks you to allow access to your sheets: allow it.
   - If you see "Google hasn't verified this app", click **Advanced →
     Go to (your project)**. It's your own script, so this is expected.
5. Copy the **Web app URL**. It ends in `/exec`.

## 4. Tell the site where it is

Open `js/feedback-config.js` and paste the URL between the quotes:

```js
var FEEDBACK_URL = 'https://script.google.com/macros/s/…/exec';
```

Commit and push. The cards are now live.

## Day to day

- Each note arrives as a new row in the **Notes** tab. The tab is made for you the first time a note comes in.
- **To show a note on the site**, tick its **Approved** box.
  It appears on the Work page and the home card within a few minutes.
- The **Show** column says what the person chose:
  - `named`: show it with their name, role and LinkedIn.
  - `anon`: show it, but never their name, role or LinkedIn. The script hides them for you.
  - `private`: just for you. It is never shown, even if you tick it.
- To hide a note again, untick it. To remove it for good, delete the row.

## Visitor count

The same script also counts visits. Only you can see them, in the sheet.

- Each visit adds a row to the **Visits** tab: when, the country, the first page they opened,
  and whether this browser is new. A visit is counted once, however many pages they open.
- The **Countries** tab adds it up: total visits, new visitors, how many countries,
  and visits per country. Both tabs are made for you on the first visit.
- The country comes from the visitor's time zone. No IP address, name or ID is stored.
  Someone travelling with their phone still set to home time counts as home.
- **To stop counting yourself**, open `https://esraa-torky.github.io/?me` once
  in each browser you use (phone and laptop). That browser is then skipped.
- Visits from previewing the files on your computer are never counted.

## If you change the script later

Use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.
That keeps the same URL. A *new* deployment would give you a new URL, and you would
have to paste it into `js/feedback-config.js` again.

## If you change the cards

The statement lists live in two places, and they must match:
`SHORT` in `js/feedback.js` and `SHORT` in `feedback/apps-script.gs`.
The script uses its own copy to decide what "They agreed I bring" says, so nobody
can post made-up praise to your sheet.
