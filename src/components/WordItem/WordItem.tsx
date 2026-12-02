import { useState, useRef } from "react";
import type { KeyboardEvent } from "react";
import type { Word, WordUpdate } from "../../types/word";
import styles from "./WordItem.module.css";

type WordItemProps = {
    word: Word;
    onUpdate: (id: number, data: WordUpdate) => Promise<void>;
    onDelete: (id: number) => void;
};

type EditableCellProps = {
    value: string;
    placeholder?: string;
    allowEmpty?: boolean;
    onSave: (value: string) => Promise<void>;
};

function EditableCell({
    value,
    placeholder = "",
    allowEmpty = false,
    onSave,
}: EditableCellProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    const [error, setError] = useState("");

    const cancelRef = useRef(false);

    function startEditing() {
        setDraft(value);
        setError("");
        setIsEditing(true);
    }

    async function handleSave() {
        if (cancelRef.current) {
            cancelRef.current = false;
            return;
        }

        const trimmedValue = draft.trim();

        if (trimmedValue === value) {
            setIsEditing(false);
            setError("");
            return;
        }

        if (!trimmedValue && !allowEmpty) {
            setError("Поле не может быть пустым");
            setDraft(value);
            setIsEditing(false);
            return;
        }

        try {
            await onSave(trimmedValue);
            setError("");
            setIsEditing(false);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Не удалось сохранить изменения",
            );
            setIsEditing(false);
        }
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
        }

        if (event.key === "Escape") {
            cancelRef.current = true;
            setDraft(value);
            setError("");
            setIsEditing(false);
        }
    }

    return (
        <div className={styles.cellContainer}>
            {isEditing ? (
                <input
                    autoFocus
                    className={styles.editInput}
                    value={draft}
                    onChange={(event) => {
                        setDraft(event.target.value);
                        setError("");
                    }}
                    onBlur={() => void handleSave()}
                    onKeyDown={handleKeyDown}
                />
            ) : (
                <button
                    type="button"
                    className={styles.cellValue}
                    onClick={startEditing}
                    title="Нажми, чтобы редактировать">
                    {value || (
                        <span className={styles.placeholder}>
                            {placeholder}
                        </span>
                    )}
                </button>
            )}

            {error && (
                <span
                    className={styles.cellError}
                    role="alert">
                    {error}
                </span>
            )}
        </div>
    );
}

const PARTS_OF_SPEECH = [
    "noun",
    "verb",
    "adjective",
    "adverb",
    "preposition",
    "pronoun",
    "conjunction",
    "interjection",
    "determiner",
];

export function WordItem({ word, onUpdate, onDelete }: WordItemProps) {
    const isCustomPartOfSpeech =
        Boolean(word.part_of_speech) &&
        !PARTS_OF_SPEECH.includes(word.part_of_speech!);

    const [isOtherSelected, setIsOtherSelected] =
        useState(isCustomPartOfSpeech);

    const [customPartOfSpeech, setCustomPartOfSpeech] = useState(
        isCustomPartOfSpeech ? (word.part_of_speech ?? "") : "",
    );

    const [partOfSpeechError, setPartOfSpeechError] = useState("");

    const customPartOfSpeechRef = useRef<HTMLInputElement>(null);

    async function handleCustomPartOfSpeechSave() {
        const trimmedValue = customPartOfSpeech.trim();

        if (!trimmedValue) {
            setPartOfSpeechError("");
            return;
        }

        if (trimmedValue === word.part_of_speech) {
            setPartOfSpeechError("");
            return;
        }

        try {
            await onUpdate(word.id, {
                part_of_speech: trimmedValue,
            });

            setPartOfSpeechError("");
        } catch (error) {
            setPartOfSpeechError(
                error instanceof Error
                    ? error.message
                    : "Не удалось сохранить часть речи",
            );
        }
    }

    function handlePartOfSpeechChange(value: string) {
        setPartOfSpeechError("");

        if (value === "other") {
            setIsOtherSelected(true);

            setCustomPartOfSpeech(
                isCustomPartOfSpeech ? (word.part_of_speech ?? "") : "",
            );

            requestAnimationFrame(() => {
                customPartOfSpeechRef.current?.focus();
            });

            return;
        }

        setIsOtherSelected(false);
        setCustomPartOfSpeech("");

        void onUpdate(word.id, {
            part_of_speech: value || null,
        }).catch((error: unknown) => {
            setPartOfSpeechError(
                error instanceof Error
                    ? error.message
                    : "Не удалось сохранить часть речи",
            );
        });
    }

    return (
        <tr className={styles.wordRow}>
            <td className={styles.actionCell}>
                <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={() => onDelete(word.id)}
                    aria-label={`Удалить ${word.word}`}
                    title={`Удалить ${word.word}`}>
                    ×
                </button>
            </td>

            <td>
                <EditableCell
                    value={word.word}
                    onSave={async (value) => {
                        await onUpdate(word.id, {
                            word: value,
                        });
                    }}
                />
            </td>

            <td>
                <EditableCell
                    value={word.translation}
                    onSave={async (value) => {
                        await onUpdate(word.id, {
                            translation: value,
                        });
                    }}
                />
            </td>

            <td>
                <EditableCell
                    value={word.pronunciation ?? ""}
                    placeholder="—"
                    allowEmpty
                    onSave={async (value) => {
                        await onUpdate(word.id, {
                            pronunciation: value || null,
                        });
                    }}
                />
            </td>

            <td className={styles.audioCell}>—</td>

            <td>
                <div className={styles.partOfSpeechContainer}>
                    <select
                        className={styles.partOfSpeechSelect}
                        value={
                            isOtherSelected
                                ? "other"
                                : (word.part_of_speech ?? "")
                        }
                        onChange={(event) =>
                            handlePartOfSpeechChange(event.target.value)
                        }>
                        <option value="">—</option>

                        {PARTS_OF_SPEECH.map((part) => (
                            <option
                                key={part}
                                value={part}>
                                {part}
                            </option>
                        ))}

                        <option value="other">Other</option>
                    </select>

                    {isOtherSelected && (
                        <input
                            ref={customPartOfSpeechRef}
                            className={styles.customPartOfSpeechInput}
                            value={customPartOfSpeech}
                            onChange={(event) => {
                                setCustomPartOfSpeech(event.target.value);
                                setPartOfSpeechError("");
                            }}
                            onBlur={() => void handleCustomPartOfSpeechSave()}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    event.currentTarget.blur();
                                }

                                if (event.key === "Escape") {
                                    setCustomPartOfSpeech(
                                        word.part_of_speech ?? "",
                                    );
                                    event.currentTarget.blur();
                                }
                            }}
                            placeholder="Введите часть речи"
                        />
                    )}

                    {partOfSpeechError && (
                        <span
                            className={styles.cellError}
                            role="alert">
                            {partOfSpeechError}
                        </span>
                    )}
                </div>
            </td>
        </tr>
    );
}
