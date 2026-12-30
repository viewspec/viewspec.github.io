import { expect } from "@playwright/test";

/** The nearest element, from `locator` up, that scrolls on `axis`. */
export async function scrollerOf(locator, axis = "y") {
  const handle = await locator.evaluateHandle((start, axis) => {
    const [overflow, size, client] =
      axis === "y" ? ["overflowY", "scrollHeight", "clientHeight"] : ["overflowX", "scrollWidth", "clientWidth"];
    for (let node = start; node; node = node.parentElement) {
      if (["auto", "scroll"].includes(getComputedStyle(node)[overflow]) && node[size] > node[client] + 1) return node;
    }
    return null;
  }, axis);
  const element = handle.asElement();
  expect(element, `a scroller on ${axis}`).not.toBeNull();
  return element;
}

/** Sets `scrollTop` or `scrollLeft`; a large number means the end. */
export const scrollTo = (element, position) => element.evaluate((node, position) => Object.assign(node, position), position);

export const scrollTop = (element) => element.evaluate((node) => node.scrollTop);

/** How far the scroller is from its vertical end. */
export const fromEnd = (element) => element.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop);

/** Whether more than `before` items arrive. */
export const grew = (items, before) =>
  expect
    .poll(() => items.count(), { timeout: 2000 })
    .toBeGreaterThan(before)
    .then(
      () => true,
      () => false,
    );
