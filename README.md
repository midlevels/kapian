# Kapian

Kapian is a web app for studying 300 common Chinese characters with configurable flashcard sessions.

## Requirements

- Node.js 22 or later
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally http://127.0.0.1:5173).

## Build and start

```bash
npm run typecheck
npm test
npm run build
npm start
```

The production server serves the built app at http://localhost:3000. Set `PORT` to use a different port.

## Study flow

Choose Simplified Chinese with Mandarin pinyin or Traditional Chinese with Cantonese Jyutping, then select 1–300 characters. Each session contains a random, non-repeating selection. The card front shows only the chosen character; click or tap it to flip and reveal its pronunciation and English meaning. Use Previous/Next or the left/right arrow keys to navigate. Space or Enter flips the focused card.

Kapian displays only in-session progress. It does not record scores or save session history.

## Character data and attribution

The app's 300 characters retain their Simplified and Traditional forms, Mandarin pinyin, and English meanings. Cantonese readings are the Unicode Unihan 18.0.0 `kCantonese` values, expressed in Jyutping, matched to each Traditional character. The Unihan database and its data format are documented at <https://www.unicode.org/reports/tr38/>; the source data is <https://www.unicode.org/Public/18.0.0/ucd/Unihan.zip>.

The Unicode data is used under the Unicode License V3. Its copyright and permission notice is included in [UNICODE-LICENSE.txt](./UNICODE-LICENSE.txt).

## GitHub Pages deployment

The client and character deck are bundled as a static site, so GitHub Pages can host the app without an Express API. The deploy workflow runs on pushes and can also be started manually. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. The workflow publishes this site at `/kapian/` (for example, https://midlevels.github.io/kapian/).
