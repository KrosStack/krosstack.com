// Turns from games that the rules and the computer players of KrosKaart played, with the names of the cards. The app has to
// write the codes in kroskaart-codes.json for them.
import { handIn } from "../src/kroskaart/code.ts";
import { codeOf } from "./kroskaart-code.mjs";

export const EXAMPLES = {
  "manillen, your partner holds the trick": { trump: "s", table: "Tc 8h", hand: "Qh Kc Qc Jc 9d", tip: "Kc", reason: "risk_points", allowed: "Kc Qc Jc", points: [20, 9], dealer: 2, missing: { 2: "h", 3: "sc" }, fallen: "As Ts 8s Ah Kh 7h Ad Kd Jd Td 8d 7d" },
  "manillen, you lead": { trump: "c", hand: "As 8h 7h Ac Qc Qd Jd Td", tip: "Qc", reason: "lead_trump", allowed: "As 8h 7h Ac Qc Qd Jd Td", points: [0, 0], dealer: 3 },
  "manillen, you have to trump": { trump: "h", table: "Tc", hand: "Kh Th Ad Qd Jd", tip: "Kh", reason: "go_over", allowed: "Kh Th", points: [12, 8], dealer: 1, fallen: "Ts 9s 8s 7s Ac Kc 9c 7c Kd Td 9d 7d" },
  "manillen without trump, three on the table": { table: "Ks Js 8h", hand: "As Qs Ts Ah", tip: "Ts", reason: "win_trick", allowed: "As Ts", points: [13, 17], dealer: 0, missing: { 2: "d", 3: "ds" }, fallen: "9s 8s Th Kc Qc Tc 8c 7c Ad Kd Qd Jd Td 9d 8d 7d" },
  "manillen, the last card": { trump: "s", table: "9s", hand: "Jd", tip: "Jd", reason: "no_choice", allowed: "Jd", points: [10, 45], dealer: 0, missing: { 1: "cs", 2: "cs", 3: "d" }, fallen: "As Ks Qs Js Ts 8s 7s Ah Kh Qh Jh Th 9h 8h 7h Ac Kc Qc Jc Tc 9c 8c 7c Kd Qd Td 8d 7d" },
  "wiezen, against two": { trump: "h", table: "As 5s 7s", hand: "Ks Js 9s 4s 3s 2s 6c 4c 3c 7d 4d", tip: "2s", reason: "leave_to_partner", allowed: "Ks Js 9s 4s 3s 2s", contract: { type: "together", declarers: [2, 3], target: 8, tricks: [0, 1, 1, 0] }, dealer: 1, turned: "4h", fallen: "Ah Kh Qh 9h Ad Qd 8d 2d" },
  "wiezen, thirteen cards and you lead alone": { trump: "h", hand: "Qs 7s 5s 4s 2s 9h 5h Kc Tc Kd Td 5d 3d", tip: "5s", reason: "lead_low", allowed: "Qs 7s 5s 4s 2s 9h 5h Kc Tc Kd Td 5d 3d", contract: { type: "abondance", declarers: [0], target: 10, tricks: [0, 0, 0, 0] }, dealer: 3, turned: "2h" },
  "wiezen, with a partner": { trump: "h", table: "3h", hand: "7s 4s 2s 6h 4h Kd 9d 6d 2d", tip: "4h", reason: "go_over", allowed: "6h 4h", contract: { type: "together", declarers: [0, 1], target: 8, tricks: [1, 1, 0, 2] }, dealer: 3, turned: "3h", missing: { 1: "h" }, fallen: "As 9s 8s 6s Ah Kh Qh Jh 8h 7h 5h Qc 8c 6c 3c Jd" },
  "a miserie of the sender": { table: "6s 7s", hand: "4s 3s 8c 4c 3c 2c Qd 8d 6d 5d 4d", tip: "4s", reason: "duck", allowed: "4s 3s", contract: { type: "miserie", declarers: [0], target: 0, tricks: [0, 1, 1, 0] }, dealer: 2, turned: "7c", fallen: "Th 9h 8h 7h 5h 4h 2h Kd" },
  "an open miserie of Jef": { table: "3c 6c", hand: "Ks Kh Qh 5h 4h Qc 7c 5c 2c Jd 2d", tip: "5c", reason: "miserie_to_come", allowed: "Qc 7c 5c 2c", contract: { type: "open_miserie", declarers: [1], target: 0, tricks: [0, 0, 1, 1] }, open: { 1: "Qs Js Ts 4s 6h 3h Ac Tc Ad 5d 4d" }, dealer: 1, turned: "3h", fallen: "9h 8h 7h 2h Kd Qd 7d 3d" },
  "an open miserie of three": { hand: "9s 2s Qh 9h 6h 5h 3h Jc Tc 9c 5c Kd 2d", tip: "2d", reason: "lead_safe", allowed: "9s 2s Qh 9h 6h 5h 3h Jc Tc 9c 5c Kd 2d", contract: { type: "open_miserie", declarers: [0, 1, 3], target: 0, tricks: [0, 0, 0, 0] }, open: { 1: "7s 6s 5s 3s 4h 2h Qc 8c 7c Ad 9d 7d 4d", 3: "Js Ts 8s 4s Ah 8h Ac Kc 6c 4c 3c Jd Td" }, dealer: 3, turned: "Kc" },
  "a troel": { trump: "c", table: "As 5s", hand: "8s 7s 4s 3s Th 6h 4h 2h Kc 9c 7d", tip: "3s", reason: "cannot_win", allowed: "8s 7s 4s 3s", contract: { type: "troel", declarers: [1, 2], target: 8, tricks: [0, 1, 1, 0], caller: 2 }, dealer: 3, turned: "4c", fallen: "Ac Jc 6c 3c Jd 6d 5d 3d" },
  "a troel, you have to lead one card": { trump: "s", hand: "As Js 7s 6s 4s 3s 3h 2h Jc 8c 7c 9d 7d", tip: "As", reason: "no_choice", allowed: "As", contract: { type: "troel", declarers: [0, 2], target: 8, tricks: [0, 0, 0, 0], caller: 2 }, dealer: 1, turned: "9c" },
};

/** An example as the page reads it from its code, with some things about it changed. */
export const changed = (name, change) => handIn(`#${codeOf({ ...EXAMPLES[name], ...change })}`);
export const read = (name) => changed(name, {});
