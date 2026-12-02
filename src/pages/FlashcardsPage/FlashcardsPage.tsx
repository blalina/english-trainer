import { useCallback, useEffect, useState } from "react";

import { TrainerLayout } from "../../components/TrainerLayout/TrainerLayout";
import {
    getFlashcardsSession,
    saveLearningAttempt,
} from "../../services/learningService";

import type { WordProgress } from "../../types/learning";

import styles from "./FlashcardsPage.module.css";

export function FlashcardsPage() {
    const [words, setWords] = useState<WordProgress[]>([]);
    const [totalWords, setTotalWords] = useState(0);
    const [currentIndex, setCurrentIndex] = useState(0);

    const [isRevealed, setIsRevealed] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const [loadError, setLoadError] = useState("");
    const [saveError, setSaveError] = useState("");

    // Первоначальная загрузка сессии
    useEffect(() => {
        let isActive = true;

        async function loadInitialSession() {
            try {
                const session = await getFlashcardsSession();

                if (!isActive) {
                    return;
                }

                setWords(session.words);
                setTotalWords(session.totalWords);
                setCurrentIndex(0);
                setIsRevealed(false);
            } catch (error) {
                if (isActive) {
                    setLoadError(
                        error instanceof Error
                            ? error.message
                            : "Не удалось загрузить слова.",
                    );
                }
            } finally {
                if (isActive) {
                    setIsLoading(false);
                }
            }
        }

        void loadInitialSession();

        return () => {
            isActive = false;
        };
    }, []);

    // Повторная загрузка сессии
    const handleRestart = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");
        setSaveError("");

        try {
            const session = await getFlashcardsSession();

            setWords(session.words);
            setTotalWords(session.totalWords);
            setCurrentIndex(0);
            setIsRevealed(false);
        } catch (error) {
            setLoadError(
                error instanceof Error
                    ? error.message
                    : "Не удалось загрузить слова.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    const currentWord = words[currentIndex];

    async function handleAnswer(isCorrect: boolean) {
        if (!currentWord || isSaving) {
            return;
        }

        setIsSaving(true);
        setSaveError("");

        try {
            await saveLearningAttempt({
                wordId: currentWord.word_id,
                trainer: "flashcards",
                isCorrect,
            });

            setCurrentIndex((index) => index + 1);
            setIsRevealed(false);
        } catch (error) {
            setSaveError(
                error instanceof Error
                    ? error.message
                    : "Не удалось сохранить результат.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <TrainerLayout
            title="Flashcards"
            currentStep={Math.min(currentIndex + 1, words.length)}
            totalSteps={words.length}>
            {isLoading && <p className={styles.message}>Loading words...</p>}

            {!isLoading && loadError && (
                <p
                    className={styles.error}
                    role="alert">
                    {loadError}
                </p>
            )}

            {!isLoading && !loadError && totalWords === 0 && (
                <div className={styles.message}>
                    <h2>Your dictionary is empty</h2>
                    <p>Add some words before starting Flashcards.</p>
                </div>
            )}

            {!isLoading &&
                !loadError &&
                totalWords > 0 &&
                words.length === 0 && (
                    <div className={styles.completion}>
                        <h2>You're all caught up!</h2>
                        <p>
                            There are no words due for review right now. Come
                            back later.
                        </p>

                        <button
                            type="button"
                            className={styles.primaryButton}
                            onClick={() => void handleRestart()}>
                            Check again
                        </button>
                    </div>
                )}

            {!isLoading &&
                !loadError &&
                words.length > 0 &&
                currentIndex >= words.length && (
                    <div className={styles.completion}>
                        <h2>Training completed!</h2>

                        <p>You have reviewed all {words.length} words.</p>

                        <button
                            type="button"
                            className={styles.primaryButton}
                            onClick={() => void handleRestart()}>
                            Start again
                        </button>
                    </div>
                )}

            {!isLoading && !loadError && currentWord && (
                <div className={styles.session}>
                    <p className={styles.counter}>
                        Card {currentIndex + 1} of {words.length}
                    </p>

                    <button
                        type="button"
                        className={styles.card}
                        onClick={() => setIsRevealed(true)}
                        aria-label={
                            isRevealed
                                ? "Translation revealed"
                                : "Reveal translation"
                        }>
                        <span className={styles.word}>{currentWord.word}</span>

                        {isRevealed ? (
                            <span className={styles.translation}>
                                {currentWord.translation}
                            </span>
                        ) : (
                            <span className={styles.hint}>
                                Click to reveal the translation
                            </span>
                        )}
                    </button>

                    {saveError && (
                        <p
                            className={styles.error}
                            role="alert">
                            {saveError}
                        </p>
                    )}

                    {isRevealed && (
                        <div className={styles.actions}>
                            <button
                                type="button"
                                className={styles.secondaryButton}
                                onClick={() => void handleAnswer(false)}
                                disabled={isSaving}>
                                I didn't know
                            </button>

                            <button
                                type="button"
                                className={styles.primaryButton}
                                onClick={() => void handleAnswer(true)}
                                disabled={isSaving}>
                                I knew it
                            </button>
                        </div>
                    )}
                </div>
            )}
        </TrainerLayout>
    );
}
