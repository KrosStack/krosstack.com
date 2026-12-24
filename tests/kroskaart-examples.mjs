// Turns from games that the rules and the computer players of KrosKaart played, with the names of the cards. The app has to
// write the codes in kroskaart-codes.json for them.
export const EXAMPLES = {
  "manillen, your partner holds the trick": { trump: "d", table: "Th 7h", hand: "Ks 9s Qh Jh 8h Jc", allowed: "Qh Jh 8h", tip: "Jh", reason: "feed_partner", points: [12, 9] },
  "manillen, you lead": { trump: "c", hand: "As 8h 7h Ac Qc Qd Jd Td", tip: "Td", reason: "lead_master", points: [0, 0] },
  "manillen, you have to trump": { trump: "h", table: "7c Kc", hand: "Kh Th Ad Qd Jd", allowed: "Kh Th", tip: "Kh", reason: "go_over", points: [8, 19] },
  "manillen without trump, three on the table": { table: "Kh Jh 7s", hand: "Ah Th 9h 7h", allowed: "Ah Th", tip: "Ah", reason: "win_trick", points: [0, 34] },
  "manillen, the last card": { trump: "h", table: "Td", hand: "Ad", tip: "Ad", reason: "give_little", points: [24, 27] },
  "wiezen, against two": { trump: "d", table: "8c Ac 2c", hand: "8s 7s 3s Jh Qc Tc 7c 7d 6d 4d 2d", allowed: "Qc Tc 7c", tip: "7c", reason: "leave_to_partner", contract: { type: "together", declarers: [1, 3], target: 8, tricks: [0, 1, 0, 1] } },
  "wiezen, thirteen cards and you lead alone": { trump: "s", hand: "As 7s 2s Qh 3h Qc 3c 2c Ad Kd 8d 7d 2d", tip: "2c", reason: "lead_low", contract: { type: "abondance", declarers: [0], target: 10, tricks: [0, 0, 0, 0] } },
  "wiezen, with a partner": { trump: "d", table: "3c", hand: "Ks Qs Ac Kc Qd Jd 5d 3d 2d", allowed: "Ac Kc", tip: "Ac", reason: "go_over", contract: { type: "together", declarers: [0, 3], target: 8, tricks: [0, 1, 0, 3] } },
  "a miserie of the sender": { table: "6h", hand: "Ks 2s Jh 5h 4h 2h Qc Kd Td", allowed: "Jh 5h 4h 2h", tip: "2h", reason: "duck", contract: { type: "miserie", declarers: [0], target: 0, tricks: [0, 2, 1, 1] } },
  "an open miserie of Jef": { table: "2s Ts Js", hand: "Ks 5s 3s Kh Qh 9h 6h 3h Ac Kc Tc 6d 2d", allowed: "Ks 5s 3s", tip: "3s", reason: "let_them_take", contract: { type: "open_miserie", declarers: [1], target: 0, tricks: [0, 0, 0, 0] }, open: { 1: "As Qs 8s Ah Jh 4h Qc 8c 5c Qd Jd 8d" } },
  "an open miserie of all four": { hand: "As Qs 9s 8h 7h 9c 4c 2c Ad Qd 7d 6d 2d", tip: "9c", reason: "lead_low", contract: { type: "open_miserie", declarers: [0, 1, 2, 3], target: 0, tricks: [0, 0, 0, 0] }, open: { 1: "Ts 8s 2s 9h 3h 2h Jc Tc 7c 6c 3c Kd Jd", 2: "6s 5s 4s Ah Kh Jh 4h Kc 8c 9d 5d 4d 3d", 3: "Ks Js 7s 3s Qh Th 6h 5h Ac Qc 5c Td 8d" } },
  "a troel": { trump: "c", table: "9c Tc", hand: "Ks 9s 4s 7h Kc 6c Td 5d 4d 3d 2d", allowed: "Kc 6c", tip: "6c", reason: "give_little", contract: { type: "troel", declarers: [2, 3], target: 8, tricks: [0, 0, 1, 1] } },
  "a troel, you have to lead one card": { trump: "c", hand: "Ks 5s 3s 2s 8h 7h 3h 2h Ac Jc 9c 7c 4c", allowed: "Ac", tip: "Ac", reason: "lead_master", contract: { type: "troel", declarers: [0, 3], target: 8, tricks: [0, 0, 0, 0] } },
};
