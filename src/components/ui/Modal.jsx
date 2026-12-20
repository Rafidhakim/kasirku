import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import styles from './Modal.module.css';

export function Modal({
  isOpen,
  title,
  message,
  confirmLabel = 'Ya',
  cancelLabel = 'Batal',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
  children,
}) {
  // Tutup modal ketika pengguna menekan tombol Escape
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) {
    return null;
  }

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onCancel();
    }
  };

  return createPortal(
    <div
      className={styles.backdrop}
      onClick={handleBackdropClick}
      role="presentation"
    >
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <h3 id="modal-title" className={styles.title}>
          {title}
        </h3>
        {children ? (
          children
        ) : (
          <>
            <p className={styles.message}>{message}</p>
            <div className={styles.actions}>
              <Button variant="ghost" onClick={onCancel}>
                {cancelLabel}
              </Button>
              <Button variant={confirmVariant} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
