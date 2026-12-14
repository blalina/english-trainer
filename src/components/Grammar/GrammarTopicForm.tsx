import { useState } from "react";
import type { SubmitEvent } from "react";

import { GrammarContentEditor } from "./GrammarContentEditor";
import { GRAMMAR_LEVELS } from "../../types/grammar";

import type {
    GrammarContentBlock,
    GrammarLevel,
    GrammarTopicInput,
} from "../../types/grammar";

import styles from "./GrammarTopicForm.module.css";

type GrammarTopicFormProps = {
    isSaving: boolean;
    onSubmit: (input: GrammarTopicInput) => Promise<boolean>;
    onCancel: () => void;
    initialValues?: GrammarTopicInput;
    mode?: "create" | "edit";
};

export function GrammarTopicForm({
    isSaving,
    onSubmit,
    onCancel,
    initialValues,
    mode = "create",
}: GrammarTopicFormProps) {
    const [title, setTitle] = useState(initialValues?.title ?? "");
    const [level, setLevel] = useState<GrammarLevel>(
        initialValues?.level ?? "B2",
    );
    const [description, setDescription] = useState(
        initialValues?.description ?? "",
    );
    const [content, setContent] = useState<GrammarContentBlock[]>(
        initialValues?.content ?? [],
    );

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        const input: GrammarTopicInput = {
            title: title.trim(),
            level,
            description: description.trim() || null,
            content,
        };

        await onSubmit(input);
    }

    const isEditing = mode === "edit";

    return (
        <form
            className={styles.form}
            onSubmit={handleSubmit}>
            <div className={styles.formHeader}>
                <h2>
                    {isEditing ? "Edit grammar topic" : "New grammar topic"}
                </h2>

                <p>
                    {isEditing
                        ? "Update your topic and lesson content."
                        : "Add a topic and build your lesson content."}
                </p>
            </div>

            <div className={styles.field}>
                <label htmlFor="grammar-title">Topic title</label>

                <input
                    id="grammar-title"
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="e.g. Present Perfect"
                    maxLength={150}
                    required
                />
            </div>

            <div className={styles.field}>
                <label htmlFor="grammar-level">English level</label>

                <select
                    id="grammar-level"
                    value={level}
                    onChange={(event) =>
                        setLevel(event.target.value as GrammarLevel)
                    }>
                    {GRAMMAR_LEVELS.map((item) => (
                        <option
                            key={item}
                            value={item}>
                            {item}
                        </option>
                    ))}
                </select>
            </div>

            <div className={styles.field}>
                <label htmlFor="grammar-description">
                    Short description
                    <span>Optional</span>
                </label>

                <textarea
                    id="grammar-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="What does this topic cover?"
                    rows={3}
                    maxLength={500}
                />
            </div>

            <GrammarContentEditor
                blocks={content}
                onChange={setContent}
            />

            <div className={styles.actions}>
                <button
                    type="submit"
                    disabled={isSaving || !title.trim()}>
                    {isSaving
                        ? "Saving..."
                        : isEditing
                          ? "Save changes"
                          : "Save topic"}
                </button>

                <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={onCancel}
                    disabled={isSaving}>
                    Cancel
                </button>
            </div>
        </form>
    );
}
