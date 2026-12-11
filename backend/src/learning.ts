import { Router } from "express";
import db from "./database.js";

const router = Router();

// Разрешённые тренажёры
const TRAINERS = [
    "flashcards",
    "translate",
    "quick-review",
    "word-builder",
] as const;

type Trainer = (typeof TRAINERS)[number];

type ProgressRow = {
    word_id: number;
    status: "New" | "Learning" | "Review" | "Mastered";
    total_attempts: number;
    correct_answers: number;
    incorrect_answers: number;
    consecutive_correct: number;
    consecutive_incorrect: number;
    last_practiced: string | null;
    last_result: number | null;
    last_trainer: string | null;
    next_review_at: string | null;
    mastered_interval_index: number;
    flashcards_repeat_pending: number;
};

type PracticeWordRow = {
    word_id: number;
    word: string;
    translation: string;
    pronunciation: string | null;
    audio_path: string | null;
    part_of_speech: string | null;
    status: "Learning" | "Review" | "Mastered";
    total_attempts: number;
    correct_answers: number;
    incorrect_answers: number;
    consecutive_correct: number;
    consecutive_incorrect: number;
    last_practiced: string | null;
    last_result: number | null;
    last_trainer: string | null;
    next_review_at: string | null;
    mastered_interval_index: number;
};

type DictionaryAnswerRow = {
    word_id: number;
    word: string;
    translation: string;
};

type QuickReviewQuestion = {
    word_id: number;
    direction: "english-to-russian" | "russian-to-english";
    prompt: string;
    correctAnswer: string;
    options: string[];
};

type WordBuilderToken = {
    id: string;
    text: string;
};

type WordBuilderTask = {
    word_id: number;
    prompt: string;
    correctTokens: string[];
    availableTokens: WordBuilderToken[];
};

// Интервалы повторения для Mastered
// Индексы: 0 = 7 дней, 1 = 14 дней и т.д.
const MASTERED_INTERVALS = [7, 14, 21, 30, 45, 60] as const;

// Ограничения одной учебной сессии
const MAX_SESSION_WORDS = 20;
const MAX_NEW_WORDS = 5;
const MAX_QUICK_REVIEW_WORDS = 100;
const MAX_WORD_BUILDER_TASKS = 10;

// Перемешать массив
function shuffleArray<T>(items: T[]): T[] {
    const shuffled = [...items];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
}

// Получить сессию Flashcards.
//
// Сначала выбираем слова, ожидающие обязательного повтора.
// Затем добавляем не более 5 новых слов, если в сессии осталось свободное место.
//
// Learning, Review и Mastered без флага повтора в Flashcards не включаются.
function getLearningSession() {
    const repeatWords = db
        .prepare(
            `
            SELECT
                w.id AS word_id,
                w.word,
                w.translation,
                w.pronunciation,
                w.audio_path,
                w.part_of_speech,

                p.status,
                p.total_attempts,
                p.correct_answers,
                p.incorrect_answers,
                p.consecutive_correct,
                p.consecutive_incorrect,
                p.last_practiced,
                p.last_result,
                p.last_trainer,
                p.next_review_at,
                p.mastered_interval_index

            FROM words w
            JOIN word_progress p ON p.word_id = w.id

            WHERE p.flashcards_repeat_pending = 1

            ORDER BY RANDOM()

            LIMIT ?
        `,
        )
        .all(MAX_SESSION_WORDS);

    // Новые слова добавляются только на оставшиеся места.
    // При этом за одну сессию можно взять не более 5 новых слов.
    const remainingSlots = Math.max(0, MAX_SESSION_WORDS - repeatWords.length);

    const newWordsLimit = Math.min(MAX_NEW_WORDS, remainingSlots);

    const newWords = db
        .prepare(
            `
            SELECT
                w.id AS word_id,
                w.word,
                w.translation,
                w.pronunciation,
                w.audio_path,
                w.part_of_speech,

                p.status,
                p.total_attempts,
                p.correct_answers,
                p.incorrect_answers,
                p.consecutive_correct,
                p.consecutive_incorrect,
                p.last_practiced,
                p.last_result,
                p.last_trainer,
                p.next_review_at,
                p.mastered_interval_index

            FROM words w
            JOIN word_progress p ON p.word_id = w.id

            WHERE p.status = 'New'

            ORDER BY w.id ASC

            LIMIT ?
        `,
        )
        .all(newWordsLimit);

    const totalResult = db
        .prepare("SELECT COUNT(*) AS total FROM words")
        .get() as { total: number };

    return {
        words: [...repeatWords, ...newWords],
        totalWords: totalResult.total,
    };
}

