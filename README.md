# Kapian

Kapian is a web app for studying 900 Chinese character targets across three configurable difficulty levels.

## Requirements

- Node.js 22 or later
- npm

## Run locally in a browser

Install the dependencies, start the Vite development server, and open the
address it prints in a browser:

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally
http://127.0.0.1:5173). Keep the terminal running while you use the app.

## Build and run the compiled app

To create and run the production build locally:

```bash
npm run typecheck
npm run build
npm start
```

Then open http://localhost:3000 in a browser. Set `PORT` to use a different
port, for example `PORT=8080 npm start`.

The compiled zip can be run the same way after extracting it. From the
extracted directory, install the production dependencies and start the server:

```bash
npm install --omit=dev
npm start
```

Then open http://localhost:3000 in a browser.

## Study flow

Choose Beginner, Intermediate, or Advanced, then select Simplified Chinese with Mandarin pinyin or Traditional Chinese with Cantonese Jyutping. Each level contains 300 unique targets; choose 1–300 for a session. Targets do not repeat across levels. Each card's answer side also shows a common two-character word containing its target and the word's Mandarin Pinyin. The card front shows only the chosen character; click or tap it to flip and reveal its pronunciation, English meaning, and example. Use Previous/Next or the left/right arrow keys to navigate. Space or Enter flips the focused card. Enable **Turn this into a multiple choice graded quiz** to answer five-choice questions using the selected reading and English description. Quiz results show a percentage-based percentile grade and are saved in the browser's local storage, with current and previous quiz records displayed after completion.

Kapian displays only in-session progress. It does not record scores or save session history.

## Character data and attribution

The Beginner 300 remain unchanged. Intermediate and Advanced are the next 600 eligible characters, ordered by Jun Da's Modern Chinese Character Frequency List after excluding all Beginner glyphs. Pinyin and frequency ordering use the MIT-licensed [hanziDB.csv](https://github.com/ruddfawcett/hanziDB.csv) dataset; its license is included in [JUNDA-LICENSE.txt](./public/JUNDA-LICENSE.txt). Meanings for the new characters use Unicode Unihan's `kDefinition` property.

Common two-character examples are selected by frequency from SUBTLEX-CH, a subtitle-based Chinese word-frequency dataset by Cai and Brysbaert ([PLOS ONE article and supplementary data](https://doi.org/10.1371/journal.pone.0010729)). Traditional forms for examples are matched using [CC-CEDICT](https://cc-cedict.org/wiki/), licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), with Unicode Unihan variants used when no dictionary entry exists. Example words may contain target characters from other levels; target cards themselves never repeat.

Cantonese readings are Unicode Unihan 18.0.0 `kCantonese` values, expressed in Jyutping. The Unihan database and its data format are documented at <https://www.unicode.org/reports/tr38/>; the source data is <https://www.unicode.org/Public/18.0.0/ucd/Unihan.zip>. The Unicode data is used under Unicode License V3; its copyright and permission notice is included in [UNICODE-LICENSE.txt](./public/UNICODE-LICENSE.txt). Deployed data attributions and licenses are also available from the app's footer.

## GitHub Pages deployment

The client and character deck are bundled as a static site, so GitHub Pages can host the app without an Express API. The deploy workflow runs on pushes and can also be started manually. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. The workflow publishes this site at `/kapian/` (for example, https://midlevels.github.io/kapian/).
