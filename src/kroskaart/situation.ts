// What stands around a hand before somebody chooses a card: who plays for what, where trump comes from, what everybody knows,
// and for a friend who does not know the game a few words about it.
import { ACE, SEATS, stillWith, suitOf, tricksBefore, type Card, type Contract, type Hand, type Seat } from "./hand.ts";
import { fill, type Names } from "./names.ts";
import { capital } from "./texts.ts";

const MARIA = 2;

/** In these contracts the last card that was dealt makes trump. In the others the player chooses it. */
const IS_TURNED: readonly Contract["type"][] = ["together", "alone", "solo_slim"];
const isTrumpTurned = ({ type }: Contract, turned: Card, trump: number | null) => IS_TURNED.includes(type) && suitOf(turned) === trump;

export function situationIn({ words, texts, nameOf, joined, suitName, cardName, bareName, rankName }: Names) {
  /** Who plays for what, and how far they are. */
  function whoPlays({ contract, cards }: Hand): string {
    if (!contract) return words.picture_teams;
    const me = contract.declarers.includes(0);
    const others = contract.declarers.filter((seat) => seat !== 0).map(nameOf);
    const named = `${fill(contractWords(contract, me), ...(others.length ? [joined(others)] : []), contract.target)}.`;
    // The app writes "Jij en Jef en Lowie", because it expects one other.
    const play = me && others.length > 1 ? named.replace(fill(words.and, words.you, joined(others)), joined([words.you, ...others])) : named;
    const taken = contract.declarers.reduce<number>((sum, seat) => sum + contract.tricks[seat], 0);
    return contract.target === 0 || cards.length === 13 ? play : `${play} ${texts.taken(taken)}`;
  }

  function contractWords({ type, declarers }: Contract, me: boolean): string {
    if (type === "alone" && declarers[0] === MARIA) return words.contract_alone_she;
    if (type !== "miserie" && type !== "open_miserie") return words[me ? `contract_${type}_you` as const : `contract_${type}` as const];
    const many = declarers.length > 1;
    return words[`contract_${type}_${me ? (many ? "many_you" : "you") : many ? "many" : "one"}`];
  }

  /** What else somebody has to know before they can choose a card, sentence by sentence. */
  function situation(hand: Hand): string[] {
    const { points, contract, table } = hand;
    const parts: string[] = [];
    if (contract && !contract.declarers.includes(0)) {
      const defenders = SEATS.filter((seat) => !contract.declarers.includes(seat)).map(nameOf);
      parts.push(texts.against(joined(defenders), defenders.length === 1));
    }
    if (points && points[0] + points[1] > 0) parts.push(texts.score(...points));
    const trick = tricksBefore(hand) + 1;
    parts.push(table.length ? texts.led(trick, nameOf(table[0].seat)) : texts.lead(trick));
    return parts;
  }

  /** "Klaveren troef", or that there is none. In a miserie that goes without saying. */
  const trumpIs = ({ trump, contract }: Hand) => (trump !== null ? capital(fill(words.trump_is, suitName(trump))) : contract ? "" : words.no_trump);

  /** Where trump comes from, as everybody at the table saw. */
  function trumpFrom({ trump, contract, dealer, turned }: Hand): string {
    const chosenBy = (seat: Seat) => texts.chosenBy(nameOf(seat), seat === 0);
    if (!contract) return chosenBy(dealer);
    const { type, declarers, target, caller } = contract;
    if (target === 0) return "";
    // The fourth ace makes trump. Whoever has all four plays with the highest heart, for one trick more.
    if (type === "troel" && target > 8) return texts.fourAces(nameOf(caller!), caller === 0);
    if (type === "troel") {
      const partner = declarers.find((seat) => seat !== caller)!;
      return texts.fourthAce(nameOf(partner), cardName(trump! * 13 + ACE), partner === 0);
    }
    return isTrumpTurned(contract, turned!, trump) ? texts.turnedBy(nameOf(dealer), rankName(turned!), dealer === 0) : chosenBy(declarers[0]);
  }

  /** What everybody knows about the cards of the others: who can no longer follow, and who still has a card that they showed. */
  function othersHave(hand: Hand): string[] {
    const missing = hand.missing.map(({ seat, suits }) => texts.missing(nameOf(seat), suits.map(suitName)));
    // In the first trick the sign of trump already tells who turned it.
    const isTold = (card: Card) => !hand.fallen.length && card === hand.turned && isTrumpTurned(hand.contract!, card, hand.trump);
    const still = SEATS.slice(1).flatMap((seat) => {
      const cards = stillWith(seat, hand).filter((card) => !isTold(card));
      const others = cards.filter((card) => card !== hand.turned).map(cardName);
      return [
        ...(cards.includes(hand.turned!) ? [texts.stillTurned(nameOf(seat), cardName(hand.turned!))] : []),
        ...(others.length ? [texts.still(nameOf(seat), joined(others))] : []),
      ];
    });
    return [...missing, ...still];
  }

  /** Why some cards are not allowed, in the words that the app has above the hand. Nothing when all of them are. */
  function demand({ cards, allowed, table, trump }: Hand): string {
    if (allowed.length === cards.length) return "";
    if (!table.length) return `${fill(words.ask_lead_with, bareName(allowed[0]))}.`;
    const led = suitOf(table[0].card);
    const held = (which: number | null) => cards.filter((card) => suitOf(card) === which).length;
    if (held(led)) return `${fill(allowed.length < held(led) ? words.ask_higher : words.ask_follow, suitName(led))}.`;
    if (!allowed.some((card) => suitOf(card) === trump)) return `${words.ask_discard}.`;
    return `${allowed.length < held(trump) ? words.ask_trump_higher : words.ask_trump}.`;
  }

  function goalOf({ target, declarers }: Contract): string {
    const isYou = declarers.includes(0);
    const names = [...(isYou ? [words.you] : []), ...declarers.filter((seat) => seat !== 0).map(nameOf)];
    return target ? texts.goalIs(joined(names), target, isYou, names.length > 1) : texts.goalOfMiserie;
  }

  /** What a friend has to know who was never taught this game: each word with its meaning. */
  function rulesOf({ contract, trump }: Hand): [string, string][] {
    const { rules, trickIs, trumpIs: ruleOfTrump, orderIs, pointsAre, troelIs } = texts;
    const isTroel = contract?.type === "troel";
    return [
      [rules.trick, trickIs],
      ...(trump === null ? [] : [[rules.trump, ruleOfTrump(suitName(trump))] as [string, string]]),
      [rules.order, orderIs[contract ? "wiezen" : "manillen"]],
      ...(isTroel ? [[rules.troel, troelIs[contract.target > 8 ? "fourAces" : "threeAces"]] as [string, string]] : []),
      contract ? [rules.goal, goalOf(contract)] : [rules.points, pointsAre],
    ];
  }

  return { whoPlays, situation, trumpIs, trumpFrom, othersHave, demand, rulesOf, openHand: (seat: Seat) => fill(words.open_hand, nameOf(seat)) };
}
