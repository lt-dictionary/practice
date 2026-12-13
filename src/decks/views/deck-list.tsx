import { useState } from 'preact/hooks';

import { today } from '../../app/progress';
import { cardCount, confirmDelete, DECK_LABELS as L, willDelete } from '../../labels';
import { ankiFile, ankiFileName, saveFile } from '../anki';
import { sessions } from '../page';
import { createDeck, type Deck, deckDroppedByNew, type Decks, defaultDeckName, deleteDeck, randomId, removeCard, renameDeck, setCurrent } from '../store';
import { Mark } from './card-text';
import { Icon } from './icon';

/** Applies a change to the stored decks, redraws the list and, when given, focuses the element with that id. */
export type Act = (edit: (state: Decks) => Decks, focus?: string) => void;

type Editing = { deck: string; kind: 'rename' | 'delete' };

type ListProps = { state: Decks; act: Act; focus: (id: string) => void };

export function DeckList({ state, act, focus }: ListProps) {
	const [editing, setEditing] = useState<Editing | null>(null);
	const [confirmingNew, setConfirmingNew] = useState(false);
	const addDeck = () => {
		setConfirmingNew(false);
		const id = randomId();
		act((s) => createDeck(s, defaultDeckName(today()), today(), id), `deck-${id}`);
	};
	const dropped = confirmingNew ? deckDroppedByNew(state) : undefined;
	const ordered = state.decks.slice().sort((a, b) => (a.updatedAt === b.updatedAt ? 0 : a.updatedAt > b.updatedAt ? -1 : 1));
	return (
		<>
			<p class="actions">
				<button
					type="button"
					onClick={() => {
						if (!deckDroppedByNew(state)) return addDeck();
						setConfirmingNew(true);
						focus('confirm-new');
					}}
				>
					{L.newDeck}
				</button>
			</p>
			{dropped ? (
				<div class="confirm" role="group" aria-labelledby="confirm-new-text">
					<p id="confirm-new-text">{willDelete(dropped.name)}</p>
					<p class="actions">
						<button type="button" id="confirm-new" onClick={addDeck}>
							{L.create}
						</button>{' '}
						<button type="button" onClick={() => setConfirmingNew(false)}>
							{L.cancel}
						</button>
					</p>
				</div>
			) : null}
			{state.decks.length ? null : <p>{L.empty}</p>}
			{ordered.map((deck) => (
				<DeckItem key={deck.id} deck={deck} current={deck.id === state.current} editing={editing && editing.deck === deck.id ? editing.kind : null} setEditing={setEditing} act={act} focus={focus} />
			))}
		</>
	);
}

type ItemProps = {
	deck: Deck;
	current: boolean;
	editing: Editing['kind'] | null;
	setEditing: (editing: Editing | null) => void;
	act: Act;
	focus: (id: string) => void;
};

