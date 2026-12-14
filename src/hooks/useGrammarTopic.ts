import { useCallback, useEffect, useState } from "react";

import {
    getGrammarTopic,
    updateGrammarTopic,
    removeGrammarTopic,
} from "../services/grammarService";

import type { GrammarTopic, GrammarTopicInput } from "../types/grammar";

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "Something went wrong. Please try again.";
}

export function useGrammarTopic(topicId: number | null) {
    const [topic, setTopic] = useState<GrammarTopic | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isActive = true;

        Promise.resolve().then(async () => {
            if (!isActive) return;

            setTopic(null);
            setIsLoading(true);
            setError(null);

            if (
                topicId === null ||
                !Number.isInteger(topicId) ||
                topicId <= 0
            ) {
                setError("Invalid grammar topic ID.");
                setIsLoading(false);
                return;
            }

            try {
                const result = await getGrammarTopic(topicId);

                if (isActive) {
                    setTopic(result);
                }
            } catch (error) {
                if (isActive) {
                    setError(getErrorMessage(error));
                }
            } finally {
                if (isActive) {
                    setIsLoading(false);
                }
            }
        });

        return () => {
            isActive = false;
        };
    }, [topicId]);

    const saveTopic = useCallback(
        async (input: GrammarTopicInput): Promise<boolean> => {
            if (topicId === null) return false;

            setIsSaving(true);
            setError(null);

            try {
                const updatedTopic = await updateGrammarTopic(topicId, input);

                setTopic(updatedTopic);
                return true;
            } catch (error) {
                setError(getErrorMessage(error));
                return false;
            } finally {
                setIsSaving(false);
            }
        },
        [topicId],
    );

    const deleteTopic = useCallback(async (): Promise<boolean> => {
        if (topicId === null) return false;

        setIsDeleting(true);
        setError(null);

        try {
            await removeGrammarTopic(topicId);
            return true;
        } catch (error) {
            setError(getErrorMessage(error));
            return false;
        } finally {
            setIsDeleting(false);
        }
    }, [topicId]);

    return {
        topic,
        isLoading,
        isSaving,
        isDeleting,
        error,
        saveTopic,
        deleteTopic,
    };
}
