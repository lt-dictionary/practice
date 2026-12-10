/**
 * The hint a study card shows in place of its grammatical label: words that call for the form
 * (`aš vakar ___`, `be ___ [2-9]`) rather than the names of its case, number, tense or person.
 * Computed from the card's entry and cell when the card is shown, so cards kept before hints get
 * them too.
 */
import { HINT_WORDS as W } from '../labels';
import type { Card, Gender } from './store';

/** `text` holds the blank `___`; `mark` and `numeral` belong to forms that have a number. */
export type Hint = { text: string; mark?: string; numeral?: string } | { label: string };

const BLANK = '___';
const AGREEING = new Set(['adjective', 'participle', 'pronoun']);

const partOfSpeech = (card: Card) => card.entry.slice(0, card.entry.indexOf('/'));

function verbHint(cell: string[]): Hint | null {
	const [table, tense, person] = cell;
	const pronoun = W.pronouns[person];
	if (cell.length !== 3 || !pronoun) return null;
	if (table === 'imperative' && tense === 'imperative') return { text: `${pronoun}, ${W.please}, ${BLANK}!` };
	const time = W.tenses[tense];
	return table === 'conjugation' && time ? { text: `${pronoun} ${time} ${BLANK}` } : null;
}

/** The numeral of a number mark; both genders, the same form once, when the gender is not known. */
function numeralOf(gender: Gender | undefined, number: string, grammaticalCase: string): string {
	const of = (g: Gender) => W.numerals[g][number][grammaticalCase];
	if (gender) return of(gender);
	const masculine = of('masculine');
	const feminine = of('feminine');
	return masculine === feminine ? masculine : `${masculine} / ${feminine}`;
}

/** `<case word> <before>___<after>`, or the vocative's `labas, ___!`, followed by the number mark. */
function caseHint(number: string, grammaticalCase: string, gender: Gender | undefined, before = '', noun = ''): Hint | null {
	const mark = W.marks[number];
	if (!mark || !W.numerals.masculine[number]?.[grammaticalCase]) return null;
	const blank = `${before}${BLANK}${noun ? ` ${noun}` : ''}`;
	const text = grammaticalCase === 'vocative' ? `${W.vocative} ${blank}!` : W.cases[grammaticalCase] ? `${W.cases[grammaticalCase]} ${blank}` : null;
	return text ? { text, mark, numeral: numeralOf(gender, number, grammaticalCase) } : null;
}

function agreeingHint(pos: string, cell: string[]): Hint | null {
	const [table, gender, number, grammaticalCase] = cell;
	if (cell.length !== 4 || (gender !== 'masculine' && gender !== 'feminine')) return null;
	const noun = W.nouns[gender][number]?.[grammaticalCase];
	if (!noun) return null;
	if (table === 'declension') return caseHint(number, grammaticalCase, gender, '', noun);
	if (table === 'comparative' && pos === 'adjective') return caseHint(number, grammaticalCase, gender, `${W.comparative} `, noun);
	return null;
}

export function hintOf(card: Card): Hint {
	const pos = partOfSpeech(card);
	const cell = card.cell.split('.');
	let hint: Hint | null = null;
	if (pos === 'verb') hint = verbHint(cell);
	else if (pos === 'noun' && cell.length === 3 && cell[0] === 'declension') hint = caseHint(cell[1], cell[2], card.gender);
	else if (AGREEING.has(pos)) hint = agreeingHint(pos, cell);
	return hint ?? { label: card.label };
}

/** The hint as one line, as the Anki export writes it: the label for a cell without a hint. */
export function hintText(card: Card): string {
	const hint = hintOf(card);
	if ('label' in hint) return hint.label;
	return hint.mark ? `${hint.text} ${hint.mark}` : hint.text;
}
