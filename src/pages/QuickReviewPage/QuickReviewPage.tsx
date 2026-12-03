import { useCallback, useEffect, useRef, useState } from "react";

import { TrainerLayout } from "../../components/TrainerLayout/TrainerLayout";
import {
    getQuickReviewSession,
    saveLearningAttempt,
} from "../../services/learningService";
import type {
    LearningAttemptInput,
    QuickReviewSession,
} from "../../types/learning";

import styles from "./QuickReviewPage.module.css";

const QUESTION_TIME = 10;
const STARTING_LIVES = 3;
const RESULT_DELAY = 2000;

export function QuickReviewPage() {
    const [session, setSession] = useState<QuickReviewSession | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [secondsLeft, setSecondsLeft] = useState(QUESTION_TIME);
    const [lives, setLives] = useState(STARTING_LIVES);
    const [correctCount, setCorrectCount] = useState(0);

    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
    const [hasSavedAttempt, setHasSavedAttempt] = useState(false);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isGameOver, setIsGameOver] = useState(false);

    const [loadError, setLoadError] = useState<string | null>(null);

    const answeredRef = useRef(false);
    const pendingAttemptRef = useRef<LearningAttemptInput | null>(null);

    const questions = session?.questions ?? [];
    const currentQuestion = questions[currentIndex];

    // Первоначальная загрузка сессии.
    useEffect(() => {
        let isActive = true;

        async function initializeSession() {
            try {
                const result = await getQuickReviewSession();

                if (!isActive) {
                    return;
                }

                setSession(result);
                setCurrentIndex(0);
                setSecondsLeft(QUESTION_TIME);
                setLives(STARTING_LIVES);
                setCorrectCount(0);

                setSelectedOption(null);
                setIsAnswered(false);
                setIsCorrect(null);
                setHasSavedAttempt(false);

                setIsGameOver(false);

                answeredRef.current = false;
                pendingAttemptRef.current = null;
            } catch (error) {
                if (isActive) {
                    setLoadError(
                        error instanceof Error
                            ? error.message
                            : "Не удалось загрузить вопросы.",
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
    }, []);

    // Повторная загрузка сессии по действию пользователя.
    const loadSession = useCallback(async () => {
        setIsLoading(true);
        setLoadError(null);

        try {
            const result = await getQuickReviewSession();

            setSession(result);
            setCurrentIndex(0);
            setSecondsLeft(QUESTION_TIME);
            setLives(STARTING_LIVES);
            setCorrectCount(0);

            setSelectedOption(null);
            setIsAnswered(false);
            setIsCorrect(null);
            setHasSavedAttempt(false);

            setIsGameOver(false);

            answeredRef.current = false;
            pendingAttemptRef.current = null;
        } catch (error) {
            setLoadError(
                error instanceof Error
                    ? error.message
                    : "Не удалось загрузить вопросы.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Сохранение результата попытки.
    const persistAttempt = useCallback(
        async (attempt: LearningAttemptInput) => {
            setIsSaving(true);

            try {
                await saveLearningAttempt(attempt);
                setHasSavedAttempt(true);
            } catch (error) {
                console.error("Не удалось сохранить ответ:", error);
            } finally {
                setIsSaving(false);
            }
        },
        [],
    );

    // Обработка ответа пользователя или окончания времени.
    const handleAnswer = useCallback(
        async (option: string | null) => {
            if (!currentQuestion || answeredRef.current) {
                return;
            }

            // Не допускаем повторной обработки ответа.
            answeredRef.current = true;

            const answerIsCorrect = option === currentQuestion.correctAnswer;

            setSelectedOption(option);
            setIsAnswered(true);
            setIsCorrect(answerIsCorrect);

            if (answerIsCorrect) {
                setCorrectCount((count) => count + 1);
            } else {
                setLives((currentLives) => Math.max(currentLives - 1, 0));
            }

            // ID создаётся один раз для этой попытки.
            const attempt: LearningAttemptInput = {
                wordId: currentQuestion.word_id,
                trainer: "quick-review",
                isCorrect: answerIsCorrect,
                requestId: crypto.randomUUID(),
            };

            pendingAttemptRef.current = attempt;

            await persistAttempt(attempt);
        },
        [currentQuestion, persistAttempt],
    );

    // Таймер текущего вопроса.
    useEffect(() => {
        if (
            !session ||
            isLoading ||
            isAnswered ||
            isGameOver ||
            currentIndex >= questions.length
        ) {
            return;
        }

        const timerId = window.setTimeout(() => {
            if (secondsLeft <= 1) {
                void handleAnswer(null);
                return;
            }

            setSecondsLeft((seconds) => seconds - 1);
        }, 1000);

        return () => {
            window.clearTimeout(timerId);
        };
    }, [
        session,
        isLoading,
        isAnswered,
        isGameOver,
        currentIndex,
        questions.length,
        secondsLeft,
        handleAnswer,
    ]);

    // Автоматический переход после успешного сохранения ответа.
    useEffect(() => {
        if (!isAnswered || !hasSavedAttempt) {
            return;
        }

        const timeoutId = window.setTimeout(() => {
            if (lives === 0) {
                setIsGameOver(true);
                return;
            }

            setCurrentIndex((index) => index + 1);
            setSecondsLeft(QUESTION_TIME);

            setSelectedOption(null);
            setIsAnswered(false);
            setIsCorrect(null);
            setHasSavedAttempt(false);

            answeredRef.current = false;
            pendingAttemptRef.current = null;
        }, RESULT_DELAY);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [isAnswered, hasSavedAttempt, lives]);

    // Состояние загрузки.
    if (isLoading) {
        return (
            <TrainerLayout title="Quick Review">
                <p className={styles.message}>Загружаем вопросы...</p>
            </TrainerLayout>
        );
    }

    // Ошибка загрузки.
    if (loadError) {
        return (
            <TrainerLayout title="Quick Review">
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
            <TrainerLayout title="Quick Review">
                <p className={styles.message}>Не удалось загрузить сессию.</p>
            </TrainerLayout>
        );
    }

    // Нет доступных вопросов.
    if (questions.length === 0) {
        const hasEligibleWords = session.totalWords > 0;

        return (
            <TrainerLayout title="Quick Review">
                <div className={styles.completion}>
                    <h2>
                        {hasEligibleWords
                            ? "Not enough options"
                            : "All caught up!"}
                    </h2>

                    <p>
                        {hasEligibleWords
                            ? "Для вопросов нужны три уникальных неправильных варианта. Сейчас в словаре недостаточно подходящих слов."
                            : "Сейчас нет слов, которые нужно повторить."}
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

    // Игра окончена после трёх ошибок.
    if (isGameOver) {
        return (
            <TrainerLayout title="Quick Review">
                <div className={styles.completion}>
                    <h2>GAME OVER</h2>

                    <p>
                        Правильных ответов: {correctCount} из {questions.length}
                    </p>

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

    // Все вопросы пройдены.
    if (currentIndex >= questions.length) {
        return (
            <TrainerLayout title="Quick Review">
                <div className={styles.completion}>
                    <h2>SESSION COMPLETED</h2>

                    <p>
                        Правильных ответов: {correctCount} из {questions.length}
                    </p>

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

    return (
        <TrainerLayout
            title="Quick Review"
            currentStep={currentIndex + 1}
            totalSteps={questions.length}>
            <section className={styles.session}>
                <div className={styles.statusBar}>
                    <p className={styles.counter}>
                        Question {currentIndex + 1} / {questions.length}
                    </p>

                    <p
                        className={styles.lives}
                        aria-label={`${lives} lives remaining`}>
                        <span>Lives:</span>

                        {Array.from({ length: STARTING_LIVES }, (_, index) => (
                            <span
                                key={index}
                                className={
                                    index < lives
                                        ? styles.heartActive
                                        : styles.heartLost
                                }>
                                ♥
                            </span>
                        ))}
                    </p>
                </div>

                <div className={styles.timerSection}>
                    <div className={styles.timerInfo}>
                        <span>Time left</span>
                        <strong>{secondsLeft}s</strong>
                    </div>

                    <div className={styles.timerTrack}>
                        <div
                            className={`${styles.timerBar} ${
                                secondsLeft <= 5 ? styles.timerWarning : ""
                            }`}
                            style={{
                                width: `${
                                    (secondsLeft / QUESTION_TIME) * 100
                                }%`,
                            }}
                        />
                    </div>
                </div>

                <div className={styles.question}>
                    <p className={styles.questionLabel}>
                        Choose the correct answer
                    </p>

                    <h2 className={styles.prompt}>{currentQuestion.prompt}</h2>
                </div>

                <div className={styles.options}>
                    {currentQuestion.options.map((option, index) => {
                        const isCorrectOption =
                            option === currentQuestion.correctAnswer;

                        const isSelectedOption = option === selectedOption;

                        let optionClass = styles.option;

                        if (isAnswered && isCorrectOption) {
                            optionClass = `${optionClass} ${styles.correctOption}`;
                        } else if (
                            isAnswered &&
                            isSelectedOption &&
                            !isCorrect
                        ) {
                            optionClass = `${optionClass} ${styles.incorrectOption}`;
                        }

                        return (
                            <button
                                key={`${index}-${option}`}
                                type="button"
                                className={optionClass}
                                onClick={() => void handleAnswer(option)}
                                disabled={isAnswered || isSaving}>
                                {option}
                            </button>
                        );
                    })}
                </div>
            </section>
        </TrainerLayout>
    );
}
