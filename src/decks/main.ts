/**
 * The deck list page and its study sessions. The address's fragment names the deck being set up
 * or studied; without one the page lists the decks.
 */
import { check, type Exercise } from 'lt-sentence';

import { today } from '../app/progress';
import { cardCount, confirmDelete, DECK_LABELS as L, willDelete } from '../labels';
import { ankiFile, ankiFileName, saveFile } from './anki';
import { answer, cryptoRandom, finished, type Mode, type Order, rightFirstTime, type Session, sessionStore, startSession } from './session';
import {
	type Card,
	createDeck,
	type Deck,
	deckDroppedByNew,
	type Decks,
	deckStorage,
	defaultDeckName,
	deleteDeck,
	markOf,
	randomId,
	recordResults,
	removeCard,
	renameDeck,
	setCurrent,
	STORAGE_KEY
} from './store';

const decks = deckStorage(() => window.localStorage);
const sessions = sessionStore(() => window.localStorage);

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const message = byId<HTMLParagraphElement>('message');
const view = byId<HTMLElement>('decks');

type Child = Node | string | null | false;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	for (const name of Object.keys(attributes)) node.setAttribute(name, attributes[name]);
	for (const child of children) if (child) node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
	return node;
}

function button(text: string, onClick: () => void, attributes: Record<string, string> = {}): HTMLButtonElement {
	const node = element('button', { type: 'button', ...attributes }, text);
	node.addEventListener('click', onClick);
	return node;
}

const backLink = () => element('p', { class: 'actions' }, element('a', { href: '#' }, L.back));

/** The decks, or null after saying why they cannot be shown. */
function load(): Decks | null {
	const loaded = decks.load();
	if (loaded.kind === 'ok') return loaded.state;
	view.hidden = true;
	message.textContent = loaded.kind === 'unavailable' ? L.unavailable : loaded.kind === 'newer' ? L.newer : L.unreadable;
	return null;
}

function save(state: Decks): boolean {
	if (decks.save(state)) return true;
	message.textContent = L.saveFailed;
	return false;
}

/** Applies a change to the decks as they are stored now, not as this page last drew them: another tab may have added cards. */
function change(edit: (state: Decks) => Decks): Decks | null {
	const state = load();
	if (!state) return null;
	const next = edit(state);
	return save(next) ? next : state;
}

function markNode(card: Card): HTMLElement | null {
	const mark = markOf(card);
	return mark ? element('span', { class: `mark ${mark}` }, L.marks[mark]) : null;
}

const cardText = (card: Card) => [element('span', { lang: 'lt', class: 'base' }, card.baseForm), ` — ${card.label}: `, element('span', { lang: 'lt', class: 'forms' }, card.forms.join(', '))];

// ---- The deck list ----

let editing: { deck: string; kind: 'rename' | 'delete' } | null = null;
let confirmingNew = false;
/** Decks whose card list the learner has opened: a redraw keeps them open. */
const openCards = new Set<string>();

function showList(focus?: string): void {
	const state = load();
	if (!state) return;
	view.hidden = false;
	view.textContent = '';
	const newButton = button(L.newDeck, () => {
		if (deckDroppedByNew(state)) {
			confirmingNew = true;
			return showList('confirm-new');
		}
		addDeck();
	});
	view.appendChild(element('p', { class: 'actions' }, newButton));
	const dropped = confirmingNew ? deckDroppedByNew(state) : undefined;
	if (dropped)
		view.appendChild(
			element(
				'div',
				{ class: 'confirm', role: 'group', 'aria-labelledby': 'confirm-new-text' },
				element('p', { id: 'confirm-new-text' }, willDelete(dropped.name)),
				element('p', { class: 'actions' }, button(L.create, addDeck, { id: 'confirm-new' }), ' ', button(L.cancel, () => ((confirmingNew = false), showList())))
			)
		);
	if (!state.decks.length) view.appendChild(element('p', {}, L.empty));
	const ordered = state.decks.slice().sort((a, b) => (a.updatedAt === b.updatedAt ? 0 : a.updatedAt > b.updatedAt ? -1 : 1));
	for (const deck of ordered) view.appendChild(deckNode(deck, deck.id === state.current));
	const target = focus ? document.getElementById(focus) : null;
	if (target) target.focus();
}

