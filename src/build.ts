/**
 * Writes the practice app, published at https://lt-dictionary.github.io/practice/, from the data
 * releases in a folder and the sentence engine of the newest dictionary release.
 *
 * Run with:  npm run releases && npm run build      (WEBSITE_BASE_URL gives the published address)
 * Directly:  node .tmp/build.mjs <output folder> <release folder> <dictionary release folder>
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import browserslist from 'browserslist';
import { buildSync } from 'esbuild';
import { browserslistToTargets, transform } from 'lightningcss';

import { linksOf, readReleases } from './releases';
import { planPractice } from './site';

const PACKAGE_DIR = resolve(import.meta.dirname, '..');

export function buildCss(source: string, packageDir: string): string {
	const targets = browserslistToTargets(browserslist(undefined, { path: packageDir }));
	return transform({ filename: 'site.css', code: readFileSync(source), minify: true, targets }).code.toString();
}

/** The browser script as one ECMAScript 2017 module, with `lt-sentence` taken from the dictionary release. */
export function buildScript(entry: string, dictionaryDir: string): string {
	const result = buildSync({
		entryPoints: [entry],
		bundle: true,
		format: 'esm',
		target: 'es2017',
		minify: true,
		jsx: 'automatic',
		jsxImportSource: 'preact',
		write: false,
		logLevel: 'warning',
		alias: { 'lt-sentence': resolve(dictionaryDir, 'sentence/index.ts') }
	});
	return result.outputFiles[0].text;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const [outArg, releasesArg, dictionaryArg] = process.argv.slice(2);
	if (!outArg || !releasesArg || !dictionaryArg) {
		console.error('Usage: build <output folder> <release folder> <dictionary release folder>');
		process.exit(1);
	}
	const out = resolve(outArg);
	const releases = readReleases(resolve(releasesArg));
	const files = planPractice({
		css: buildCss(join(PACKAGE_DIR, 'styles/site.css'), PACKAGE_DIR),
		script: buildScript(join(PACKAGE_DIR, 'src/app/main.ts'), dictionaryArg),
		deckScript: buildScript(join(PACKAGE_DIR, 'src/decks/main.tsx'), dictionaryArg),
		deckPageScript: buildScript(join(PACKAGE_DIR, 'src/decks/deck-page.tsx'), dictionaryArg),
		releases,
		links: linksOf(releases, resolve(dictionaryArg)),
		baseUrl: process.env.WEBSITE_BASE_URL || undefined
	});
	rmSync(out, { recursive: true, force: true });
	for (const [path, content] of files) {
		mkdirSync(dirname(join(out, path)), { recursive: true });
		writeFileSync(join(out, path), content);
	}
	console.log(`Wrote ${relative(process.cwd(), out)}: ${releases.length} releases, ${files.size} files`);
}
