import { check, type Exercise } from 'lt-sentence';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';

import { DECK_LABELS as L } from '../../labels';
import { hintOf } from '../hints';
import { sessions } from '../page';
import { answer, finished, type Session } from '../session';
import type { Card } from '../store';

/** A phrase card's answer has one slot per word, so that each word may be any of its forms. */
const exerciseOf = (card: Card) => ({ answer: card.parts ? card.parts.map((part) => part.forms) : [card.forms] }) as unknown as Exercise;

type Props = { card: Card; session: Session; onShow: (session: Session) => void };

/** The card first in a session's queue. The page renders a new one, under a new key, for every card shown. */
export function SessionCard({ card, session, onShow }: Props) {
	return (
		<>
			<h2 tabIndex={-1}>{`${L.remaining} ${session.queue.length} ${L.of} ${session.cards.length}`}</h2>
			<CardHint card={card} />
			{session.mode === 'write' ? <WriteCard card={card} session={session} onShow={onShow} /> : <Flashcard card={card} session={session} onShow={onShow} />}
		</>
	);
}

/** The base form and the hint; the number mark shows its numeral, and the label opens on demand. */
function CardHint({ card }: { card: Card }) {
	const [numeral, setNumeral] = useState(false);
	const hint = hintOf(card);
	if ('label' in hint)
		return (
			<p class="exercise">
				<span lang="lt">{card.baseForm}</span>
				{` — ${hint.label}`}
			</p>
		);
	return (
		<>
			<p class="exercise">
				<span lang="lt">{card.baseForm}</span>
				{' — '}
				<span lang="lt" class="hint">
					{hint.text}
				</span>
				{hint.mark ? (
					<>
						{' '}
						<button type="button" class="number-mark" aria-expanded={numeral} aria-controls="numeral" onClick={() => setNumeral(!numeral)}>
							{hint.mark}
						</button>
					</>
				) : null}
			</p>
			{hint.mark ? (
				<p id="numeral" class="numeral" role="status" aria-live="polite">
					{numeral ? <span lang="lt">{hint.numeral}</span> : null}
				</p>
			) : null}
			<details class="form-name">
				<summary>{L.formName}</summary>
				<p>{card.label}</p>
			</details>
		</>
	);
}

function WriteCard({ card, session, onShow }: Props) {
	const [next, setNext] = useState<Session | null>(null);
	const [right, setRight] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	const nextButton = useRef<HTMLButtonElement>(null);
	useLayoutEffect(() => input.current?.focus(), []);
	useLayoutEffect(() => {
		if (next) nextButton.current?.focus();
	}, [next]);
	return (
		<>
			<form
				class="answer-form"
				onSubmit={(event) => {
					event.preventDefault();
					if (next) return;
					const isRight = check(exerciseOf(card), input.current!.value);
					const after = answer(session, isRight);
					sessions.save(after);
					setRight(isRight);
					setNext(after);
				}}
			>
				<label for="answer">{L.prompt}</label>
				<input id="answer" type="text" autocomplete="off" autocapitalize="none" spellcheck={false} lang="lt" readOnly={next !== null} ref={input} />
				<button type="submit" disabled={next !== null}>
					{L.check}
				</button>
			</form>
			<p class={next ? `result ${right ? 'right' : 'wrong'}` : 'result'} role="status" aria-live="polite">
				{next ? right ? L.right : <WrongAnswer card={card} /> : null}
			</p>
			<button type="button" class="next" hidden={next === null} ref={nextButton} onClick={() => onShow(next!)}>
				{next && finished(next) ? L.finish : L.next}
			</button>
		</>
	);
}

function WrongAnswer({ card }: { card: Card }) {
	return (
		<>
			{`${L.wrong} ${L.answer} `}
			<span lang="lt" class="answer">
				{card.forms.join(', ')}
			</span>
		</>
	);
}

function Flashcard({ card, session, onShow }: Props) {
	const [revealed, setRevealed] = useState(false);
	const reveal = useRef<HTMLButtonElement>(null);
	const good = useRef<HTMLButtonElement>(null);
	useLayoutEffect(() => (revealed ? good : reveal).current?.focus(), [revealed]);
	return (
		<>
			<button type="button" hidden={revealed} ref={reveal} onClick={() => setRevealed(true)}>
				{L.reveal}
			</button>
			<p class="result" role="status" aria-live="polite">
				{revealed ? (
					<span lang="lt" class="answer">
						{card.forms.join(', ')}
					</span>
				) : null}
			</p>
			<p class="actions" hidden={!revealed}>
				<button type="button" onClick={() => onShow(answer(session, false))}>
					{L.again}
				</button>{' '}
				<button type="button" ref={good} onClick={() => onShow(answer(session, true))}>
					{L.good}
				</button>
			</p>
		</>
	);
}
