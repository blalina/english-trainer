import { useState, useRef } from "react";
import type { KeyboardEvent } from "react";

import type { WordInput } from "../../types/word";
import styles from "./WordForm.module.css";

type WordFormProps = {
    onAdd: (data: WordInput) => Promise<void>;
    busy?: boolean;
};

export function WordForm({ onAdd, busy = false }: WordFormProps) {
    const [word, setWord] = useState("");
    const [translation, setTranslation] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const submittingRef = useRef(false);

    async function handleAdd() {
        if (busy || submittingRef.current) {
            return;
        }

        const trimmedWord = word.trim();
        const trimmedTranslation = translation.trim();

        if (!trimmedWord || !trimmedTranslation) {
            setError("Заполни оба поля");
            return;
        }

        submittingRef.current = true;
        setSubmitting(true);
        setError("");

        try {
            await onAdd({
                word: trimmedWord,
                translation: trimmedTranslation,
            });

            setWord("");
            setTranslation("");
            setError("");
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Не удалось добавить слово",
            );
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter") {
            event.preventDefault();
            void handleAdd();
        }
    }

    const isDisabled = busy || submitting;

    return (
        <tr className={styles.formRow}>
            <td className={styles.actionCell}>
                <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => void handleAdd()}
                    disabled={isDisabled}
                    aria-label="Добавить слово"
                    title="Добавить слово">
                    +
                </button>
            </td>

            <td>
                <input
                    className={styles.formInput}
                    value={word}
                    onChange={(event) => {
                        setWord(event.target.value);
                        setError("");
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="English word"
                    aria-label="English word"
                    disabled={isDisabled}
                />
            </td>

            <td>
                <input
                    className={styles.formInput}
                    value={translation}
                    onChange={(event) => {
                        setTranslation(event.target.value);
                        setError("");
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Перевод"
                    aria-label="Перевод"
                    disabled={isDisabled}
                />

                {error && (
                    <span
                        className={styles.formError}
                        role="alert">
                        {error}
                    </span>
                )}
            </td>

            <td />
            <td />
            <td />
        </tr>
    );
}
