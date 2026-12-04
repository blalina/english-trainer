import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";

import { TrainerLayout } from "../../components/TrainerLayout/TrainerLayout";
import {
    getWordBuilderSession,
    saveLearningAttempt,
} from "../../services/learningService";
import type {
    LearningAttemptInput,
    WordBuilderSession,
    WordBuilderToken,
} from "../../types/learning";

import styles from "./WordBuilderPage.module.css";

const RESULT_DELAY = 2000;

const CLOSING_PUNCTUATION = new Set([
    ".",
    ",",
    "!",
    "?",
    ";",
    ":",
    ")",
    "]",
    "}",
]);
const OPENING_PUNCTUATION = new Set(["(", "[", "{"]);

type TaskResult = "correct" | "revealed" | null;

function matchesCorrectAnswer(
    answerTokens: WordBuilderToken[],
    correctTokens: string[],
): boolean {
    return (
        answerTokens.length === correctTokens.length &&
        answerTokens.every(
            (token, index) =>
                token.text.toLowerCase() === correctTokens[index].toLowerCase(),
        )
    );
}

// Собираем фразу с правильными пробелами вокруг знаков препинания.
function formatTokens(tokens: string[]): string {
    return tokens.reduce((result, token, index) => {
        if (index === 0) {
            return token;
        }

        const previousToken = tokens[index - 1];

        if (
            CLOSING_PUNCTUATION.has(token) ||
            OPENING_PUNCTUATION.has(previousToken)
        ) {
            return `${result}${token}`;
        }

        return `${result} ${token}`;
    }, "");
}

