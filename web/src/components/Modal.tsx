import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

// Fenêtre modale basée sur l'élément <dialog> natif du navigateur :
// fermeture avec Échap, focus piégé dans la fenêtre, fond assombri.
// Le contenu n'existe que quand la fenêtre est ouverte : un formulaire repart vide à chaque fois.
export function Modal({
  open,
  onClose,
  children,
  size = 'lg',
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: 'sm' | 'lg';
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className={`m-auto w-full rounded-2xl bg-white p-0 shadow-xl backdrop:bg-slate-900/40 ${
        size === 'sm' ? 'max-w-sm' : 'max-w-lg'
      }`}
    >
      {open && children}
    </dialog>
  );
}
