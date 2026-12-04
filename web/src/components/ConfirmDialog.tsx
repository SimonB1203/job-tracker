import { Modal } from './Modal';
import { Button } from './ui';

// Remplace window.confirm() par une fenêtre au style de l'application
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Supprimer',
  pending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} size="sm">
      <div className="space-y-4 p-6">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-sm text-slate-600">{message}</p>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onCancel} autoFocus>
            Annuler
          </Button>
          <Button type="button" variant="danger" onClick={onConfirm} disabled={pending}>
            {pending ? 'Suppression…' : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
