# practice

Sentence exercises in Lithuanian, published at <https://lt-dictionary.github.io/practice/>, beside the dictionary at <https://lt-dictionary.github.io/zodynas/>.

A reader picks exercise types (fill in the verb, fill in a noun group), verbs and a number of exercises, and gets a session at `practice/#<session id>`, such as `practice/#v1.1.3-7-10.xhul4y`. The id names the data release, the settings and a seed, so the same link gives the same exercises in every browser, also after later releases. Answers are checked without regard to stress marks or letter case, and the words of the right answer link to their dictionary pages. Progress is kept in the browser's local storage under the session id; nothing is sent anywhere.

The exercises need JavaScript. Without it, the page links to the dictionary's sentence builder pages, which list example sentences.

## Releases

`releases.json` lists every data release the app serves, in order: its name, the commit of [lt-dictionary/lt-dictionary](https://github.com/lt-dictionary/lt-dictionary) it comes from, and the git tree ids of that commit's `sentences/` and `sentence/`. The publication appends a release when either tree changes, and never changes or removes one. Each release is published unchanged under `data/<name>/`, so a link keeps the exercises its author saw.

A commit `releases.json` names must stay in the history of `lt-dictionary/lt-dictionary`: if it were removed, the build would fail and name that release, and nothing would be deployed until it is resolved.

The app composes and checks exercises with the sentence engine of the newest release, `sentence/` of the dictionary release, and that engine keeps every older session id giving the same exercises.

## Building

Node.js 24 or later, and git.

```sh
npm ci
git clone https://github.com/lt-dictionary/lt-dictionary data/lt-dictionary
git -C data/lt-dictionary checkout <commit of the newest release>
npm run releases                       # .tmp/releases/<name>/verb/<slug>.json from the history
npm run build                          # dist/
```

Set `WEBSITE_BASE_URL` to the published address to add a canonical link and `sitemap.xml`. `PRACTICE_DICTIONARY` and `PRACTICE_RELEASES` override `data/lt-dictionary` and `.tmp/releases`.

Checks of the built app:

```sh
npm run check:static                   # page weight and script language level
npx playwright install chromium
npm run check:browser                  # sessions, accessibility (axe), layout and loading budgets (Lighthouse)
```

## How this repository is made

The files are published from a private repository by a bot. Changes made here directly are overwritten by the next publication, except `releases.json`, which the publication extends.

## Licence

The code is under the [BSD Zero Clause licence (0BSD)](LICENSE): you may use it for any purpose without keeping a notice or giving credit. The data it serves is under CC0 1.0, as in `lt-dictionary/lt-dictionary`.
