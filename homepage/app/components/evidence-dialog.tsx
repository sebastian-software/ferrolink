import { type ReactNode, useCallback, useState } from "ardo/react";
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
  const close = useCallback(() => {
    setOpen(false);
  }, []);
  return (
    <div className="fl-dialog">
      <button
        type="button"
        className={monoGhostButton}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
      >
        {action}
      </button>
      <MonoModal
        open={open}
        title={title}
        {...(subtitle !== undefined && { subtitle })}
        onClose={close}
      >
        {children}
      </MonoModal>
    </div>
  );
}
