export function pageScroller() {
  const area = document.querySelector<HTMLElement>("[data-page-scroll]");
  return area && window.matchMedia("(min-width: 1024px)").matches ? area : window;
}

export function scrollPosition() {
  const target = pageScroller();
  return target instanceof HTMLElement ? target.scrollTop : window.scrollY;
}
