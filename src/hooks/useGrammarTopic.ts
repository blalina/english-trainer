import { useCallback, useEffect, useState } from "react";

import {
    getGrammarTopic,
    updateGrammarTopic,
    removeGrammarTopic,
} from "../services/grammarService";

import type { GrammarTopic, GrammarTopicUpdate } from "../types/grammar";

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "Something went wrong. Please try again.";
}

function isValidTopicId(topicId: number | null): topicId is number {
    return topicId !== null && Number.isInteger(topicId) && topicId > 0;
}

type FetchState = {
    topicId: number | null;
    topic: GrammarTopic | null;
    error: string | null;
};

type ActionErrorState = {
    topicId: number | null;
    error: string | null;
};

export function useGrammarTopic(topicId: number | null) {
    const [fetchState, setFetchState] = useState<FetchState>({
        topicId: null,
        topic: null,
        error: null,
    });

    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const [actionErrorState, setActionErrorState] = useState<ActionErrorState>({
        topicId: null,
        error: null,
    });

    const hasValidId = isValidTopicId(topicId);

    useEffect(() => {
        if (!hasValidId) return;

        let isActive = true;

        getGrammarTopic(topicId)
            .then((result) => {
                if (isActive) {
                    setFetchState({ topicId, topic: result, error: null });
                }
            })
            .catch((error: unknown) => {
                if (isActive) {
                    setFetchState({
                        topicId,
                        topic: null,
                        error: getErrorMessage(error),
                    });
                }
            });

        return () => {
            isActive = false;
        };
    }, [topicId, hasValidId]);

    const isCurrentTopic = fetchState.topicId === topicId;
    const isLoading = hasValidId && !isCurrentTopic;

    const topic = hasValidId && isCurrentTopic ? fetchState.topic : null;

    const actionError =
        actionErrorState.topicId === topicId ? actionErrorState.error : null;

    const error = !hasValidId
        ? "Invalid grammar topic ID."
        : (actionError ?? (isCurrentTopic ? fetchState.error : null));

    const saveTopic = useCallback(
        async (input: GrammarTopicUpdate): Promise<boolean> => {
            if (!isValidTopicId(topicId)) return false;

            setIsSaving(true);
            setActionErrorState({ topicId, error: null });

            try {
                const updatedTopic = await updateGrammarTopic(topicId, input);

                setFetchState({
                    topicId,
                    topic: updatedTopic,
                    error: null,
                });

                return true;
            } catch (error) {
                setActionErrorState({
                    topicId,
                    error: getErrorMessage(error),
                });

                return false;
            } finally {
                setIsSaving(false);
            }
        },
        [topicId],
    );

    const deleteTopic = useCallback(async (): Promise<boolean> => {
        if (!isValidTopicId(topicId)) return false;

        setIsDeleting(true);
        setActionErrorState({ topicId, error: null });

        try {
            await removeGrammarTopic(topicId);
            return true;
        } catch (error) {
            setActionErrorState({
                topicId,
                error: getErrorMessage(error),
            });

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
