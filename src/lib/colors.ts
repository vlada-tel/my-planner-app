// Кольори подій і звичок зберігаються як ІМ'Я системного кольору ('orange'),
// а не hex. Тому в темній темі вони самі стають «темними» версіями iOS.
export const COLOR_KEYS = ['orange', 'blue', 'green', 'purple', 'pink', 'yellow', 'teal', 'indigo', 'red', 'gray'] as const
export type ColorKey = (typeof COLOR_KEYS)[number]

/** Колір як CSS: 'orange' → var(--sys-orange). Старі hex-значення теж працюють */
export const colorVar = (c: string) => (c.startsWith('#') ? c : `var(--sys-${c})`)

/** Той самий колір з прозорістю: tint('orange', 15) → помаранчевий на 15% */
export const tint = (c: string, pct: number) => `color-mix(in srgb, ${colorVar(c)} ${pct}%, transparent)`