function addDeck(): void {
	confirmingNew = false;
	const id = randomId();
	if (change((state) => createDeck(state, defaultDeckName(today()), today(), id))) showList(`deck-${id}`);
}

function deckNode(deck: Deck, current: boolean): HTMLElement {
	const headingId = `deck-${deck.id}`;
	const heading = element('h2', { id: headingId, tabindex: '-1' }, deck.name, current && ' ', current && element('span', { class: 'current-mark' }, L.current));
	const study = element('a', { href: `#${deck.id}`, class: 'button' }, L.study);
	const buttons = element(
		'p',
		{ class: 'deck-buttons' },
		deck.cards.length ? study : null,
		!current && button(L.makeCurrent, () => change((state) => setCurrent(state, deck.id)) && showList(headingId)),
		button(L.rename, () => ((editing = { deck: deck.id, kind: 'rename' }), showList(`rename-${deck.id}`))),
		deck.cards.length ? button(L.export, () => saveFile(ankiFileName(deck.name), ankiFile(deck.name, deck.cards))) : null,
		button(L.delete, () => ((editing = { deck: deck.id, kind: 'delete' }), showList(`delete-${deck.id}`)))
	);
	const node = element('article', { class: 'deck-item', 'aria-labelledby': headingId }, heading, element('p', { class: 'meta' }, `${cardCount(deck.cards.length)} · ${L.updated} ${deck.updatedAt}`), buttons);
	if (editing && editing.deck === deck.id) node.appendChild(editing.kind === 'rename' ? renameForm(deck) : deleteConfirm(deck));
	if (deck.cards.length) {
		const list = element('ul', { class: 'cards' });
		const removeId = (index: number) => `remove-${deck.id}-${index}`;
		deck.cards.forEach((card, index) => {
			// The focus goes to the card that takes the removed one's place, or to the one before it.
			const focusAfter = index + 1 < deck.cards.length ? removeId(index) : index > 0 ? removeId(index - 1) : headingId;
			list.appendChild(
				element(
					'li',
					{},
					...cardText(card),
					' ',
					markNode(card),
					' ',
					button(L.remove, () => change((state) => removeCard(state, deck.id, card.key, today())) && showList(focusAfter), {
						id: removeId(index),
						class: 'remove',
						'aria-label': `${L.remove}: ${card.forms.join(', ')} (${card.label})`
					})
				)
			);
		});
		const details = element('details', {}, element('summary', {}, `${L.cardsHeading} (${deck.cards.length})`), list);
		details.open = openCards.has(deck.id);
		details.addEventListener('toggle', () => (details.open ? openCards.add(deck.id) : openCards.delete(deck.id)));
		node.appendChild(details);
	}
	return node;
}

function renameForm(deck: Deck): HTMLElement {
	const input = element('input', { id: `rename-${deck.id}`, type: 'text', value: deck.name, autocomplete: 'off' });
	const form = element(
		'form',
		{ class: 'rename' },
		element('label', { for: `rename-${deck.id}` }, L.newName),
		input,
		element('button', { type: 'submit' }, L.save),
		' ',
		button(L.cancel, () => ((editing = null), showList(`deck-${deck.id}`)))
	);
	form.addEventListener('submit', (event) => {
		event.preventDefault();
		editing = null;
		change((state) => renameDeck(state, deck.id, input.value));
		showList(`deck-${deck.id}`);
	});
	return form;
}

