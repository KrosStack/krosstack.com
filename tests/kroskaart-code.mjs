// Writes the code of a hand as KrosKaart does, so that the tests can read it back. The website itself only reads codes.
import { CONTRACTS, REASONS, RESULTS, checkOf } from "../src/kroskaart/hand.ts";

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** "Ts" is the ten of spades: the rank as 2 to 9, T, J, Q, K or A, and the first letter of the suit. */
export const card = (name) => "shcd".indexOf(name[1]) * 13 + "23456789TJQKA".indexOf(name[0]);
export const cards = (names) => names.split(" ").filter(Boolean).map(card).sort((a, b) => a - b);

/** The code of a hand that is given with the names of its cards. `plays` has the allowed ones: { Qh: "risk_points close" },
 *  and `missing` the suits that Jef, Maria and Lowie no longer have: { 1: "hd" }. */
export function codeOf({ trump, table = "", hand, plays, tip, points, contract, open = {}, dealer = 0, missing = {}, turned, fallen = "" }) {
  let bits = "";
  const put = (value, size) => (bits += value.toString(2).padStart(size, "0"));
  const putCards = (names) => {
    const held = cards(names);
    for (let each = 0; each < 52; each++) put(held.includes(each) ? 1 : 0, 1);
  };
  const played = table.split(" ").filter(Boolean);
  const held = cards(hand);
  put(contract ? 1 : 0, 1);
  put(trump === undefined ? 4 : "shcd".indexOf(trump), 3);
  put(played.length, 2);
  for (const each of played) put(card(each), 6);
  putCards(hand);
  const allowed = Object.entries(plays).sort(([a], [b]) => card(a) - card(b));
  for (const each of held) put(allowed.some(([name]) => card(name) === each) ? 1 : 0, 1);
  put(held.indexOf(card(tip)), 4);
  for (const [, play] of allowed) {
    const [reason, result] = play.split(" ");
    put(REASONS.indexOf(reason), 5);
    put(RESULTS.indexOf(result), 2);
  }
  for (const seat of [1, 2, 3]) for (const suit of "shcd") put((missing[seat] ?? "").includes(suit) ? 1 : 0, 1);
  const opened = [];
  if (contract) {
    put(CONTRACTS.indexOf(contract.type), 3);
    for (const seat of [0, 1, 2, 3]) put(contract.declarers.includes(seat) ? 1 : 0, 1);
    put(contract.target, 4);
    for (const each of contract.tricks) put(each, 4);
    if (contract.type === "open_miserie") for (const seat of contract.declarers) if (seat) putCards(open[seat]), opened.push(...cards(open[seat]));
    put(dealer, 2);
    put(card(turned), 6);
    if (contract.type === "troel") put(contract.caller, 2);
  } else {
    put(dealer, 2);
    for (const each of points) put(each, 6);
  }
  const gone = cards(fallen);
  const shown = [...held, ...played.map(card), ...opened];
  for (let each = 0; gone.length && each < 52; each++) if ((contract || each % 13 >= 5) && !shown.includes(each)) put(gone.includes(each) ? 1 : 0, 1);
  bits = bits.padEnd(Math.ceil(bits.length / 6) * 6, "0");
  const code = `1${bits.match(/.{6}/g).map((six) => DIGITS[parseInt(six, 2)]).join("")}`;
  return code + checkOf(code);
}
