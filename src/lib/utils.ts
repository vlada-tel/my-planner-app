// cn() — стандартний хелпер shadcn: склеює класи Tailwind і прибирає конфлікти.
// Ми навчили його наших токенів, інакше він плутав колір тексту (text-label-2)
// з розміром тексту (text-subhead) і викидав один з них.
import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['large-title', 'title-2', 'title-3', 'body', 'callout', 'subhead', 'footnote', 'caption', 'caption-2'],
      color: ['bg', 'surface', 'surface-raised', 'label', 'label-2', 'label-3', 'label-4', 'fill-1', 'fill-2', 'fill-3', 'fill-4', 'separator', 'bar', 'segment', 'accent', 'sys-red', 'sys-orange', 'sys-green', 'sys-blue', 'sys-gray'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
