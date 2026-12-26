// The addresses of the faces of the cards on the website. Every hand is another choice from the same 54 files.
const files = import.meta.glob<string>("./faces/*.webp", { eager: true, query: "?url&no-inline", import: "default" });

export function faceOf(card: string): string {
  const address = files[`./faces/${card}.webp`];
  if (!address) throw new Error(`There is no face of ${card}`);
  return address;
}
