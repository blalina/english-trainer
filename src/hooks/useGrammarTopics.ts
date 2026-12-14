import { useCallback, useEffect, useState } from "react";

import {
    createGrammarTopic,
    getGrammarTopics,
} from "../services/grammarService";

import type { GrammarTopic, GrammarTopicInput } from "../types/grammar";

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "Failed to load grammar topics.";
}

export function useGrammarTopics() {
    const [topics, setTopics] = useState<GrammarTopic[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Первоначальная загрузка тем
    useEffect(() => {
        let isActive = true;

        getGrammarTopics()
            .then((result) => {
                if (isActive) {
                    setTopics(result);
                    setError(null);
                }
            })
            .catch((error: unknown) => {
                if (isActive) {
                    setError(getErrorMessage(error));
                }
            })
            .finally(() => {
                if (isActive) {
                    setIsLoading(false);
                }
            });

        return () => {
            isActive = false;
        };
    }, []);

    // Повторная загрузка тем
    const loadTopics = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await getGrammarTopics();
            setTopics(result);
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Создание темы
    const addTopic = useCallback(
        async (input: GrammarTopicInput): Promise<boolean> => {
            setIsSaving(true);
            setError(null);

            try {
                const createdTopic = await createGrammarTopic(input);

                setTopics((currentTopics) => [createdTopic, ...currentTopics]);

                return true;
            } catch (error) {
                setError(getErrorMessage(error));
                return false;
            } finally {
                setIsSaving(false);
            }
        },
        [],
    );

    return {
        topics,
        isLoading,
        isSaving,
        error,
        loadTopics,
        addTopic,
    };
}
