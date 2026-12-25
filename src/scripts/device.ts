// The apps are only for Android. An iPad says it is a Mac, but a Mac has no touch screen.
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Shows what is for this device: the parts marked data-apple on an iPhone or iPad, those marked data-android elsewhere. */
export function showForDevice(part: ParentNode): void {
  for (const each of part.querySelectorAll<HTMLElement>("[data-android]")) each.hidden = isApple;
  for (const each of part.querySelectorAll<HTMLElement>("[data-apple]")) each.hidden = !isApple;
}
