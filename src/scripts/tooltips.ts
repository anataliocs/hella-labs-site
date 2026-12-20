// Shared behavior for the Learn section's CSS tooltips: tag blurbs (components/learn/LearnTags.astro)
// and guide link explainers (components/starlight/MarkdownContent.astro). Each tooltip is a
// [role="tooltip"] child of a [data-tooltip] wrapper and is shown by CSS on :hover/:focus-within.
// This script only:
// - nudges an open tooltip sideways (via --tip-shift) so it stays inside the viewport, since one
//   that runs off the edge gets cut off and widens the page on mobile
// - lets Escape dismiss it without moving the pointer or focus (WCAG 1.4.13)

const EDGE = 8;

function place(wrapper: Element) {
  const tip = wrapper.querySelector<HTMLElement>(':scope > [role="tooltip"]');
  if (!tip) return;
  tip.style.removeProperty("--tip-shift");
  const rect = tip.getBoundingClientRect();
  if (!rect.width) return; // not shown
  const viewport = document.documentElement.clientWidth;
  let shift = 0;
  if (rect.right > viewport - EDGE) shift = viewport - EDGE - rect.right;
  if (rect.left + shift < EDGE) shift = EDGE - rect.left;
  if (shift) tip.style.setProperty("--tip-shift", `${Math.round(shift)}px`);
}

function onEnter(event: Event) {
  const wrapper = (event.target as Element | null)?.closest?.("[data-tooltip]");
  if (!wrapper) return;
  // Place it now if :hover / :focus-within already shows it (mouse, keyboard, and the mouseover a
  // tap sends), and again next frame for the cases where the tooltip only shows after the event
  place(wrapper);
  requestAnimationFrame(() => place(wrapper));
}

document.addEventListener("pointerover", onEnter);
document.addEventListener("mouseover", onEnter);
document.addEventListener("focusin", onEnter);

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  document
    .querySelectorAll("[data-tooltip]:hover, [data-tooltip]:focus-within")
    .forEach((wrapper) => {
      wrapper.setAttribute("data-dismissed", "");
      const reset = () => wrapper.removeAttribute("data-dismissed");
      wrapper.addEventListener("pointerleave", reset, { once: true });
      wrapper.addEventListener("focusout", reset, { once: true });
    });
});
