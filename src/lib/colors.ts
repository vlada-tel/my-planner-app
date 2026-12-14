// Кольори подій і звичок зберігаються як ІМ'Я системного кольору ('orange'),
// а не hex. Тому в темній темі вони самі стають «темними» версіями iOS.
// 16 кольорів у порядку палітри з макета: яскраві + нейтральні й глибокі
export const COLOR_KEYS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'indigo', 'purple', 'pink', 'white', 'gray', 'black', 'brown', 'navy', 'emerald', 'burgundy'] as const
/** Кольори, які зливаються з фоном однієї з тем — їм потрібна тонка обводка */
export const NEEDS_RING: string[] = ['white', 'black']
export type ColorKey = (typeof COLOR_KEYS)[number]

/** Колір як CSS: 'orange' → var(--sys-orange). Старі hex-значення теж працюють */
export const colorVar = (c: string) => (c.startsWith('#') ? c : `var(--sys-${c})`)

/** Той самий колір з прозорістю: tint('orange', 15) → помаранчевий на 15% */
export const tint = (c: string, pct: number) => `color-mix(in srgb, ${colorVar(c)} ${pct}%, transparent)`
