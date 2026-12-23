// The scripts and the pages are built together, so an element that is missing is a mistake in the site.

export function byId<T extends Element = HTMLElement>(id: string): T {
  return found<T>(document.getElementById(id), `#${id}`);
}

export function one<T extends Element = HTMLElement>(within: ParentNode, selector: string): T {
  return found<T>(within.querySelector(selector), selector);
}

function found<T extends Element>(element: Element | null, name: string): T {
  if (!element) throw new Error(`The page has no ${name}`);
  return element as T;
}