// Получить слова для тренажёров повторения.
// New исключаются.
// Сначала идут слова с наступившим сроком повторения:
// Learning -> Review -> Mastered.
// Если задан лимит, оставшиеся места заполняются словами
// с будущей датой повторения — от давно практиковавшихся к недавно.
function getPracticeWords(limit: number | null): PracticeWordRow[] {
    const query = db.prepare(
        `
        SELECT
            w.id AS word_id,
            w.word,
            w.translation,
            w.pronunciation,
            w.audio_path,
            w.part_of_speech,

            p.status,
            p.total_attempts,
            p.correct_answers,
            p.incorrect_answers,
            p.consecutive_correct,
            p.consecutive_incorrect,
            p.last_practiced,
            p.last_result,
            p.last_trainer,
            p.next_review_at,
            p.mastered_interval_index

        FROM words w
        JOIN word_progress p ON p.word_id = w.id

        WHERE p.status IN ('Learning', 'Review', 'Mastered')

        ORDER BY
            CASE
                WHEN p.next_review_at IS NULL
                    OR p.next_review_at <= CURRENT_TIMESTAMP
                THEN 0
                ELSE 1
            END ASC,

            CASE
                WHEN p.next_review_at IS NULL
                    OR p.next_review_at <= CURRENT_TIMESTAMP
                THEN
                    CASE p.status
                        WHEN 'Learning' THEN 1
                        WHEN 'Review' THEN 2
                        WHEN 'Mastered' THEN 3
                    END
                ELSE 0
            END ASC,

            CASE
                WHEN p.next_review_at > CURRENT_TIMESTAMP
                THEN p.last_practiced
                ELSE NULL
            END ASC,

            w.id ASC

        ${limit === null ? "" : "LIMIT ?"}
    `,
    );

    const rows = limit === null ? query.all() : query.all(limit);

    return rows as PracticeWordRow[];
}

