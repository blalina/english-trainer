import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { TrainerLayout } from "../../components/TrainerLayout/TrainerLayout";
import { GrammarTopicContent } from "../../components/Grammar/GrammarTopicContent";
import { GrammarTopicForm } from "../../components/Grammar/GrammarTopicForm";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { useGrammarTopic } from "../../hooks/useGrammarTopic";

import type { GrammarTopicInput } from "../../types/grammar";

import styles from "./GrammarTopicPage.module.css";

export function GrammarTopicPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const topicId = id ? Number(id) : null;

    const {
        topic,
        isLoading,
        isSaving,
        isDeleting,
        error,
        saveTopic,
        deleteTopic,
    } = useGrammarTopic(topicId);

    const [isEditing, setIsEditing] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

    async function handleSave(input: GrammarTopicInput): Promise<boolean> {
        const isSaved = await saveTopic(input);

        if (isSaved) {
            setIsEditing(false);
        }

        return isSaved;
    }

    async function handleConfirmDelete() {
        const isDeleted = await deleteTopic();

        if (isDeleted) {
            setIsDeleteDialogOpen(false);
            navigate("/grammar");
        }
    }

    if (isLoading) {
        return (
            <TrainerLayout
                title="Grammar"
                backTo="/grammar"
                backLabel="← Grammar">
                <p className={styles.message}>Loading lesson...</p>
            </TrainerLayout>
        );
    }

    if (!topic) {
        return (
            <TrainerLayout
                title="Grammar"
                backTo="/grammar"
                backLabel="← Grammar">
                <div
                    className={styles.error}
                    role="alert">
                    {error ?? "Grammar topic not found."}
                </div>
            </TrainerLayout>
        );
    }

    return (
        <TrainerLayout
            title={topic.title}
            backTo="/grammar"
            backLabel="← Grammar">
            <section className={styles.page}>
                {error && !isDeleteDialogOpen && (
                    <div
                        className={styles.error}
                        role="alert">
                        {error}
                    </div>
                )}

                {isEditing ? (
                    <GrammarTopicForm
                        key={topic.id}
                        mode="edit"
                        initialValues={{
                            title: topic.title,
                            level: topic.level,
                            description: topic.description,
                            content: topic.content,
                        }}
                        isSaving={isSaving}
                        onSubmit={handleSave}
                        onCancel={() => setIsEditing(false)}
                    />
                ) : (
                    <>
                        <div className={styles.actions}>
                            <button
                                type="button"
                                className={styles.editButton}
                                onClick={() => setIsEditing(true)}>
                                Edit topic
                            </button>

                            <button
                                type="button"
                                className={styles.deleteButton}
                                onClick={() => setIsDeleteDialogOpen(true)}>
                                Delete topic
                            </button>
                        </div>

                        <article className={styles.lesson}>
                            <header className={styles.lessonHeader}>
                                <div className={styles.lessonMetadata}>
                                    <span className={styles.level}>
                                        {topic.level}
                                    </span>
                                    <span className={styles.lessonType}>
                                        Grammar lesson
                                    </span>
                                </div>

                                {topic.description && (
                                    <p className={styles.description}>
                                        {topic.description}
                                    </p>
                                )}
                            </header>

                            <GrammarTopicContent blocks={topic.content} />
                        </article>
                    </>
                )}
            </section>

            {isDeleteDialogOpen && (
                <ConfirmDialog
                    title="Delete grammar topic?"
                    description={`Are you sure you want to delete "${topic.title}"? This action cannot be undone.`}
                    confirmText="Delete topic"
                    isLoading={isDeleting}
                    error={error}
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setIsDeleteDialogOpen(false)}
                />
            )}
        </TrainerLayout>
    );
}