export function WordBuilderPage() {
    const [session, setSession] = useState<WordBuilderSession | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);

    const [answerTokens, setAnswerTokens] = useState<WordBuilderToken[]>([]);
    const [result, setResult] = useState<TaskResult>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    const [correctCount, setCorrectCount] = useState(0);
    const [revealedCount, setRevealedCount] = useState(0);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isAttemptSaved, setIsAttemptSaved] = useState(false);

    const [loadError, setLoadError] = useState<string | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);

    const pendingAttemptRef = useRef<LearningAttemptInput | null>(null);

    const tasks = session?.tasks ?? [];
    const currentTask = tasks[currentIndex];

    const availableTokens = useMemo(
        () =>
            currentTask
                ? currentTask.availableTokens.filter(
                      (token) =>
                          !answerTokens.some(
                              (answerToken) => answerToken.id === token.id,
                          ),
                  )
                : [],
        [currentTask, answerTokens],
    );

    // Сброс состояния при загрузке новой сессии.
    const resetSession = useCallback((newSession: WordBuilderSession) => {
        setSession(newSession);
        setCurrentIndex(0);

        setAnswerTokens([]);
        setResult(null);
        setFeedback(null);

        setCorrectCount(0);
        setRevealedCount(0);

        setIsAttemptSaved(false);
        setSaveError(null);

        pendingAttemptRef.current = null;
    }, []);

    // Первоначальная загрузка сессии.
    useEffect(() => {
        let isActive = true;

        async function initializeSession() {
            try {
                const newSession = await getWordBuilderSession();

                if (isActive) {
                    resetSession(newSession);
                }
            } catch (error) {
                if (isActive) {
                    setLoadError(
                        error instanceof Error
                            ? error.message
                            : "Не удалось загрузить задания.",
                    );
                }
            } finally {
                if (isActive) {
                    setIsLoading(false);
                }
            }
        }

        void initializeSession();

        return () => {
            isActive = false;
        };
    }, [resetSession]);

    // Повторная загрузка сессии.
    const loadSession = useCallback(async () => {
        setIsLoading(true);
        setLoadError(null);

        try {
            const newSession = await getWordBuilderSession();
            resetSession(newSession);
        } catch (error) {
            setLoadError(
                error instanceof Error
                    ? error.message
                    : "Не удалось загрузить задания.",
            );
        } finally {
            setIsLoading(false);
        }
    }, [resetSession]);

    // Сохранение одной попытки для текущего задания.
    const persistAttempt = useCallback(
        async (isCorrect: boolean) => {
            if (!currentTask || isSaving) {
                return;
            }

            let attempt = pendingAttemptRef.current;

            // При повторной отправке после ошибки используем прежний requestId.
            if (!attempt) {
                attempt = {
                    wordId: currentTask.word_id,
                    trainer: "word-builder",
                    isCorrect,
                    requestId: crypto.randomUUID(),
                };

                pendingAttemptRef.current = attempt;

                if (isCorrect) {
                    setCorrectCount((count) => count + 1);
                } else {
                    setRevealedCount((count) => count + 1);
                }
            }

            setIsSaving(true);
            setSaveError(null);

            try {
                await saveLearningAttempt(attempt);
                setIsAttemptSaved(true);
            } catch (error) {
                setSaveError(
                    error instanceof Error
                        ? error.message
                        : "Не удалось сохранить результат.",
                );
            } finally {
                setIsSaving(false);
            }
        },
        [currentTask, isSaving],
    );

    // Добавление слова в ответ.
    const handleAddToken = useCallback(
        (token: WordBuilderToken) => {
            if (!currentTask || result !== null || isSaving) {
                return;
            }

            if (answerTokens.some((item) => item.id === token.id)) {
                return;
            }

            const nextAnswer = [...answerTokens, token];

            setAnswerTokens(nextAnswer);
            setFeedback(null);

            // Когда все элементы размещены, проверяем последовательность.
            if (nextAnswer.length === currentTask.correctTokens.length) {
                const isCorrect = matchesCorrectAnswer(
                    nextAnswer,
                    currentTask.correctTokens,
                );

                if (isCorrect) {
                    setResult("correct");
                    void persistAttempt(true);
                } else {
                    setFeedback(
                        "Не совсем. Попробуй изменить порядок слов или нажми Check.",
                    );
                }
            }
        },
        [currentTask, result, isSaving, answerTokens, persistAttempt],
    );

    // Удаление слова из собранного ответа.
    const handleRemoveToken = useCallback(
        (tokenId: string) => {
            if (result !== null || isSaving) {
                return;
            }

            setAnswerTokens((tokens) =>
                tokens.filter((token) => token.id !== tokenId),
            );

            setFeedback(null);
        },
        [result, isSaving],
    );

    // Подсказка сохраняет правильную начальную часть ответа,
    // убирает ошибочные элементы и добавляет следующий правильный.
    const handleHint = useCallback(() => {
        if (!currentTask || result !== null || isSaving) {
            return;
        }

        // Определяем длину правильно собранной части фразы с начала.
        let correctPrefixLength = 0;

        while (
            correctPrefixLength < answerTokens.length &&
            correctPrefixLength < currentTask.correctTokens.length &&
            answerTokens[correctPrefixLength].text.toLowerCase() ===
                currentTask.correctTokens[correctPrefixLength].toLowerCase()
        ) {
            correctPrefixLength++;
        }

        // Сохраняем только правильную начальную часть.
        const correctPrefix = answerTokens.slice(0, correctPrefixLength);

        // Если вся фраза уже собрана правильно, подсказка не нужна.
        if (correctPrefixLength >= currentTask.correctTokens.length) {
            return;
        }

        // Ищем следующий правильный элемент среди всех плиток задания.
        // Это позволяет использовать плитку, которая ранее стояла не на своём месте.
        const usedTokenIds = new Set(correctPrefix.map((token) => token.id));

        const expectedToken = currentTask.correctTokens[correctPrefixLength];

        const nextToken = currentTask.availableTokens.find(
            (token) =>
                token.text.toLowerCase() === expectedToken.toLowerCase() &&
                !usedTokenIds.has(token.id),
        );

        if (!nextToken) {
            setFeedback("Не удалось найти следующий элемент.");
            return;
        }

        const nextAnswer = [...correctPrefix, nextToken];

        setAnswerTokens(nextAnswer);
        setFeedback(null);

        // Если подсказка завершила фразу, сохраняем правильную попытку.
        if (nextAnswer.length === currentTask.correctTokens.length) {
            setResult("correct");
            void persistAttempt(true);
        }
    }, [currentTask, answerTokens, result, isSaving, persistAttempt]);

    // Кнопка Check показывает правильный ответ и сохраняет ошибочную попытку.
    const handleCheck = useCallback(() => {
        if (
            !currentTask ||
            answerTokens.length === 0 ||
            result !== null ||
            isSaving
        ) {
            return;
        }

        setResult("revealed");
        setFeedback(null);

        void persistAttempt(false);
    }, [currentTask, answerTokens.length, result, isSaving, persistAttempt]);

    // Переход к следующему заданию.
    const goToNextTask = useCallback(() => {
        setCurrentIndex((index) => index + 1);

        setAnswerTokens([]);
        setResult(null);
        setFeedback(null);

        setIsAttemptSaved(false);
        setSaveError(null);

        pendingAttemptRef.current = null;
    }, []);

    // После правильного ответа автоматически переходим через 2 секунды.
    useEffect(() => {
        if (result !== "correct" || !isAttemptSaved) {
            return;
        }

        const timeoutId = window.setTimeout(() => {
            goToNextTask();
        }, RESULT_DELAY);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [result, isAttemptSaved, goToNextTask]);

    // Повторная отправка результата, если сохранение завершилось ошибкой.
    const handleRetrySave = useCallback(() => {
        const pendingAttempt = pendingAttemptRef.current;

        if (pendingAttempt) {
            void persistAttempt(pendingAttempt.isCorrect);
        }
    }, [persistAttempt]);

    // Начало перетаскивания токена.
    function handleDragStart(
        event: DragEvent<HTMLButtonElement>,
        tokenId: string,
    ) {
        event.dataTransfer.setData("text/plain", tokenId);
        event.dataTransfer.effectAllowed = "move";
    }

    // Разрешаем перетаскивание над областью ответа.
    function handleDragOver(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
    }

    // Перетаскивание слова в область ответа.
    function handleDropToAnswer(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();

        const tokenId = event.dataTransfer.getData("text/plain");
        const token = availableTokens.find((item) => item.id === tokenId);

        if (token) {
            handleAddToken(token);
        }
    }

    // Перетаскивание слова обратно в доступные элементы.
    function handleDropToAvailable(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();

        const tokenId = event.dataTransfer.getData("text/plain");

        handleRemoveToken(tokenId);
    }

    // Загрузка.
    if (isLoading) {
        return (
            <TrainerLayout title="Word Builder">
                <p className={styles.message}>Загружаем задания...</p>
            </TrainerLayout>
        );
    }

    // Ошибка загрузки.
    if (loadError) {
        return (
            <TrainerLayout title="Word Builder">
                <div className={styles.completion}>
                    <p className={styles.error}>{loadError}</p>

                    <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={() => void loadSession()}>
                        Попробовать снова
                    </button>
                </div>
            </TrainerLayout>
        );
    }

    if (!session) {
        return (
            <TrainerLayout title="Word Builder">
                <p className={styles.message}>Не удалось загрузить сессию.</p>
            </TrainerLayout>
        );
    }

    // Нет подходящих выражений.
    if (tasks.length === 0) {
        return (
            <TrainerLayout title="Word Builder">
                <div className={styles.completion}>
                    <h2>No suitable expressions yet</h2>

                    <p>
                        Добавь и изучи больше фраз, чтобы начать тренировку Word
                        Builder.
                    </p>

                    <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={() => void loadSession()}>
                        Обновить
                    </button>
                </div>
            </TrainerLayout>
        );
    }

    // Сессия завершена.
    if (currentIndex >= tasks.length) {
        return (
            <TrainerLayout title="Word Builder">
                <div className={styles.completion}>
                    <h2>SESSION COMPLETED</h2>

                    <p>
                        Правильно собрано: {correctCount} из {tasks.length}
                    </p>

                    <p>Правильный ответ запрошен: {revealedCount}</p>

                    <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={() => void loadSession()}>
                        Try Again
                    </button>
                </div>
            </TrainerLayout>
        );
    }

    if (!currentTask) {
        return null;
    }

    return (
        <TrainerLayout
            title="Word Builder"
            progressLabel="Task"
            currentStep={currentIndex + 1}
            totalSteps={tasks.length}
            headerActions={
                <>
                    <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={handleHint}
                        disabled={result !== null || isSaving}>
                        Hint
                    </button>

                    <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={handleCheck}
                        disabled={
                            answerTokens.length === 0 ||
                            result !== null ||
                            isSaving
                        }>
                        Check
                    </button>
                </>
            }>
            <section className={styles.session}>
                <div className={styles.prompt}>
                    <p className={styles.promptLabel}>
                        Собери английское выражение
                    </p>

                    <h2>{currentTask.prompt}</h2>
                </div>

                <section className={styles.tokenSection}>
                    <h3>Your answer</h3>

                    <div
                        className={`${styles.answerArea} ${
                            result === "correct" ? styles.correctAnswer : ""
                        }`}
                        onDragOver={handleDragOver}
                        onDrop={handleDropToAnswer}>
                        {answerTokens.map((token) => (
                            <button
                                key={token.id}
                                type="button"
                                className={styles.answerToken}
                                onClick={() => handleRemoveToken(token.id)}
                                onDragStart={(event) =>
                                    handleDragStart(event, token.id)
                                }
                                draggable={result === null && !isSaving}
                                disabled={result !== null || isSaving}
                                aria-label={`Убрать ${token.text} из ответа`}>
                                {token.text}
                            </button>
                        ))}

                        {Array.from(
                            {
                                length: Math.max(
                                    currentTask.correctTokens.length -
                                        answerTokens.length,
                                    0,
                                ),
                            },
                            (_, index) => (
                                <div
                                    key={`empty-${index}`}
                                    className={styles.emptySlot}
                                    aria-hidden="true"
                                />
                            ),
                        )}
                    </div>
                </section>

                <section className={styles.tokenSection}>
                    <h3>Available words</h3>

                    <div
                        className={styles.availableArea}
                        onDragOver={handleDragOver}
                        onDrop={handleDropToAvailable}>
                        {availableTokens.map((token) => (
                            <button
                                key={token.id}
                                type="button"
                                className={styles.availableToken}
                                onClick={() => handleAddToken(token)}
                                onDragStart={(event) =>
                                    handleDragStart(event, token.id)
                                }
                                draggable={!isSaving}
                                disabled={result !== null || isSaving}>
                                {token.text}
                            </button>
                        ))}

                        {availableTokens.length === 0 && (
                            <p className={styles.emptyMessage}>
                                Все элементы размещены.
                            </p>
                        )}
                    </div>
                </section>

                {feedback && result === null && (
                    <p className={styles.feedback}>{feedback}</p>
                )}

                {result === "correct" && (
                    <div className={styles.successMessage}>Правильно!</div>
                )}

                {result === "revealed" && (
                    <div className={styles.resultSummary}>
                        <div className={styles.resultBlock}>
                            <h3>Your answer</h3>

                            <p>
                                {formatTokens(
                                    answerTokens.map((token) => token.text),
                                ) || "—"}
                            </p>
                        </div>

                        <div className={styles.resultBlock}>
                            <h3>Correct answer</h3>

                            <p>{formatTokens(currentTask.correctTokens)}</p>
                        </div>
                    </div>
                )}

                {saveError && (
                    <div className={styles.saveError}>
                        <p>{saveError}</p>

                        <button
                            type="button"
                            className={styles.primaryButton}
                            onClick={handleRetrySave}
                            disabled={isSaving}>
                            {isSaving ? "Сохраняем..." : "Повторить сохранение"}
                        </button>
                    </div>
                )}

                {result === "revealed" && (
                    <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={goToNextTask}
                        disabled={!isAttemptSaved || isSaving}>
                        Continue
                    </button>
                )}
            </section>
        </TrainerLayout>
    );
}
