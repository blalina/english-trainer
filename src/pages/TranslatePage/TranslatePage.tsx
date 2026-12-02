import { useEffect, useState } from "react";

import { TrainerLayout } from "../../components/TrainerLayout/TrainerLayout";
import {
    getTranslateSession,
    saveLearningAttempt,
} from "../../services/learningService";

import type { WordProgress } from "../../types/learning";

import styles from "./TranslatePage.module.css";

function normalizeAnswer(value: string): string {
    return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function TranslatePage() {
    const [words, setWords] = useState<WordProgress[]>([]);
    const [totalWords, setTotalWords] = useState(0);
    const [currentIndex, setCurrentIndex] = useState(0);

    const [answer, setAnswer] = useState("");
    const [isAnswered, setIsAnswered] = useState(false);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [hasSavedAttempt, setHasSavedAttempt] = useState(false);

    const [loadError, setLoadError] = useState("");
    const [saveError, setSaveError] = useState("");

    // Первоначальная загрузка сессии
    useEffect(() => {
        let isActive = true;

        async function loadInitialSession() {
            try {
                const session = await getTranslateSession();

                if (!isActive) {
                    return;
                }

                setWords(session.words);
                setTotalWords(session.totalWords);
                setCurrentIndex(0);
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

    const currentWord = words[currentIndex];

    // Сохранение результата
    async function handleSaveAttempt(wordId: number, correct: boolean) {
        if (isSaving) {
            return;
        }

        setIsSaving(true);
        setSaveError("");

        try {
            await saveLearningAttempt({
                wordId,
                trainer: "translate",
                isCorrect: correct,
            });

            setHasSavedAttempt(true);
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

    // Проверка ответа
    async function handleCheck() {
        if (!currentWord || isAnswered || !normalizeAnswer(answer)) {
            return;
        }

        const correct =
            normalizeAnswer(answer) === normalizeAnswer(currentWord.word);

        setIsAnswered(true);
        setIsCorrect(correct);

        await handleSaveAttempt(currentWord.word_id, correct);
    }

    // Повторная попытка сохранения после ошибки
    async function handleRetrySave() {
        if (!currentWord || isCorrect === null || hasSavedAttempt || isSaving) {
            return;
        }

        await handleSaveAttempt(currentWord.word_id, isCorrect);
    }

    // Переход к следующему слову
    function handleNext() {
        if (!hasSavedAttempt) {
            return;
        }

        setCurrentIndex((index) => index + 1);
        setAnswer("");
        setIsAnswered(false);
        setIsCorrect(null);
        setHasSavedAttempt(false);
        setSaveError("");
    }

    // Повторная загрузка сессии
    async function handleRestart() {
        setIsLoading(true);
        setLoadError("");
        setSaveError("");

        setAnswer("");
        setIsAnswered(false);
        setIsCorrect(null);
        setHasSavedAttempt(false);

        try {
            const session = await getTranslateSession();

            setWords(session.words);
            setTotalWords(session.totalWords);
            setCurrentIndex(0);
        } catch (error) {
            setLoadError(
                error instanceof Error
                    ? error.message
                    : "Не удалось загрузить слова.",
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <TrainerLayout
            title="Translate"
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
                    <p>Add some words before starting Translate.</p>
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
                        Word {currentIndex + 1} of {words.length}
                    </p>

                    <div className={styles.question}>
                        <span className={styles.questionLabel}>
                            Translate into English
                        </span>

                        <h2 className={styles.translation}>
                            {currentWord.translation}
                        </h2>
                    </div>

                    <form
                        className={styles.answerForm}
                        onSubmit={(event) => {
                            event.preventDefault();
                            void handleCheck();
                        }}>
                        <label
                            className={styles.inputLabel}
                            htmlFor="translate-answer">
                            Your answer
                        </label>

                        <input
                            id="translate-answer"
                            className={styles.answerInput}
                            type="text"
                            value={answer}
                            onChange={(event) => setAnswer(event.target.value)}
                            placeholder="Type in English..."
                            autoComplete="off"
                            autoCapitalize="none"
                            disabled={isAnswered}
                        />

                        {!isAnswered && (
                            <button
                                type="submit"
                                className={styles.primaryButton}
                                disabled={!normalizeAnswer(answer) || isSaving}>
                                Check
                            </button>
                        )}
                    </form>

                    {isAnswered && (
                        <div
                            className={styles.result}
                            aria-live="polite">
                            <div
                                className={
                                    isCorrect
                                        ? styles.correctResult
                                        : styles.incorrectResult
                                }>
                                <h3>{isCorrect ? "Correct!" : "Incorrect"}</h3>
                            </div>

                            <div className={styles.answerDetails}>
                                <p>
                                    <span>Your answer:</span>
                                    <strong>{answer.trim()}</strong>
                                </p>

                                <p>
                                    <span>Correct answer:</span>
                                    <strong>{currentWord.word}</strong>
                                </p>

                                {currentWord.pronunciation && (
                                    <p>
                                        <span>Pronunciation:</span>
                                        <strong>
                                            {currentWord.pronunciation}
                                        </strong>
                                    </p>
                                )}

                                {currentWord.part_of_speech && (
                                    <p>
                                        <span>Part of speech:</span>
                                        <strong>
                                            {currentWord.part_of_speech}
                                        </strong>
                                    </p>
                                )}
                            </div>

                            {saveError && (
                                <div>
                                    <p
                                        className={styles.error}
                                        role="alert">
                                        {saveError}
                                    </p>

                                    <button
                                        type="button"
                                        className={styles.secondaryButton}
                                        onClick={() => void handleRetrySave()}
                                        disabled={isSaving}>
                                        {isSaving
                                            ? "Saving..."
                                            : "Try saving again"}
                                    </button>
                                </div>
                            )}

                            {hasSavedAttempt && (
                                <button
                                    type="button"
                                    className={styles.primaryButton}
                                    onClick={handleNext}>
                                    Next
                                </button>
                            )}

                            {isSaving && (
                                <p className={styles.message}>
                                    Saving result...
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}
        </TrainerLayout>
    );
}
