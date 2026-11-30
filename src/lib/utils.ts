// cn() — стандартний хелпер shadcn: склеює класи Tailwind і прибирає конфлікти
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
