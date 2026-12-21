// The 32px input-otp exception is runtime-only. apps/demo/e2e/typography.spec.ts
// verifies the transparent input separately. Authored 32px stays forbidden.
const scale = {
  micro: "0.6875rem",
  caption: "0.75rem",
  control: "0.8125rem",
  body: "0.875rem",
  section: "1rem",
  title: "1.25rem",
  metric: "1.5rem",
}
const sizes = new Set(Object.keys(scale).map((role) => `var(--text-${role})`))
const tokens = "packages/ui/src/styles/tokens.css"

export function checkTypography(file, text) {
  const errors = []
  function report(match) {
    const line = text.slice(0, match.index).split("\n").length
    errors.push(
      `${file}:${line}: use a typography token or weight 400/500/600: ${match[0]}`
    )
  }

  const css = text.replace(/\/\*[\s\S]*?\*\//g, (s) => s.replace(/[^\n]/g, " "))
  if (file === tokens) {
    for (const [role, size] of Object.entries(scale)) {
      if (!css.includes(`--text-${role}: ${size};`)) {
        errors.push(`${file}: expected --text-${role}: ${size}`)
      }
    }
  }
  for (const m of css.matchAll(/--text-([\w-]+)\s*:\s*([^;}]+)/g)) {
    if (file !== tokens || scale[m[1]] !== m[2].trim()) report(m)
  }
  const statusCode =
    file === "apps/demo/src/features/settings/base-pages/base-pages.css" &&
    text.includes("字号例外")
  const carousel =
    file === "apps/demo/src/features/settings/examples/carousel.tsx" &&
    text.includes("字号例外")
  if (
    file === "apps/demo/src/features/settings/previews-spec.tsx" &&
    css.includes("--text-micro") &&
    !text.includes("字号例外")
  ) {
    errors.push(`${file}: document the 11px specimen as a 字号例外`)
  }
  for (const m of css.matchAll(
    /\b(font-size|font-weight|font)\s*:\s*([^;}\n]+)/g
  )) {
    const value = m[2].trim()
    if (value === "inherit") continue
    if (m[1] === "font-weight" && /^(400|500|600)$/.test(value)) continue
    if (m[1] === "font-size" && sizes.has(value)) continue
    if (
      statusCode &&
      value === "2.5rem" &&
      /\.base-code\s*\{[^}]*$/.test(css.slice(0, m.index))
    )
      continue
    report(m)
  }

  for (const m of css.matchAll(/\btext-(?:[2-9]?xs|sm|base|lg|[2-9]?xl)\b/g)) {
    if (carousel && /^text-[34]xl$/.test(m[0])) continue
    report(m)
  }
  for (const m of css.matchAll(/\btext-\(length:([^)]+)\)/g)) {
    if (!sizes.has(`var(${m[1]})`)) report(m)
  }
  // Keep arbitrary colour utilities such as text-[CanvasText] available.
  for (const m of css.matchAll(
    /\btext-\[(?:length:|[.\d]|(?:clamp|calc|min|max|var)\()[^\]]*\]/g
  ))
    report(m)
  for (const m of css.matchAll(
    /\bfont-(?:thin|extralight|light|bold|extrabold|black)\b|\bfont-\[(?:\d|number:|var\()[^\]]*\]|\bfont-\(number:[^)]+\)/g
  ))
    report(m)

  // JSX presentation attributes, SVG and inline styles.
  for (const m of css.matchAll(
    /\b(fontSize|fontWeight)["']?\s*[:=]\s*\{?\s*(?:["'`]([^"'`]+)["'`]|([.\d]+))/g
  )) {
    const value = m[2] ?? m[3]
    if (
      m[1] === "fontSize" ? !sizes.has(value) : !/^(400|500|600)$/.test(value)
    )
      report(m)
  }
  return errors
}
