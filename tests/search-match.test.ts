import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

import { acceptAdjective, readIndex, suggest } from '../src/search/match';

/** The search index records the deck page's checks serve, copied from the website's index. */
const INDEX = readIndex(JSON.parse(readFileSync(resolve(__dirname, '../checks/zodynas/paieska.json'), 'utf8')));
const found = (query: string, held: string[] = []) => suggest(INDEX, query, acceptAdjective(held)).map((record) => record.f);

describe('the word search of the deck page', () => {
	test('the field finds naũjas by na, and no noun such as nãmas nor pronoun such as šìs', () => {
		expect(found('na')).toEqual(['naũjas']);
		expect(found('sis')).toEqual([]);
	});

	test('the adjective field offers participles too', () => {
		expect(found('ai')).toEqual(['áiškintas']);
	});

	test('a word the card holds is left out', () => {
		expect(found('b')).toEqual(['báltas', 'brangùs']);
		expect(found('b', ['adjective/baltas'])).toEqual(['brangùs']);
	});
});
