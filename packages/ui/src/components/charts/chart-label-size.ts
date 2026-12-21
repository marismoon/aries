/** Keep numeric chart options and SVG text measurement on the same two steps. */
export function chartLabelSize(requested = 11) {
  return requested >= 12
    ? { px: 12, css: "var(--text-caption)" }
    : { px: 11, css: "var(--text-micro)" }
}