// Разбить английскую фразу на слова и знаки препинания.
// Апострофы и дефисы внутри слов сохраняются.
function tokenizePhrase(phrase: string): string[] {
    return (
        phrase.match(
            /[\p{L}\p{N}]+(?:['\u2019-][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu,
        ) ?? []
    );
}

// Проверить, является ли токен словом, а не знаком препинания.
function isWordToken(token: string): boolean {
    return /^[\p{L}\p{N}]+(?:['\u2019-][\p{L}\p{N}]+)*$/u.test(token);
}

// Получить сессию Word Builder
function getWordBuilderSession() {
    const studiedWords = getPracticeWords(null);

    // Оставляем только выражения минимум из трёх слов.
    // Знаки препинания в минимальное количество слов не входят.
    const eligibleExpressions = studiedWords
        .map((word) => ({
            ...word,
            tokens: tokenizePhrase(word.word),
        }))
        .filter((word) => word.tokens.filter(isWordToken).length >= 3)
        .slice(0, MAX_WORD_BUILDER_TASKS);

    const tasks: WordBuilderTask[] = eligibleExpressions.map((expression) => {
        const targetTokens = expression.tokens;

        // Пунктуация тоже занимает отдельную плитку.
        // Общее количество плиток до добавления отвлекающих слов — targetTokens.length.
        const distractorCount = Math.max(0, 5 - targetTokens.length);

        // Источник отвлекающих слов — другие изученные записи словаря.
        const distractorPool = studiedWords
            .filter((word) => word.word_id !== expression.word_id)
            .flatMap((word) => tokenizePhrase(word.word))
            .filter(isWordToken);

        // Если других изученных записей нет,
        // разрешаем использовать слова самого выражения.
        const availableDistractorPool =
            distractorPool.length > 0
                ? distractorPool
                : targetTokens.filter(isWordToken);

        // Выбираем с возвращением:
        // повторяющиеся отвлекающие слова разрешены.
        const distractors: string[] = [];

        for (let i = 0; i < distractorCount; i++) {
            if (availableDistractorPool.length === 0) {
                break;
            }

            const randomIndex = Math.floor(
                Math.random() * availableDistractorPool.length,
            );

            distractors.push(availableDistractorPool[randomIndex]);
        }

        const availableTokens: WordBuilderToken[] = [
            ...targetTokens.map((token, index) => ({
                id: `${expression.word_id}-target-${index}`,
                text: token,
            })),
            ...distractors.map((token, index) => ({
                id: `${expression.word_id}-distractor-${index}`,
                text: token,
            })),
        ];

        return {
            word_id: expression.word_id,
            prompt: expression.translation,
            correctTokens: targetTokens,
            availableTokens: shuffleArray(availableTokens),
        };
    });

    return {
        tasks: shuffleArray(tasks),
        totalTasks: tasks.length,
    };
}

// Получить подборку вопросов для Quick Review
function getQuickReviewSession() {
    // Получаем все подходящие изученные слова в порядке приоритета.
    // Ограничение в 100 применяется после формирования вопросов,
    // чтобы пропущенные слова не уменьшали размер сессии преждевременно.
    const eligibleWords = getPracticeWords(null);

    // Получаем весь словарь для формирования неправильных вариантов.
    const dictionaryWords = db
        .prepare(
            `
            SELECT
                id AS word_id,
                word,
                translation
            FROM words
        `,
        )
        .all() as DictionaryAnswerRow[];

    const questions: QuickReviewQuestion[] = [];

    for (const word of eligibleWords) {
        if (questions.length >= MAX_QUICK_REVIEW_WORDS) {
            break;
        }

        // Для каждого вопроса случайно выбираем направление.
        const direction =
            Math.random() < 0.5 ? "english-to-russian" : "russian-to-english";

        const prompt =
            direction === "english-to-russian" ? word.word : word.translation;

        const correctAnswer =
            direction === "english-to-russian" ? word.translation : word.word;

        if (!prompt.trim() || !correctAnswer.trim()) {
            continue;
        }

        const correctAnswerKey = correctAnswer.trim().toLowerCase();

        // Подбираем три уникальных неправильных ответа
        // из остальных слов словаря.
        const answerCandidates = dictionaryWords
            .filter((candidate) => candidate.word_id !== word.word_id)
            .map((candidate) =>
                direction === "english-to-russian"
                    ? candidate.translation
                    : candidate.word,
            )
            .filter((answer) => {
                const answerKey = answer.trim().toLowerCase();

                return answerKey.length > 0 && answerKey !== correctAnswerKey;
            });

        // Удаляем дубликаты ответов.
        const uniqueCandidates = [
            ...new Map(
                answerCandidates.map((answer) => [
                    answer.trim().toLowerCase(),
                    answer,
                ]),
            ).values(),
        ];

        // Если трёх уникальных неправильных вариантов нет,
        // пропускаем это слово и проверяем следующее.
        if (uniqueCandidates.length < 3) {
            continue;
        }

        const incorrectAnswers = shuffleArray(uniqueCandidates).slice(0, 3);

        const options = shuffleArray([correctAnswer, ...incorrectAnswers]);

        questions.push({
            word_id: word.word_id,
            direction,
            prompt,
            correctAnswer,
            options,
        });
    }

    return {
        questions,
        totalWords: questions.length,
    };
}

// Получить прогресс всех слов
router.get("/learning/progress", (_req, res) => {
    const progress = db
        .prepare(
            `
            SELECT
                w.id AS word_id,
                w.word,
                w.translation,
                w.pronunciation,
                w.part_of_speech,

                COALESCE(p.status, 'New') AS status,
                COALESCE(p.total_attempts, 0) AS total_attempts,
                COALESCE(p.correct_answers, 0) AS correct_answers,
                COALESCE(p.incorrect_answers, 0) AS incorrect_answers,
                COALESCE(p.consecutive_correct, 0) AS consecutive_correct,
                COALESCE(p.consecutive_incorrect, 0) AS consecutive_incorrect,

                p.last_practiced,
                p.last_result,
                p.last_trainer,
                p.next_review_at,
                COALESCE(p.mastered_interval_index, 0) AS mastered_interval_index

            FROM words w
            LEFT JOIN word_progress p ON p.word_id = w.id
            ORDER BY w.id DESC
        `,
        )
        .all();

    res.json(progress);
});

// Получить прогресс одного слова
router.get("/learning/progress/:wordId", (req, res) => {
    const wordId = Number(req.params.wordId);

    if (!Number.isInteger(wordId) || wordId <= 0) {
        res.status(400).json({
            error: "INVALID_WORD_ID",
            message: "Некорректный ID слова.",
        });
        return;
    }

    const progress = db
        .prepare(
            `
            SELECT
                w.id AS word_id,
                w.word,
                w.translation,
                COALESCE(p.status, 'New') AS status,
                COALESCE(p.total_attempts, 0) AS total_attempts,
                COALESCE(p.correct_answers, 0) AS correct_answers,
                COALESCE(p.incorrect_answers, 0) AS incorrect_answers,
                COALESCE(p.consecutive_correct, 0) AS consecutive_correct,
                COALESCE(p.consecutive_incorrect, 0) AS consecutive_incorrect,
                p.last_practiced,
                p.last_result,
                p.last_trainer,
                p.next_review_at,
                COALESCE(p.mastered_interval_index, 0) AS mastered_interval_index

            FROM words w
            LEFT JOIN word_progress p ON p.word_id = w.id
            WHERE w.id = ?
        `,
        )
        .get(wordId);

    if (!progress) {
        res.status(404).json({
            error: "WORD_NOT_FOUND",
            message: "Слово не найдено.",
        });
        return;
    }

    res.json(progress);
});

// Получить слова для текущей сессии Flashcards
router.get("/learning/flashcards/session", (_req, res) => {
    res.json(getLearningSession());
});

// Получить слова для текущей сессии Translate
router.get("/learning/translate/session", (_req, res) => {
    const totalResult = db
        .prepare("SELECT COUNT(*) AS total FROM words")
        .get() as { total: number };

    res.json({
        words: getPracticeWords(MAX_SESSION_WORDS),
        totalWords: totalResult.total,
    });
});

// Получить вопросы для текущей сессии Quick Review
router.get("/learning/quick-review/session", (_req, res) => {
    res.json(getQuickReviewSession());
});

// Получить задания для текущей сессии Word Builder
router.get("/learning/word-builder/session", (_req, res) => {
    res.json(getWordBuilderSession());
});

// Записать результат одной учебной попытки
router.post("/learning/attempts", (req, res) => {
    const body: unknown = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        res.status(400).json({
            error: "INVALID_REQUEST_BODY",
            message: "Ожидается объект с данными попытки.",
        });
        return;
    }

    const data = body as Record<string, unknown>;

    const wordId = Number(data.wordId);
    const trainer = data.trainer;
    const isCorrect = data.isCorrect;
    const requestId = data.requestId;

    if (!Number.isInteger(wordId) || wordId <= 0) {
        res.status(400).json({
            error: "INVALID_WORD_ID",
            message: "Некорректный ID слова.",
        });
        return;
    }

    if (typeof trainer !== "string" || !TRAINERS.includes(trainer as Trainer)) {
        res.status(400).json({
            error: "INVALID_TRAINER",
            message: "Неизвестный тип тренажёра.",
        });
        return;
    }

    if (typeof isCorrect !== "boolean") {
        res.status(400).json({
            error: "INVALID_RESULT",
            message: "Результат попытки должен быть true или false.",
        });
        return;
    }

    if (
        requestId !== undefined &&
        (typeof requestId !== "string" ||
            requestId.trim().length === 0 ||
            requestId.length > 128)
    ) {
        res.status(400).json({
            error: "INVALID_REQUEST_ID",
            message: "Некорректный ID запроса.",
        });
        return;
    }

    const wordExists = db
        .prepare("SELECT id FROM words WHERE id = ?")
        .get(wordId);

    if (!wordExists) {
        res.status(404).json({
            error: "WORD_NOT_FOUND",
            message: "Слово не найдено.",
        });
        return;
    }

    const saveAttempt = db.transaction(() => {
        // Сначала регистрируем попытку в истории.
        // Если request_id уже существует, новая запись не создаётся.
        const attemptResult = db
            .prepare(
                `
                INSERT INTO learning_attempts (
                    word_id,
                    trainer,
                    is_correct,
                    request_id
                )
                VALUES (?, ?, ?, ?)
                ON CONFLICT DO NOTHING
            `,
            )
            .run(wordId, trainer, isCorrect ? 1 : 0, requestId ?? null);

        // Если попытка уже существует, проверяем её данные.
        if (attemptResult.changes === 0) {
            const existingAttempt = db
                .prepare(
                    `
                    SELECT
                        id,
                        word_id,
                        trainer,
                        is_correct
                    FROM learning_attempts
                    WHERE request_id = ?
                `,
                )
                .get(requestId) as
                | {
                      id: number;
                      word_id: number;
                      trainer: string;
                      is_correct: number;
                  }
                | undefined;

            if (!existingAttempt) {
                throw new Error(
                    "Не удалось определить причину отклонения попытки.",
                );
            }

            // Один request_id нельзя использовать для разных попыток.
            const isSameAttempt =
                existingAttempt.word_id === wordId &&
                existingAttempt.trainer === trainer &&
                existingAttempt.is_correct === (isCorrect ? 1 : 0);

            if (!isSameAttempt) {
                return {
                    duplicate: true,
                    conflict: true,
                    attemptId: existingAttempt.id,
                    progress: null,
                };
            }

            // Возвращаем текущий прогресс, не изменяя его.
            const existingProgress = db
                .prepare(
                    `
                    SELECT *
                    FROM word_progress
                    WHERE word_id = ?
                `,
                )
                .get(wordId);

            return {
                duplicate: true,
                conflict: false,
                attemptId: existingAttempt.id,
                progress: existingProgress,
            };
        }

        // Создаём прогресс, если его ещё нет.
        db.prepare(
            `
            INSERT OR IGNORE INTO word_progress (word_id)
            VALUES (?)
        `,
        ).run(wordId);

        const current = db
            .prepare(
                `
                SELECT *
                FROM word_progress
                WHERE word_id = ?
            `,
            )
            .get(wordId) as ProgressRow;

        let status = current.status;

        let consecutiveCorrect = isCorrect
            ? current.consecutive_correct + 1
            : 0;

        let consecutiveIncorrect = isCorrect
            ? 0
            : current.consecutive_incorrect + 1;

        let nextReviewAt = current.next_review_at;
        let masteredIntervalIndex = current.mastered_interval_index;

        // Флаг обязательного повтора используется только Flashcards.
        // Остальные тренажёры его не меняют.
        let flashcardsRepeatPending = current.flashcards_repeat_pending;

        if (trainer === "flashcards") {
            flashcardsRepeatPending = isCorrect ? 0 : 1;
        }

        let enteredMastered = false;

        // New -> Learning
        if (status === "New") {
            status = "Learning";
        }

        // Learning -> Review: 3 правильных подряд
        if (status === "Learning" && consecutiveCorrect >= 3) {
            status = "Review";
            consecutiveCorrect = 0;
            consecutiveIncorrect = 0;
            nextReviewAt = null;
        }

        // Review -> Mastered: 5 правильных подряд
        else if (status === "Review" && consecutiveCorrect >= 5) {
            status = "Mastered";
            consecutiveCorrect = 0;
            consecutiveIncorrect = 0;

            masteredIntervalIndex = 0;
            enteredMastered = true;
        }

        // Review -> Learning: 2 ошибки подряд
        else if (status === "Review" && consecutiveIncorrect >= 2) {
            status = "Learning";
            consecutiveCorrect = 0;
            consecutiveIncorrect = 0;

            masteredIntervalIndex = 0;
            nextReviewAt = null;
        }

        // Mastered -> Learning: 3 ошибки подряд
        else if (status === "Mastered" && consecutiveIncorrect >= 3) {
            status = "Learning";
            consecutiveCorrect = 0;
            consecutiveIncorrect = 0;

            masteredIntervalIndex = 0;
            nextReviewAt = null;
        }

        let reviewModifier: string | null = null;

        if (status === "Review") {
            // Правильный ответ: 3 дня.
            // Первая ошибка: 1 день.
            reviewModifier = isCorrect ? "+3 days" : "+1 day";
        }

        if (status === "Mastered") {
            if (enteredMastered) {
                // Первое повторение после перехода в Mastered: 7 дней
                reviewModifier = `+${MASTERED_INTERVALS[0]} days`;
            } else if (!isCorrect) {
                // При первой ошибке возвращаемся на один интервал назад.
                // Повторные ошибки в этой серии индекс больше не меняют.
                if (current.consecutive_incorrect === 0) {
                    masteredIntervalIndex = Math.max(
                        0,
                        masteredIntervalIndex - 1,
                    );
                }

                // После ошибки повторяем через 1 день
                reviewModifier = "+1 day";
            } else {
                // Проверяем срок повторения средствами SQLite
                const dueResult = db
                    .prepare(
                        `
                        SELECT
                            CASE
                                WHEN ? IS NULL
                                    OR datetime(?) <= CURRENT_TIMESTAMP
                                THEN 1
                                ELSE 0
                            END AS is_due
                    `,
                    )
                    .get(current.next_review_at, current.next_review_at) as {
                    is_due: number;
                };

                if (dueResult.is_due === 1) {
                    // Если предыдущая попытка была ошибочной,
                    // используем уже уменьшенный интервал.
                    const isRetryAfterError =
                        current.last_result === 0 &&
                        current.consecutive_incorrect > 0;

                    if (!isRetryAfterError) {
                        masteredIntervalIndex = Math.min(
                            masteredIntervalIndex + 1,
                            MASTERED_INTERVALS.length - 1,
                        );
                    }

                    reviewModifier = `+${MASTERED_INTERVALS[masteredIntervalIndex]} days`;
                }
            }
        }

        // Назначаем дату следующего повторения
        if (reviewModifier) {
            const scheduledDate = db
                .prepare(
                    `
                    SELECT datetime(CURRENT_TIMESTAMP, ?) AS date
                `,
                )
                .get(reviewModifier) as { date: string };

            nextReviewAt = scheduledDate.date;
        }

        // Обновляем прогресс
        db.prepare(
            `
            UPDATE word_progress
            SET
                status = ?,
                total_attempts = total_attempts + 1,
                correct_answers = correct_answers + ?,
                incorrect_answers = incorrect_answers + ?,
                consecutive_correct = ?,
                consecutive_incorrect = ?,
                last_practiced = CURRENT_TIMESTAMP,
                last_result = ?,
                last_trainer = ?,
                next_review_at = ?,
                mastered_interval_index = ?,
                flashcards_repeat_pending = ?
            WHERE word_id = ?
        `,
        ).run(
            status,
            isCorrect ? 1 : 0,
            isCorrect ? 0 : 1,
            consecutiveCorrect,
            consecutiveIncorrect,
            isCorrect ? 1 : 0,
            trainer,
            nextReviewAt,
            masteredIntervalIndex,
            flashcardsRepeatPending,
            wordId,
        );

        const updatedProgress = db
            .prepare(
                `
                SELECT *
                FROM word_progress
                WHERE word_id = ?
            `,
            )
            .get(wordId);

        return {
            duplicate: false,
            conflict: false,
            attemptId: Number(attemptResult.lastInsertRowid),
            progress: updatedProgress,
        };
    });

    const result = saveAttempt();

    if (result.conflict) {
        res.status(409).json({
            error: "REQUEST_ID_CONFLICT",
            message: "Этот ID запроса уже использован для другой попытки.",
        });
        return;
    }

    if (result.duplicate) {
        res.status(200).json(result);
        return;
    }

    res.status(201).json(result);
});

export default router;
