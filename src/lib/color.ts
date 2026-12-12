import { useSyncExternalStore } from "react";

/** Orange on white, or orange on black. */
export type Theme = "light" | "dark";

const read = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function subscribe(change: () => void) {
  const watch = new MutationObserver(change);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => watch.disconnect();
}

export function useTheme() {
  return useSyncExternalStore(subscribe, read, () => "light" as Theme);
}

function apply(t: Theme) {
  if (t === "dark") document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  try {
    localStorage.setItem("theme", t);
  } catch {}
}

/**
 * Switch theme. Given the point it was asked from, the new theme spreads out
 * from there as a circle (a view transition); without support, or with
 * reduced motion, it just switches.
 */
export function setTheme(t: Theme, from?: { x: number; y: number }) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!from || still || !document.startViewTransition) return apply(t);
  const r = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
  document.startViewTransition(() => apply(t)).ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${from.x}px ${from.y}px)`, `circle(${r}px at ${from.x}px ${from.y}px)`] },
      { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  }).catch(() => { /* A newer view transition superseded this one. */ });
}

export type RGB = [number, number, number];

/**
 * A theme variable as 0–255 RGB. Canvas painters (lightweight-charts, WebGL)
 * read neither CSS variables nor oklch(), so the colour is resolved through
 * a 1×1 canvas.
 */
export function cssRgb(name: string): RGB {
  const probe = document.createElement("span");
  probe.style.color = `var(${name})`;
  document.body.appendChild(probe);
  const css = getComputedStyle(probe).color;
  probe.remove();
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export const rgba = ([r, g, b]: RGB, a = 1) => `rgba(${r}, ${g}, ${b}, ${a})`;