function deleteConfirm(deck: Deck): HTMLElement {
	return element(
		'div',
		{ class: 'confirm', role: 'group', 'aria-labelledby': `delete-text-${deck.id}` },
		element('p', { id: `delete-text-${deck.id}` }, confirmDelete(deck.name)),
		element(
			'p',
			{ class: 'actions' },
			button(
				L.delete,
				() => {
					editing = null;
					sessions.clear(deck.id);
					change((state) => deleteDeck(state, deck.id));
					showList();
				},
				{ id: `delete-${deck.id}` }
			),
			' ',
			button(L.cancel, () => ((editing = null), showList(`deck-${deck.id}`)))
		)
	);
}

// ---- Setting up a session ----

function radios(name: string, legend: string, options: Record<string, string>, chosen: string): HTMLElement {
	const fieldset = element('fieldset', {}, element('legend', {}, legend));
	for (const value of Object.keys(options)) {
		const input = element('input', { type: 'radio', name, value });
		input.checked = value === chosen;
		fieldset.appendChild(element('label', {}, input, ' ', options[value]));
	}
	return fieldset;
}

function showSetup(deck: Deck): void {
	view.hidden = false;
	view.textContent = '';
	const keys = deck.cards.map((card) => card.key);
	const unfinished = sessions.load(deck.id, keys);
	const heading = element('h2', { tabindex: '-1' }, deck.name);
	view.appendChild(heading);
	if (unfinished)
		view.appendChild(
			element(
				'div',
				{ class: 'unfinished' },
				element('p', {}, `${L.unfinished} ${L.remaining} ${unfinished.queue.length} ${L.of} ${unfinished.cards.length}.`),
				element('p', { class: 'actions' }, button(L.resume, () => showCard(deck, unfinished)))
			)
		);
	const cardsField = element('fieldset', {}, element('legend', {}, L.cardsHeading));
	for (const card of deck.cards) {
		const input = element('input', { type: 'checkbox', name: 'card', value: card.key });
		input.checked = true;
		cardsField.appendChild(element('label', { class: 'card-choice' }, input, ' ', ...cardText(card), ' ', markNode(card)));
	}
	const error = element('p', { class: 'error', role: 'alert' });
	const form = element(
		'form',
		{ class: 'settings', novalidate: '' },
		cardsField,
		radios('mode', L.mode, L.modes, 'write'),
		radios('order', L.order, L.orders, 'shuffled'),
		error,
		element('button', { type: 'submit' }, unfinished ? L.startAgain : L.start)
	);
	form.addEventListener('submit', (event) => {
		event.preventDefault();
		const chosen = Array.prototype.filter.call(form.querySelectorAll('input[name="card"]'), (box: HTMLInputElement) => box.checked).map((box: HTMLInputElement) => box.value) as string[];
		if (!chosen.length) {
			error.textContent = L.needCard;
			return;
		}
		const value = (name: string) => (form.querySelector(`input[name="${name}"]:checked`) as HTMLInputElement).value;
		showCard(deck, startSession(deck.id, keys, chosen, value('mode') as Mode, value('order') as Order, cryptoRandom));
	});
	view.appendChild(form);
	view.appendChild(backLink());
	heading.focus();
}

// ---- A session ----

const exerciseOf = (card: Card) => ({ answer: [card.forms] }) as unknown as Exercise;

