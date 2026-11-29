import { useEffect, useId, useRef, type JSX, type ReactNode } from 'react';

/** Native modal <dialog>: focus trapping, Escape and focus return are handled by the browser. */
export function Dialog(props: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly children: ReactNode;
}): JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { open } = props;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={props.onClose}
      className="m-auto w-[min(36rem,calc(100vw-2rem))] rounded-xl border border-line bg-bg p-0 text-ink"
    >
      <div className="flex items-start justify-between gap-4 border-b border-line p-4">
        <h2 id={titleId} className="text-lg font-semibold">
          {props.title}
        </h2>
        <button
          type="button"
          onClick={props.onClose}
          className="min-h-11 min-w-11 rounded-lg border border-line px-3"
          aria-label="Close"
        >
          ✕
        </button>
      </div>
      <div className="max-h-[70vh] overflow-y-auto p-4">{props.children}</div>
    </dialog>
  );
}
