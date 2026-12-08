/** Every text the practice app shows; Lithuanian only, as the dictionary website's builder page. */
export const LABELS = {
	title: 'Pratybos',
	description: 'Sakinių pratimai su lietuvių kalbos veiksmažodžiais: įrašykite trūkstamą veiksmažodį arba žodžių junginį.',
	intro: 'Sakinių pratimai: įrašykite trūkstamą veiksmažodį arba žodžių junginį. Pratybų nuoroda visada atveria tuos pačius pratimus.',
	noScript: 'Pratyboms reikia JavaScript.',
	builder: 'Sakinių pavyzdžius be JavaScript rasite žodyno sakinių konstruktoriuje.',
	builderLink: 'Sakinių konstruktorius',
	types: 'Pratimų tipai',
	typeNames: { 'fill-verb': 'Įrašyti veiksmažodį', 'fill-group': 'Įrašyti žodžių junginį' },
	verbs: 'Veiksmažodžiai',
	count: 'Pratimų skaičius',
	start: 'Pradėti',
	needType: 'Pasirinkite bent vieną pratimo tipą.',
	needVerb: 'Pasirinkite bent vieną veiksmažodį.',
	cannotOpen: 'Šios pratybų nuorodos atidaryti negalima. Pasirinkite naujas pratybas.',
	unavailable: 'Pratybų duomenų įkelti nepavyko. Bandykite vėliau.',
	loading: 'Įkeliama…',
	of: 'iš',
	prompts: { 'fill-verb': 'Įrašykite veiksmažodį', 'fill-group': 'Įrašykite žodžių junginį' },
	check: 'Tikrinti',
	right: 'Teisingai!',
	wrong: 'Neteisingai.',
	answer: 'Teisingas atsakymas:',
	next: 'Kitas pratimas',
	finish: 'Rezultatas',
	score: 'Rezultatas',
	scoreText: 'Teisingai atsakyta:',
	again: 'Pradėti iš naujo',
	other: 'Kitos pratybos',
	home: 'Pradžia',
	dictionary: 'Žodynas'
};

/** Every text the deck list and its study sessions show. */
export const DECK_LABELS = {
	title: 'Kaladės',
	description: 'Jūsų kortelių kaladės su lietuvių kalbos žodžių formomis: mokykitės jų ir eksportuokite į Anki.',
	intro: 'Kaladės laikomos tik šioje naršyklėje. Formas į kaladę pridėkite žodyno straipsnių puslapiuose.',
	noScript: 'Kaladėms reikia JavaScript.',
	unavailable: 'Šioje naršyklėje kaladžių išsaugoti negalima.',
	newer: 'Kaladės išsaugotos naujesne pratybų versija. Atnaujinkite puslapį.',
	unreadable: 'Kaladžių šioje naršyklėje perskaityti nepavyko.',
	saveFailed: 'Kaladžių išsaugoti nepavyko.',
	empty: 'Kaladžių dar nėra. Formas pridėkite žodyno straipsnių puslapiuose.',
	newDeck: 'Nauja kaladė',
	create: 'Sukurti',
	cancel: 'Atšaukti',
	current: 'Dabartinė',
	makeCurrent: 'Padaryti dabartine',
	study: 'Mokytis',
	rename: 'Pervadinti',
	newName: 'Naujas pavadinimas',
	save: 'Išsaugoti',
	remove: 'Pašalinti',
	delete: 'Ištrinti',
	export: 'Eksportuoti į Anki',
	cardsHeading: 'Kortelės',
	updated: 'atnaujinta',
	marks: { mastered: 'Išmokta', difficult: 'Sunki' },
	back: 'Atgal į kaladžių sąrašą',
	unfinished: 'Turite nebaigtą sesiją.',
	resume: 'Tęsti',
	mode: 'Režimas',
	modes: { write: 'Rašymas', flashcards: 'Kortelės' },
	order: 'Tvarka',
	orders: { shuffled: 'Sumaišyti', deck: 'Kaip kaladėje' },
	start: 'Pradėti',
	startAgain: 'Pradėti iš naujo',
	needCard: 'Pasirinkite bent vieną kortelę.',
	remaining: 'Liko atsakyti:',
	of: 'iš',
	prompt: 'Įrašykite formą',
	check: 'Tikrinti',
	right: 'Teisingai!',
	wrong: 'Neteisingai.',
	answer: 'Teisingas atsakymas:',
	reveal: 'Rodyti atsakymą',
	again: 'Dar kartą',
	good: 'Gerai',
	next: 'Kita kortelė',
	finish: 'Rezultatas',
	firstTime: 'Iš pirmo karto:',
	attempts: 'Bandymų:',
	exportErrors: 'Eksportuoti klaidas į Anki',
	sentences: 'Sakinių pratybos',
	home: 'Pradžia',
	dictionary: 'Žodynas'
};

/** `kortelė`, `kortelės` or `kortelių`, as Lithuanian counts them: 1 kortelė, 2 kortelės, 10 kortelių, 21 kortelė. */
export function cardCount(count: number): string {
	const tens = count % 100;
	const ones = count % 10;
	if (ones === 1 && tens !== 11) return `${count} kortelė`;
	if (ones >= 2 && (tens < 11 || tens > 19)) return `${count} kortelės`;
	return `${count} kortelių`;
}

export const quoted = (name: string) => `„${name}“`;
export const willDelete = (name: string) => `Kaladžių gali būti ne daugiau kaip 10: nauja kaladė ištrins kaladę ${quoted(name)}.`;
export const confirmDelete = (name: string) => `Ištrinti kaladę ${quoted(name)} su visomis kortelėmis?`;
