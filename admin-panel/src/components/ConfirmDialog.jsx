// ConfirmDialog: a pop-up that asks "Are you sure?", optionally with a reason box.
//   <ConfirmDialog
//     title="Block Rahul T.?"
//     text="They will not be able to log in."
//     askReason                 // show a text box
//     reasonRequired            // the button stays disabled until something is typed
//     confirmLabel="Block user"
//     danger                    // red button
//     onConfirm={(reason) => ...}   // may be async; the dialog waits for it
//     onCancel={() => ...}
//   />
import { useState } from 'react';

export default function ConfirmDialog({
  title,
  text,
  askReason = false,
  reasonRequired = false,
  reasonPlaceholder = 'Reason (the user will see this)',
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const blocked = busy || (reasonRequired && !reason.trim());

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm(reason.trim());
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onClick={onCancel} role="presentation">
      {/* stopPropagation: a click inside the box should not close it */}
      <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        {askReason && (
          <textarea
            className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={reasonPlaceholder}
            maxLength={200}
            autoFocus
          />
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={confirm} disabled={blocked}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
