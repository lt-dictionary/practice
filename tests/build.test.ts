import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

import { linksOf, readReleases } from '../src/releases';
import { planPractice } from '../src/site';
import { realDictionary, tempDir } from './helpers';

/** Release 1 as the real dictionary release has it; release 2 with the infinitive of važiuoti changed. */
function releaseFolder(withSecond: boolean): string {
	const dir = tempDir();
	cpSync(join(realDictionary(), 'sentences/verb'), join(dir, '1/verb'), { recursive: true });
	if (withSecond) {
		cpSync(join(dir, '1/verb'), join(dir, '2/verb'), { recursive: true });
		const path = join(dir, '2/verb/vaziuoti.json');
		writeFileSync(path, readFileSync(path, 'utf8').replace(/"važiúoti"/g, '"važiuõti"'));
	}
	return dir;
}

const plan = (releasesDir: string, baseUrl?: string) => {
	const releases = readReleases(releasesDir);
	return planPractice({ css: 'body{}', script: 'export{}', deckScript: 'export{}', deckPageScript: 'export{deck}', releases, links: linksOf(releases, realDictionary()), baseUrl });
};

describe('every listed release is published unchanged', () => {
	test('a second release adds data/2/ and leaves data/1/ as it was', () => {
		const one = plan(releaseFolder(false));
		const two = plan(releaseFolder(true));
		const dataOf = (files: Map<string, string>, release: string) => [...files].filter(([path]) => path.startsWith(`data/${release}/`));
		expect(dataOf(two, '1')).toEqual(dataOf(one, '1'));
		expect(dataOf(two, '2').map(([path]) => path)).toEqual(['data/2/index.json', 'data/2/verb/eiti.json', 'data/2/verb/pereiti.json', 'data/2/verb/vaziuoti.json']);
		expect(two.get('data/2/verb/vaziuoti.json')).toContain('važiuõti');
	});

	test('the index lists the verbs by slug with their stressed infinitives', () => {
		expect(JSON.parse(plan(releaseFolder(false)).get('data/1/index.json')!)).toEqual({
			release: '1',
			verbs: [
				{ slug: 'eiti', baseForm: 'eĩti' },
				{ slug: 'pereiti', baseForm: 'pereĩti' },
				{ slug: 'vaziuoti', baseForm: 'važiúoti' }
			]
		});
	});

	test('sentence files are published byte for byte', () => {
		const dir = releaseFolder(false);
		expect(plan(dir).get('data/1/verb/eiti.json')).toBe(readFileSync(join(dir, '1/verb/eiti.json'), 'utf8'));
	});

	test('a release folder without a sentence file fails with its name', () => {
		const dir = releaseFolder(false);
		mkdirSync(join(dir, '2/verb'), { recursive: true });
		expect(() => readReleases(dir)).toThrow('Release 2 holds no sentence file');
	});
});

describe('the page', () => {
	const html = plan(releaseFolder(true)).get('index.html')!;

	test('without scripts it says that the exercises need JavaScript and links to the builder pages', () => {
		expect(html).toContain('Pratyboms reikia JavaScript.');
		expect(html).toContain('<a href="../zodynas/sakiniai/">Sakinių konstruktorius</a>');
		expect(html).toMatch(/<form id="nustatymai"[^>]* hidden/);
	});

	test('the form names the newest release and lists its verbs, all checked, with 10 exercises chosen', () => {
		expect(html).toContain('data-release="2"');
		expect(html).toContain('value="2" checked> <span lang="lt">važiuõti</span>');
		expect(html).toContain('<input type="radio" name="kiekis" value="10" checked>');
		expect(html).not.toMatch(/value="(5|20)" checked/);
	});

	test('it loads its script as a module and declares Lithuanian', () => {
		expect(html).toContain('<script type="module" src="pratybos.js"></script>');
		expect(html).toContain('<html lang="lt">');
	});
});

describe('links and sitemap', () => {
	test('the links file maps the lemmas of the releases to entry keys of the newest dictionary release', () => {
		const links = JSON.parse(plan(releaseFolder(false)).get('data/links.json')!) as Record<string, string>;
		expect(Object.values(links)).toEqual(expect.arrayContaining(['noun/miskas', 'verb/vaziuoti', 'noun/gatve']));
		// Time words have no entry in the release, so they get no link.
		expect(Object.values(links).some((key) => key.startsWith('adverb/'))).toBe(false);
	});

	test('the sitemap lists the page and no session address', () => {
		const files = plan(releaseFolder(false), 'https://lt-dictionary.github.io/practice/');
		expect(files.get('sitemap.xml')).toContain('<loc>https://lt-dictionary.github.io/practice/</loc>');
		expect(files.get('sitemap.xml')).not.toContain('#');
		expect(plan(releaseFolder(false)).has('sitemap.xml')).toBe(false);
	});
});

describe('the deck list page', () => {
	const files = plan(releaseFolder(false), 'https://lt-dictionary.github.io/practice/');
	const html = files.get('decks.html')!;

	test('is built with its own script, and without scripts says that decks need JavaScript', () => {
		expect(html).toContain('<script type="module" src="decks.js"></script>');
		expect(files.get('decks.js')).toBe('export{}');
		expect(html).toContain('<p id="no-script">Kaladėms reikia JavaScript.</p>');
		expect(html).toMatch(/<section id="decks" class="decks" hidden>/);
		expect(html).toContain('<html lang="lt">');
	});

	test('is not listed in the sitemap', () => {
		expect(files.get('sitemap.xml')).not.toContain('decks.html');
	});

	test('the form page links to it', () => {
		expect(files.get('index.html')).toContain('<a href="decks.html">Kaladės</a>');
	});
});

describe('the deck page', () => {
	const files = plan(releaseFolder(false), 'https://lt-dictionary.github.io/practice/');
	const html = files.get('deck.html')!;

	test('is built with its own script, and without scripts says that decks need JavaScript', () => {
		expect(html).toContain('<script type="module" src="deck.js"></script>');
		expect(files.get('deck.js')).toBe('export{deck}');
		expect(html).toContain('<p id="no-script">Kaladėms reikia JavaScript.</p>');
		expect(html).toContain('<p id="message" class="message" role="status" aria-live="polite"></p>');
		expect(html).toContain('<a href="decks.html">Visos kaladės</a>');
	});

	test('is not listed in the sitemap', () => {
		expect(files.get('sitemap.xml')).not.toContain('deck.html');
	});
});
