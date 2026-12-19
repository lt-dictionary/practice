import { absolute, escape, page } from './html';
import { DECK_LABELS, LABELS } from './labels';
import { indexOf, type Release } from './releases';

/** Where the dictionary website and the portal are published, relative to the practice app. */
export const DICTIONARY_PATH = '../zodynas/';
export const PORTAL_PATH = '../';

/** The exercise types the form offers, in the session id's bit order. */
export const FORM_TYPES = ['fill-verb', 'fill-group'] as const;
export const COUNTS = [5, 10, 20];
export const DEFAULT_COUNT = 10;

/** The deck list page and its script; the dictionary website's entry pages link to the page. */
export const DECKS_PAGE = 'decks.html';
export const DECKS_SCRIPT = 'decks.js';
/** One deck's page, with its own script so that its word search stays out of the deck list's budget. */
export const DECK_PAGE = 'deck.html';
export const DECK_SCRIPT = 'deck.js';

export type PracticeOptions = { css: string; script: string; deckScript: string; deckPageScript: string; releases: Release[]; links: Record<string, string>; baseUrl?: string };

const json = (value: unknown) => `${JSON.stringify(value, null, '\t')}\n`;

/**
 * The one page. Without scripts it says that the exercises need JavaScript; the form is hidden until
 * the script shows it, so no control is there that does nothing. Its verbs are the newest release's.
 */
function indexPage(newest: Release, baseUrl?: string): string {
	const types = FORM_TYPES.map((type) => `<label><input type="checkbox" name="tipas" value="${type}" checked> ${escape(LABELS.typeNames[type])}</label>`).join('\n');
	const verbs = newest.verbs.map((verb, position) => `<label><input type="checkbox" name="veiksmazodis" value="${position}" checked> <span lang="lt">${escape(verb.baseForm)}</span></label>`).join('\n');
	const counts = COUNTS.map((count) => `<label><input type="radio" name="kiekis" value="${count}"${count === DEFAULT_COUNT ? ' checked' : ''}> ${count}</label>`).join('\n');
	return page({
		path: 'index.html',
		title: `${LABELS.title} – lt-dictionary`,
		description: LABELS.description,
		baseUrl,
		head: '<script type="module" src="pratybos.js"></script>\n',
		main: `<h1 id="content" tabindex="-1">${LABELS.title}</h1>
<p>${escape(LABELS.intro)}</p>
<div id="be-skripto">
<p>${escape(LABELS.noScript)}</p>
<p>${escape(LABELS.builder)} <a href="${DICTIONARY_PATH}sakiniai/">${escape(LABELS.builderLink)}</a></p>
</div>
<p id="pranesimas" class="message" role="status" aria-live="polite"></p>
<form id="nustatymai" class="settings" data-release="${escape(newest.name)}" hidden novalidate>
<fieldset>
<legend>${escape(LABELS.types)}</legend>
${types}
</fieldset>
<fieldset>
<legend>${escape(LABELS.verbs)}</legend>
${verbs}
</fieldset>
<fieldset>
<legend>${escape(LABELS.count)}</legend>
${counts}
</fieldset>
<p id="nustatymu-klaida" class="error" role="alert"></p>
<button type="submit">${escape(LABELS.start)}</button>
</form>
<section id="pratybos" class="session" hidden></section>
<p class="links"><a href="${DECKS_PAGE}">${escape(DECK_LABELS.title)}</a> · <a href="${PORTAL_PATH}">${escape(LABELS.home)}</a> · <a href="${DICTIONARY_PATH}">${escape(LABELS.dictionary)}</a></p>`
	});
}

/** The decks live in the reader's browser, so the page is built empty: the script fills it, and without scripts it says that decks need them. */
function decksPage(baseUrl?: string): string {
	return page({
		path: DECKS_PAGE,
		title: `${DECK_LABELS.title} – lt-dictionary`,
		description: DECK_LABELS.description,
		baseUrl,
		head: `<script type="module" src="${DECKS_SCRIPT}"></script>\n`,
		main: `<h1 id="content" tabindex="-1">${DECK_LABELS.title}</h1>
<p>${escape(DECK_LABELS.intro)}</p>
<p id="no-script">${escape(DECK_LABELS.noScript)}</p>
<p id="message" class="message" role="status" aria-live="polite"></p>
<section id="decks" class="decks" hidden></section>
<p class="links"><a href="./">${escape(DECK_LABELS.sentences)}</a> · <a href="${PORTAL_PATH}">${escape(DECK_LABELS.home)}</a> · <a href="${DICTIONARY_PATH}">${escape(DECK_LABELS.dictionary)}</a></p>`
	});
}

/** One deck's cards, by the deck id in the address's fragment; built empty like the deck list. */
function deckPage(baseUrl?: string): string {
	return page({
		path: DECK_PAGE,
		title: `${DECK_LABELS.deck} – lt-dictionary`,
		description: DECK_LABELS.description,
		baseUrl,
		head: `<script type="module" src="${DECK_SCRIPT}"></script>\n`,
		main: `<h1 id="content" tabindex="-1">${DECK_LABELS.deck}</h1>
<p id="no-script">${escape(DECK_LABELS.noScript)}</p>
<p id="message" class="message" role="status" aria-live="polite"></p>
<section id="decks" class="decks" hidden></section>
<p class="links"><a href="${DECKS_PAGE}">${escape(DECK_LABELS.allDecks)}</a> · <a href="${PORTAL_PATH}">${escape(DECK_LABELS.home)}</a> · <a href="${DICTIONARY_PATH}">${escape(DECK_LABELS.dictionary)}</a></p>`
	});
}

function sitemap(baseUrl: string): string {
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${escape(absolute(baseUrl, ''))}</loc></url>\n</urlset>\n`;
}

/** Every file of the practice app, path to content. */
export function planPractice({ css, script, deckScript, deckPageScript, releases, links, baseUrl }: PracticeOptions): Map<string, string> {
	const newest = releases[releases.length - 1];
	const files = new Map<string, string>();
	files.set('index.html', indexPage(newest, baseUrl));
	files.set('site.css', css);
	files.set('pratybos.js', script);
	files.set(DECKS_PAGE, decksPage(baseUrl));
	files.set(DECKS_SCRIPT, deckScript);
	files.set(DECK_PAGE, deckPage(baseUrl));
	files.set(DECK_SCRIPT, deckPageScript);
	for (const release of releases) {
		files.set(`data/${release.name}/index.json`, json(indexOf(release)));
		for (const verb of release.verbs) files.set(`data/${release.name}/verb/${verb.slug}.json`, verb.text);
	}
	files.set('data/links.json', json(links));
	if (baseUrl) files.set('sitemap.xml', sitemap(baseUrl));
	return files;
}
