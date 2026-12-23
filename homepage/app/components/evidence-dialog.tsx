import { type ReactNode, useCallback, useRef, useState } from "ardo/react";
import { monoGhostButton, MonoModal } from "ferramenta-family/monografie";

type EvidenceDialogProps = {
  /** The button that opens the dialog. */
  action: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
};

/** Full evidence one click away. It stays mounted, so the static page contains it. */
export function EvidenceDialog({ action, title, subtitle, children }: EvidenceDialogProps) {
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    openerRef.current?.focus();
  }, []);
  return (
    <div className="fl-dialog">
      <button
        ref={openerRef}
        type="button"
        className={monoGhostButton}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
      >
        {action}
      </button>
      <MonoModal open={open} title={title} subtitle={subtitle} onClose={close}>
        {/* The dialog body scrolls, and a focusable child lets the keyboard scroll it. */}
        <div role="group" aria-label={title} tabIndex={0}>
          {children}
        </div>
      </MonoModal>
    </div>
  );
}
