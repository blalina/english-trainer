import { useEffect, useId, useRef } from "react";
import type { MouseEvent } from "react";
import { createPortal } from "react-dom";

import styles from "./ConfirmDialog.module.css";

type ConfirmDialogProps = {
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    isLoading?: boolean;
    error?: string | null;
    onConfirm: () => void | Promise<void>;
    onCancel: () => void;
};

export function ConfirmDialog({
    title,
    description,
    confirmText = "Delete",
    cancelText = "Cancel",
    isLoading = false,
    error = null,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const titleId = useId();
    const descriptionId = useId();

    const dialogRef = useRef<HTMLElement>(null);
    const cancelButtonRef = useRef<HTMLButtonElement>(null);

    const onCancelRef = useRef(onCancel);
    const isLoadingRef = useRef(isLoading);

    // Обновляем refs после рендеринга
    useEffect(() => {
        onCancelRef.current = onCancel;
        isLoadingRef.current = isLoading;
    }, [onCancel, isLoading]);

    // Управление фокусом, клавишей Escape и прокруткой
    useEffect(() => {
        const previouslyFocused = document.activeElement;
        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";
        cancelButtonRef.current?.focus();

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && !isLoadingRef.current) {
                event.preventDefault();
                onCancelRef.current();
            }

            if (event.key === "Tab") {
                const focusableElements =
                    dialogRef.current?.querySelectorAll<HTMLElement>(
                        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
                    );

                if (!focusableElements?.length) {
                    event.preventDefault();
                    dialogRef.current?.focus();
                    return;
                }

                const firstElement = focusableElements[0];
                const lastElement =
                    focusableElements[focusableElements.length - 1];

                if (
                    event.shiftKey &&
                    (document.activeElement === firstElement ||
                        !dialogRef.current?.contains(document.activeElement))
                ) {
                    event.preventDefault();
                    lastElement.focus();
                } else if (
                    !event.shiftKey &&
                    (document.activeElement === lastElement ||
                        !dialogRef.current?.contains(document.activeElement))
                ) {
                    event.preventDefault();
                    firstElement.focus();
                }
            }
        }

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;

            if (previouslyFocused instanceof HTMLElement) {
                previouslyFocused.focus();
            }
        };
    }, []);

    function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
        if (event.target === event.currentTarget && !isLoading) {
            onCancel();
        }
    }

    return createPortal(
        <div
            className={styles.overlay}
            onMouseDown={handleBackdropClick}>
            <section
                ref={dialogRef}
                tabIndex={-1}
                className={styles.dialog}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}>
                <div className={styles.header}>
                    <h2
                        id={titleId}
                        className={styles.title}>
                        {title}
                    </h2>

                    <button
                        type="button"
                        className={styles.closeButton}
                        onClick={onCancel}
                        disabled={isLoading}
                        aria-label="Close dialog">
                        ×
                    </button>
                </div>

                <p
                    id={descriptionId}
                    className={styles.description}>
                    {description}
                </p>

                {error && (
                    <p
                        className={styles.error}
                        role="alert">
                        {error}
                    </p>
                )}

                <div className={styles.actions}>
                    <button
                        ref={cancelButtonRef}
                        type="button"
                        className={styles.cancelButton}
                        onClick={onCancel}
                        disabled={isLoading}>
                        {cancelText}
                    </button>

                    <button
                        type="button"
                        className={styles.confirmButton}
                        onClick={() => void onConfirm()}
                        disabled={isLoading}>
                        {isLoading ? "Deleting..." : confirmText}
                    </button>
                </div>
            </section>
        </div>,
        document.body,
    );
}
