import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { TrainerLayout } from "../../components/TrainerLayout/TrainerLayout";
import { getGrammarTopic } from "../../services/grammarService";
import { GrammarTopicContent } from "../../components/Grammar/GrammarTopicContent";
import type { GrammarTopic } from "../../types/grammar";

import styles from "./GrammarTopicPage.module.css";

export function GrammarTopicPage() {
    const { id } = useParams<{ id: string }>();

    const [topic, setTopic] = useState<GrammarTopic | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isActive = true;

        async function loadTopic() {
            const topicId = Number(id);

            if (!id || !Number.isInteger(topicId) || topicId <= 0) {
                setError("Invalid grammar topic ID.");
                setIsLoading(false);
                return;
            }

            try {
                const result = await getGrammarTopic(topicId);

                if (isActive) {
                    setTopic(result);
                    setError(null);
                }
            } catch (error) {
                if (isActive) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load grammar topic.",
                    );
                }
            } finally {
                if (isActive) {
                    setIsLoading(false);
                }
            }
        }

        void loadTopic();

        return () => {
            isActive = false;
        };
    }, [id]);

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

    if (error || !topic) {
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
            <article className={styles.lesson}>
                <header className={styles.lessonHeader}>
                    <span className={styles.level}>{topic.level}</span>

                    {topic.description && (
                        <p className={styles.description}>
                            {topic.description}
                        </p>
                    )}
                </header>

                <GrammarTopicContent blocks={topic.content} />
            </article>
        </TrainerLayout>
    );
}
