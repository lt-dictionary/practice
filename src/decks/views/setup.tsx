import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

import { DECK_LABELS as L } from '../../labels';
import { rangeSelect } from '../../range-select';
import { sessions } from '../page';
import { cryptoRandom, type Mode, type Order, type Session, startSession } from '../session';
import type { Deck } from '../store';
import { BackLink, CardText, Mark } from './card-text';
import { Icon, type IconName } from './icon';

function Radios<T extends string>({ name, legend, options, icons, chosen, onChoose }: { name: string; legend: string; options: Record<T, string>; icons?: Record<T, IconName>; chosen: T; onChoose: (value: T) => void }) {
	return (
		<fieldset>
			<legend>{legend}</legend>
			{(Object.keys(options) as T[]).map((value) => (
				<label key={value}>
					<input type="radio" name={name} value={value} checked={value === chosen} onChange={() => onChoose(value)} /> {icons ? <Icon name={icons[value]} /> : null}
					{options[value]}
				</label>
			))}
		</fieldset>
	);
}

/** The setup of a session over a deck: the cards left in, the mode and the order, or the unfinished session to resume. */
export function Setup({ deck, onShow }: { deck: Deck; onShow: (session: Session) => void }) {
	const keys = deck.cards.map((card) => card.key);
	const [unfinished] = useState(() => sessions.load(deck.id, keys));
	const [leftOut, setLeftOut] = useState<string[]>([]);
	const [mode, setMode] = useState<Mode>('write');
	const [order, setOrder] = useState<Order>('shuffled');
	const [error, setError] = useState('');
	const heading = useRef<HTMLHeadingElement>(null);
	useLayoutEffect(() => heading.current?.focus(), []);
	const cardList = useRef<HTMLFieldSetElement>(null);
	useEffect(() => {
		const list = cardList.current;
		if (list) rangeSelect(list, () => Array.from(list.querySelectorAll<HTMLInputElement>('input[name="card"]')));
	}, []);
	const toggle = (key: string, checked: boolean) => setLeftOut((left) => (checked ? left.filter((k) => k !== key) : left.concat(key)));
	return (
		<>
			<h2 tabIndex={-1} ref={heading}>
				{deck.name}
			</h2>
			{unfinished ? (
				<div class="unfinished">
					<p>{`${L.unfinished} ${L.remaining} ${unfinished.queue.length} ${L.of} ${unfinished.cards.length}.`}</p>
					<p class="actions">
						<button type="button" onClick={() => onShow(unfinished)}>
							{L.resume}
						</button>
					</p>
				</div>
			) : null}
			<form
				class="settings"
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					const chosen = keys.filter((key) => !leftOut.includes(key));
					if (!chosen.length) return setError(L.needCard);
					onShow(startSession(deck.id, keys, chosen, mode, order, cryptoRandom));
				}}
			>
				<fieldset ref={cardList}>
					<legend>{L.cardsHeading}</legend>
					{deck.cards.map((card) => (
						<label key={card.key} class="card-choice">
							<input type="checkbox" name="card" value={card.key} checked={!leftOut.includes(card.key)} onChange={(event) => toggle(card.key, event.currentTarget.checked)} /> <CardText card={card} />{' '}
							<Mark card={card} />
						</label>
					))}
				</fieldset>
				<Radios name="mode" legend={L.mode} options={L.modes} icons={{ write: 'write', flashcards: 'flashcards' }} chosen={mode} onChoose={setMode} />
				<Radios name="order" legend={L.order} options={L.orders} icons={{ shuffled: 'shuffled', deck: 'deck' }} chosen={order} onChoose={setOrder} />
				<p class="error" role="alert">
					{error}
				</p>
				<button type="submit">{unfinished ? L.startAgain : L.start}</button>
			</form>
			<BackLink />
		</>
	);
}