function showCard(deck: Deck, session: Session): void {
	if (finished(session)) return showSummary(deck, session);
	sessions.save(session);
	const card = deck.cards.filter((c) => c.key === session.queue[0])[0];
	if (!card) {
		sessions.clear(deck.id);
		return showList();
	}
	view.textContent = '';
	const heading = element('h2', { tabindex: '-1' }, `${L.remaining} ${session.queue.length} ${L.of} ${session.cards.length}`);
	const prompt = element('p', { class: 'exercise' }, element('span', { lang: 'lt' }, card.baseForm), ` — ${card.label}`);
	const result = element('p', { class: 'result', role: 'status', 'aria-live': 'polite' });
	view.appendChild(heading);
	view.appendChild(prompt);
	const forms = card.forms.join(', ');
	if (session.mode === 'write') {
		const input = element('input', { id: 'answer', type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', lang: 'lt' });
		const submit = element('button', { type: 'submit' }, L.check);
		const form = element('form', { class: 'answer-form' }, element('label', { for: 'answer' }, L.prompt), input, submit);
		let next: Session | null = null;
		const nextButton = button(L.next, () => showCard(deck, next!), { class: 'next', hidden: '' });
		form.addEventListener('submit', (event) => {
			event.preventDefault();
			if (next) return;
			const right = check(exerciseOf(card), input.value);
			next = answer(session, right);
			sessions.save(next);
			input.readOnly = true;
			submit.disabled = true;
			result.className = `result ${right ? 'right' : 'wrong'}`;
			result.textContent = right ? L.right : `${L.wrong} ${L.answer} `;
			if (!right) result.appendChild(element('span', { lang: 'lt', class: 'answer' }, forms));
			nextButton.textContent = finished(next) ? L.finish : L.next;
			nextButton.hidden = false;
			nextButton.focus();
		});
		view.appendChild(form);
		view.appendChild(result);
		view.appendChild(nextButton);
		input.focus();
		return;
	}
	const rate = (right: boolean) => showCard(deck, answer(session, right));
	const again = button(L.again, () => rate(false));
	const good = button(L.good, () => rate(true));
	const rating = element('p', { class: 'actions', hidden: '' }, again, ' ', good);
	const reveal = button(L.reveal, () => {
		reveal.hidden = true;
		result.textContent = '';
		result.appendChild(element('span', { lang: 'lt', class: 'answer' }, forms));
		rating.hidden = false;
		good.focus();
	});
	view.appendChild(reveal);
	view.appendChild(result);
	view.appendChild(rating);
	reveal.focus();
}

function showSummary(deck: Deck, session: Session): void {
	sessions.clear(deck.id);
	const results = rightFirstTime(session);
	change((state) => recordResults(state, deck.id, results, today()));
	const byKey: Record<string, Card> = {};
	for (const card of deck.cards) byKey[card.key] = card;
	const cards = session.cards.map((key) => byKey[key]);
	const errors = cards.filter((card) => !results[card.key]);
	view.textContent = '';
	const heading = element('h2', { tabindex: '-1' }, L.finish);
	const list = element('ul', { class: 'summary' });
	for (const card of cards) list.appendChild(element('li', {}, ...cardText(card), ` — ${L.attempts} ${session.attempts[card.key]}`));
	view.appendChild(heading);
	view.appendChild(element('p', { class: 'score' }, `${L.firstTime} ${cards.length - errors.length} ${L.of} ${cards.length}`));
	view.appendChild(list);
	view.appendChild(
		element(
			'p',
			{ class: 'actions' },
			button(L.startAgain, () => showCard(deck, startSession(deck.id, deck.cards.map((card) => card.key), session.cards, session.mode, session.order, cryptoRandom))),
			errors.length ? ' ' : null,
			errors.length ? button(L.exportErrors, () => saveFile(ankiFileName(deck.name), ankiFile(deck.name, errors))) : null
		)
	);
	view.appendChild(backLink());
	heading.focus();
}

// ---- Routing ----

function route(): void {
	message.textContent = '';
	const id = location.hash.slice(1);
	if (!id) return showList();
	const state = load();
	if (!state) return;
	const deck = state.decks.filter((d) => d.id === id)[0];
	if (!deck || !deck.cards.length) {
		history.replaceState(null, '', location.pathname);
		return showList();
	}
	showSetup(deck);
}

byId('no-script').hidden = true;
window.addEventListener('hashchange', route);
window.addEventListener('storage', (event) => {
	if ((event.key === STORAGE_KEY || event.key === null) && !location.hash.slice(1)) showList();
});
route();

