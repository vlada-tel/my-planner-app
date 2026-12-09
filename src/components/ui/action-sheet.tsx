// Меню дій знизу екрана, як UIAlertController (actionSheet) на iOS:
// група кнопок на матовому фоні + окрема кнопка «Скасувати».
// Зроблено на Radix Dialog — він дає затемнення, фокус і закриття тапом повз.
import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'

export interface ActionItem {
  label: React.ReactNode
  onSelect: () => void
  destructive?: boolean
}

function ActionSheet({
  open,
  onOpenChange,
  title,
  actions,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  title?: React.ReactNode
  actions: ActionItem[]
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--overlay)]" />
        <Dialog.Content
          aria-describedby={undefined}
          // не підсвічувати першу кнопку рамкою фокусу при відкритті
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="pb-safe fixed inset-x-2 bottom-0 z-50 mx-auto flex max-w-lg flex-col gap-2 outline-none">
          <div className="bar-blur flex max-h-[70dvh] flex-col overflow-hidden rounded-[14px]">
            {title ? (
              <Dialog.Title className="text-label-2 hairline-b px-4 py-3.5 text-center text-footnote font-semibold">{title}</Dialog.Title>
            ) : (
              <Dialog.Title className="sr-only">Дії</Dialog.Title>
            )}
            <div className="overflow-y-auto">
              {actions.map((a, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    onOpenChange(false)
                    a.onSelect()
                  }}
                  className={cn(
                    'active:bg-fill-3 flex min-h-[57px] outline-none w-full items-center justify-center px-4 text-center text-[20px]',
                    i > 0 && 'hairline-t',
                    a.destructive ? 'text-sys-red' : 'text-accent',
                  )}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
          <Dialog.Close className="bg-surface-raised text-accent active:bg-fill-3 mb-1 h-[57px] rounded-[14px] text-[20px] font-semibold">Скасувати</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export { ActionSheet }
