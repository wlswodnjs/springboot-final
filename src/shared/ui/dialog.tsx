import { Dialog as Primitive } from 'radix-ui';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/utils';

export function Dialog({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <Primitive.Root
      open
      onOpenChange={(v) => {
        if (!v) {
          onClose();
        }
      }}>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm" />
        <Primitive.Content
          aria-describedby={undefined}
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex max-h-[85dvh] w-[92vw] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-card shadow-xl',
            wide && 'max-w-6xl',
          )}>
          <div className="flex items-center justify-between border-b px-5 py-4">
            <Primitive.Title className="text-lg font-bold">
              {title}
            </Primitive.Title>
            <Primitive.Close
              aria-label="닫기"
              className="rounded-lg p-1.5 hover:bg-muted">
              <X size={20} />
            </Primitive.Close>
          </div>
          {children}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
