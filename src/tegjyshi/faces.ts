// The addresses of the pictures on the cards: the signs of the four suits and the two jokers.
const files = import.meta.glob<string>("./faces/*.webp", { eager: true, query: "?url&no-inline", import: "default" });

export function faceOf(name: string): string {
  const address = files[`./faces/${name}.webp`];
  if (!address) throw new Error(`There is no picture of ${name}`);
  return address;
}
