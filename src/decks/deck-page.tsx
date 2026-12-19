/**
 * One deck's page: its cards by word, with the deck id in the address's fragment. A page of its own,
 * so that its word search and phrase editing do not weigh on the deck list's script budget.
 */
import { render } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';

import { DECK_LABELS as L } from '../labels';
import { change, load, message, view } from './page';
import type { Deck } from './store';
import { type Act, DECK_HEADING, DeckCards } from './views/deck-cards';

const DECK_LIST = 'decks.html';

type Shown = { kind: 'none' } | { kind: 'deck'; deck: Deck };

function read(): Shown {
	const state = load();
	if (!state) return { kind: 'none' };
	const id = location.hash.slice(1);
	const deck = state.decks.filter((d) => d.id === id)[0];
	if (!deck) {
		location.replace(DECK_LIST);
		return { kind: 'none' };
	}
	return { kind: 'deck', deck };
}

const heading = document.getElementById(DECK_HEADING) as HTMLElement;

function DeckPage() {
	const [shown, setShown] = useState<Shown>(read);
	const [focusAfter, setFocusAfter] = useState<string | null>(null);

	useEffect(() => {
		const reread = () => setShown(read());
		window.addEventListener('hashchange', reread);
		window.addEventListener('storage', reread);
		return () => {
			window.removeEventListener('hashchange', reread);
			window.removeEventListener('storage', reread);
		};
	}, []);

	useLayoutEffect(() => {
		if (shown.kind !== 'deck') return;
		heading.textContent = shown.deck.name;
		document.title = `${shown.deck.name} – lt-dictionary`;
	}, [shown]);

	useLayoutEffect(() => {
		if (!focusAfter) return;
		const target = document.getElementById(focusAfter);
		if (target) target.focus();
		setFocusAfter(null);
	}, [focusAfter]);

	const act: Act = (edit, focus) => {
		message.textContent = '';
		if (!change(edit)) return setShown({ kind: 'none' });
		setShown(read());
		if (focus) setFocusAfter(focus);
	};

	if (shown.kind === 'none') return null;
	const { deck } = shown;
	return (
		<>
			<h2>{`${L.cardsHeading} (${deck.cards.length})`}</h2>
			{deck.cards.length ? (
				<p class="deck-buttons">
					<a href={`${DECK_LIST}#${deck.id}`} class="button">
						{L.study}
					</a>
				</p>
			) : (
				<p>{L.noCards}</p>
			)}
			<DeckCards deck={deck} act={act} say={(text) => (message.textContent = text)} />
		</>
	);
}

(document.getElementById('no-script') as HTMLElement).hidden = true;
render(<DeckPage />, view);
