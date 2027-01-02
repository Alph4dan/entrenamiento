import React, { useCallback, useEffect, useRef } from 'react';

let supportsDisplayTransition;

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

function isOutsideDialog(event, dialog) {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

async function waitForExitAnimations(element) {
  const animations = element.getAnimations?.({ subtree: true }) || [];
  if (!animations.length) return;
  await Promise.race([
    Promise.allSettled(animations.map((animation) => animation.finished)),
    new Promise((resolve) => setTimeout(resolve, 450))
  ]);
}

export function ModalDialog({
  labelledBy,
  label,
  variant = 'sheet',
  className = '',
  onClose,
  children
}) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const closedRef = useRef(false);
  const closingRef = useRef(false);

  onCloseRef.current = onClose;

  const notifyClose = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    onCloseRef.current?.();
  }, []);

  const requestClose = useCallback(async () => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open || closingRef.current) return;

    if (supportsTopLayerExit()) {
      dialog.close();
      return;
    }

    closingRef.current = true;
    dialog.setAttribute('data-closing', '');
    await waitForExitAnimations(dialog);
    if (!dialog.hasAttribute('data-closing')) {
      closingRef.current = false;
      return;
    }
    dialog.removeAttribute('data-closing');
    if (dialog.open) dialog.close();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();

    const handleCancel = (event) => {
      if (supportsTopLayerExit()) return;
      event.preventDefault();
      requestClose();
    };

    const handleClose = async () => {
      if (supportsTopLayerExit()) {
        await waitForExitAnimations(dialog);
      }
      notifyClose();
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);

    // Fallback de cierre al pulsar fuera cuando closedby="any" no está soportado (p. ej. Safari).
    let cleanupLightDismiss;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const onPointerDown = (event) => {
        pressedOutside = isOutsideDialog(event, dialog);
      };
      const onPointerUp = (event) => {
        if (pressedOutside && isOutsideDialog(event, dialog)) {
          requestClose();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupLightDismiss = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      cleanupLightDismiss?.();
      dialog.removeAttribute('data-closing');
      if (dialog.open) dialog.close();
    };
  }, [notifyClose, requestClose]);

  const variantClass = variant === 'center' ? 'nova-dialog-center' : 'nova-dialog-sheet';

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: 'any' }}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      className={`nova-dialog ${variantClass} ${className}`}
    >
      {typeof children === 'function' ? children(requestClose) : children}
    </dialog>
  );
}
