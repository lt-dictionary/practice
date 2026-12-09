/**
 * The deck list page and its study sessions. The address's fragment names the deck being set up
 * or studied; without one the page lists the decks.
 */
import { render } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';

import { today } from '../app/progress';
import { change, load, message, sessions, view } from './page';
import { finished, rightFirstTime, type Session } from './session';
import { type Deck, type Decks, recordResults, STORAGE_KEY } from './store';
import { type Act, DeckList } from './views/deck-list';
import { SessionCard } from './views/session-card';
import { Setup } from './views/setup';
import { Summary } from './views/summary';

type View =
	| { kind: 'none' }
	| { kind: 'list'; state: Decks }
	| { kind: 'setup'; deck: Deck }
	| { kind: 'card'; deck: Deck; session: Session; step: number }
	| { kind: 'summary'; deck: Deck; session: Session; results: Record<string, boolean> };

function listView(): View {
	const state = load();
	return state ? { kind: 'list', state } : { kind: 'none' };
}

function routed(): View {
	message.textContent = '';
	const id = location.hash.slice(1);
	if (!id) return listView();
	const state = load();
	if (!state) return { kind: 'none' };
	const deck = state.decks.filter((d) => d.id === id)[0];
	if (!deck || !deck.cards.length) {
		history.replaceState(null, '', location.pathname);
		return listView();
	}
	return { kind: 'setup', deck };
}

/** Numbers the cards a session shows, so that each one is a new component with a fresh answer field. */
let step = 0;

function DecksPage() {
	const [current, setView] = useState<View>(routed);
	const [focusAfter, setFocusAfter] = useState<string | null>(null);

	useEffect(() => {
		const onHash = () => setView(routed());
		const onStorage = (event: StorageEvent) => {
			if ((event.key === STORAGE_KEY || event.key === null) && !location.hash.slice(1)) setView(listView());
		};
		window.addEventListener('hashchange', onHash);
		window.addEventListener('storage', onStorage);
		return () => {
			window.removeEventListener('hashchange', onHash);
			window.removeEventListener('storage', onStorage);
		};
	}, []);

	useLayoutEffect(() => {
		if (!focusAfter) return;
		const target = document.getElementById(focusAfter);
		if (target) target.focus();
		setFocusAfter(null);
	}, [focusAfter]);

	const act: Act = (edit, focus) => {
		if (!change(edit)) return setView({ kind: 'none' });
		setView(listView());
		if (focus) setFocusAfter(focus);
	};

	const show = (deck: Deck) => (session: Session) => {
		if (finished(session)) {
			sessions.clear(deck.id);
			const results = rightFirstTime(session);
			change((state) => recordResults(state, deck.id, results, today()));
			return setView({ kind: 'summary', deck, session, results });
		}
		sessions.save(session);
		if (!deck.cards.some((card) => card.key === session.queue[0])) {
			sessions.clear(deck.id);
			return setView(listView());
		}
		setView({ kind: 'card', deck, session, step: ++step });
	};

	switch (current.kind) {
		case 'none':
			return null;
		case 'list':
			return <DeckList state={current.state} act={act} focus={setFocusAfter} />;
		case 'setup':
			return <Setup key={current.deck.id} deck={current.deck} onShow={show(current.deck)} />;
		case 'card': {
			const card = current.deck.cards.filter((c) => c.key === current.session.queue[0])[0];
			return <SessionCard key={current.step} card={card} session={current.session} onShow={show(current.deck)} />;
		}
		case 'summary':
			return <Summary deck={current.deck} session={current.session} results={current.results} onShow={show(current.deck)} />;
	}
}

(document.getElementById('no-script') as HTMLElement).hidden = true;
render(<DecksPage />, view);
