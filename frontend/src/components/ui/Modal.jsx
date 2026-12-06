import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** Accessible dialog using the native <dialog> element (focus trap + Esc for free). */
export default function Modal({ open, onClose, title, children, wide, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose?.()}
      className={`m-auto max-h-[92vh] w-[calc(100%-2rem)] overflow-hidden rounded-[var(--radius-panel)] p-0 shadow-2xl backdrop:bg-navy-950/50 backdrop:backdrop-blur-[2px] ${wide ? 'max-w-4xl' : 'max-w-xl'}`}
    >
      {open && (
        <div className="flex max-h-[92vh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
            <h2 className="font-display text-xl">{title}</h2>
            <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex justify-end gap-2 border-t border-line bg-mist/60 px-6 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
