// The games of Te Gjyshi, by the names that the app gives them in its data.
export const GAMES = ["murlan", "xing", "spathi", "katesh", "five_hundred"] as const;
export type Game = (typeof GAMES)[number];
