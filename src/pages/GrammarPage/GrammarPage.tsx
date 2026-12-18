import { useState } from "react";

import { TrainerLayout } from "../../components/TrainerLayout/TrainerLayout";
import { GrammarTopicForm } from "../../components/Grammar/GrammarTopicForm";
import { GrammarTopicList } from "../../components/Grammar/GrammarTopicList";
import { useGrammarTopics } from "../../hooks/useGrammarTopics";

import styles from "./GrammarPage.module.css";

export function GrammarPage() {
    const [isFormOpen, setIsFormOpen] = useState(false);

    const { topics, isLoading, isSaving, error, loadTopics, addTopic } =
        useGrammarTopics();

    async function handleCreateTopic(
        input: Parameters<typeof addTopic>[0],
    ): Promise<boolean> {
        const isCreated = await addTopic(input);

        if (isCreated) {
            setIsFormOpen(false);
        }

        return isCreated;
    }

    return (
        <TrainerLayout
            title="Grammar"
            backTo="/"
            backLabel="← Home">
            <section className={styles.page}>
                <div className={styles.intro}>
                    <div>
                        <p className={styles.subtitle}>YOUR GRAMMAR LIBRARY</p>

                        <p className={styles.description}>
                            Create and organize your own grammar lessons.
                        </p>
                    </div>

                    {!isFormOpen && (
                        <button
                            type="button"
                            onClick={() => setIsFormOpen(true)}>
                            + Add topic
                        </button>
                    )}
                </div>

                {error && (
                    <div
                        className={styles.error}
                        role="alert">
                        <p>{error}</p>

                        <button
                            type="button"
                            className={styles.retryButton}
                            onClick={() => void loadTopics()}
                            disabled={isLoading}>
                            Try again
                        </button>
                    </div>
                )}

                {isFormOpen && (
                    <GrammarTopicForm
                        isSaving={isSaving}
                        onSubmit={handleCreateTopic}
                        onCancel={() => setIsFormOpen(false)}
                    />
                )}

                <div className={styles.sectionHeader}>
                    <h2>Topics</h2>

                    {!isLoading && <span>{topics.length}</span>}
                </div>

                {isLoading ? (
                    <p className={styles.loading}>Loading grammar topics...</p>
                ) : (
                    <GrammarTopicList topics={topics} />
                )}
            </section>
        </TrainerLayout>
    );
}