function DeckItem({ deck, current, editing, setEditing, act, focus }: ItemProps) {
	const headingId = `deck-${deck.id}`;
	const edit = (kind: Editing['kind'], target: string) => {
		setEditing({ deck: deck.id, kind });
		focus(target);
	};
	const stopEditing = () => {
		setEditing(null);
		focus(headingId);
	};
	return (
		<article class="deck-item" aria-labelledby={headingId}>
			<h2 id={headingId} tabIndex={-1}>
				{deck.name}
				{current ? ' ' : null}
				{current ? <span class="current-mark">{L.current}</span> : null}
			</h2>
			<p class="meta">{`${cardCount(deck.cards.length)} · ${L.updated} ${deck.updatedAt}`}</p>
			<p class="deck-buttons">
				{deck.cards.length ? (
					<a href={`#${deck.id}`} class="button">
						{L.study}
					</a>
				) : null}
				{current ? null : (
					<button type="button" onClick={() => act((s) => setCurrent(s, deck.id), headingId)}>
						{L.makeCurrent}
					</button>
				)}
				<button type="button" onClick={() => edit('rename', `rename-${deck.id}`)}>
					{L.rename}
				</button>
				{deck.cards.length ? (
					<button type="button" onClick={() => saveFile(ankiFileName(deck.name), ankiFile(deck.name, deck.cards))}>
						{L.export}
					</button>
				) : null}
				<button type="button" onClick={() => edit('delete', `delete-${deck.id}`)}>
					<Icon name="remove" />
					{L.delete}
				</button>
			</p>
			{editing === 'rename' ? (
				<RenameForm
					deck={deck}
					onSave={(name) => {
						setEditing(null);
						act((s) => renameDeck(s, deck.id, name), headingId);
					}}
					onCancel={stopEditing}
				/>
			) : editing === 'delete' ? (
				<div class="confirm" role="group" aria-labelledby={`delete-text-${deck.id}`}>
					<p id={`delete-text-${deck.id}`}>{confirmDelete(deck.name)}</p>
					<p class="actions">
						<button
							type="button"
							id={`delete-${deck.id}`}
							onClick={() => {
								setEditing(null);
								sessions.clear(deck.id);
								act((s) => deleteDeck(s, deck.id));
							}}
						>
							<Icon name="remove" />
							{L.delete}
						</button>{' '}
						<button type="button" onClick={stopEditing}>
							{L.cancel}
						</button>
					</p>
				</div>
			) : null}
			{deck.cards.length ? <CardList deck={deck} act={act} /> : null}
		</article>
	);
}

function RenameForm({ deck, onSave, onCancel }: { deck: Deck; onSave: (name: string) => void; onCancel: () => void }) {
	const [name, setName] = useState(deck.name);
	const id = `rename-${deck.id}`;
	return (
		<form
			class="rename"
			onSubmit={(event) => {
				event.preventDefault();
				onSave(name);
			}}
		>
			<label for={id}>{L.newName}</label>
			<input id={id} type="text" value={name} autocomplete="off" onInput={(event) => setName(event.currentTarget.value)} />
			<button type="submit">{L.save}</button>{' '}
			<button type="button" onClick={onCancel}>
				{L.cancel}
			</button>
		</form>
	);
}

/**
 * The deck's cards under a `<details>` rendered without an `open` prop: Preact then leaves the
 * element's open state to the browser, so a list the learner opened stays open across changes.
 * The table scrolls inside its own box, which can take focus so that a keyboard can scroll it.
 */
function CardList({ deck, act }: { deck: Deck; act: Act }) {
	const removeId = (index: number) => `remove-${deck.id}-${index}`;
	const C = L.columns;
	return (
		<details>
			<summary>{`${L.cardsHeading} (${deck.cards.length})`}</summary>
			<div class="table-scroll" role="region" tabindex={0} aria-label={`${L.cardsHeading}: ${deck.name}`}>
				<table class="cards">
					<thead>
						<tr>
							<th scope="col">{C.base}</th>
							<th scope="col">{C.label}</th>
							<th scope="col">{C.forms}</th>
							<th scope="col">{C.mark}</th>
							<th scope="col">
								<span class="visually-hidden">{C.actions}</span>
							</th>
						</tr>
					</thead>
					<tbody>
						{deck.cards.map((card, index) => {
							// The focus goes to the card that takes the removed one's place, or to the one before it.
							const focusAfter = index + 1 < deck.cards.length ? removeId(index) : index > 0 ? removeId(index - 1) : `deck-${deck.id}`;
							return (
								<tr key={card.key}>
									<td lang="lt" class="base">
										{card.baseForm}
									</td>
									<td>{card.label}</td>
									<td lang="lt" class="forms">
										{card.forms.map((form, i) => (
											<span key={i}>
												{i ? ', ' : ''}
												<span class="form">{form}</span>
											</span>
										))}
									</td>
									<td>
										<Mark card={card} />
									</td>
									<td>
										<button
											type="button"
											id={removeId(index)}
											class="remove"
											aria-label={`${L.remove}: ${card.forms.join(', ')} (${card.label})`}
											onClick={() => act((s) => removeCard(s, deck.id, card.key, today()), focusAfter)}
										>
											<Icon name="remove" />
											{L.remove}
										</button>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</details>
	);
}
