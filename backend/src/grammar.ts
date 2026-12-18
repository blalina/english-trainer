import { Router } from "express";

import {
    GRAMMAR_BLOCK_TYPES,
    GRAMMAR_LEVELS,
    createGrammarTopic,
    deleteGrammarTopic,
    getGrammarTopicById,
    getGrammarTopics,
    updateGrammarTopic,
} from "./grammarService.js";

import type {
    GrammarContentBlock,
    GrammarLevel,
    GrammarTopicInput,
    GrammarTopicUpdate,
} from "./grammarService.js";

const router = Router();

type ValidatedTopicData = {
    title?: string;
    level?: GrammarLevel;
    description?: string | null;
    content?: GrammarContentBlock[];
};

type ValidationResult = {
    data: ValidatedTopicData | null;
    error: string | null;
};

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
}

function hasUniqueId(
    value: unknown,
    ids: Set<string>,
): value is Record<string, unknown> & { id: string } {
    if (
        !isObject(value) ||
        !isNonEmptyString(value.id) ||
        value.id !== value.id.trim()
    ) {
        return false;
    }

    if (ids.has(value.id)) {
        return false;
    }

    ids.add(value.id);
    return true;
}

function validateFillInTheBlankBlock(
    block: Record<string, unknown>,
    ids: Set<string>,
): string | null {
    if (!Array.isArray(block.items) || block.items.length === 0) {
        return "Fill in the blank должен содержать хотя бы одно задание.";
    }

    for (const item of block.items) {
        if (!hasUniqueId(item, ids)) {
            return "Каждое задание должно иметь уникальный ID.";
        }

        if (!isNonEmptyString(item.sentence)) {
            return "В каждом задании Fill in the blank должно быть предложение.";
        }

        if (!item.sentence.includes("___")) {
            return 'В предложении Fill in the blank должен присутствовать пропуск "___".';
        }

        if (!Array.isArray(item.options) || item.options.length !== 3) {
            return "В каждом задании Fill in the blank должно быть ровно три варианта ответа.";
        }

        const optionIds = new Set<string>();
        const optionTexts = new Set<string>();

        for (const option of item.options) {
            if (
                !isObject(option) ||
                !isNonEmptyString(option.id) ||
                option.id !== option.id.trim()
            ) {
                return "Каждый вариант ответа должен иметь корректный ID.";
            }

            if (optionIds.has(option.id)) {
                return "ID вариантов ответа должны быть уникальными внутри задания.";
            }

            optionIds.add(option.id);

            if (!isNonEmptyString(option.text)) {
                return "Варианты ответа не должны быть пустыми.";
            }

            const normalizedText = option.text.trim().toLowerCase();

            if (optionTexts.has(normalizedText)) {
                return "Варианты ответа должны отличаться друг от друга.";
            }

            optionTexts.add(normalizedText);
        }

        if (
            typeof item.correctOptionId !== "string" ||
            item.correctOptionId !== item.correctOptionId.trim() ||
            !optionIds.has(item.correctOptionId)
        ) {
            return "Правильный вариант ответа должен совпадать с ID одного из трёх вариантов.";
        }
    }

    return null;
}

function validateErrorCorrectionBlock(
    block: Record<string, unknown>,
    ids: Set<string>,
): string | null {
    if (!Array.isArray(block.items) || block.items.length === 0) {
        return "Error correction должен содержать хотя бы одно задание.";
    }

    for (const item of block.items) {
        if (!hasUniqueId(item, ids)) {
            return "Каждое задание должно иметь уникальный ID.";
        }

        if (!isNonEmptyString(item.incorrect)) {
            return "В задании Error correction должно быть ошибочное предложение.";
        }

        if (!isNonEmptyString(item.correct)) {
            return "В задании Error correction должно быть правильное предложение.";
        }

        if (
            item.explanation !== undefined &&
            typeof item.explanation !== "string"
        ) {
            return "Объяснение Error correction должно быть строкой.";
        }
    }

    return null;
}

function validateMatchingBlock(
    block: Record<string, unknown>,
    ids: Set<string>,
): string | null {
    if (!Array.isArray(block.pairs) || block.pairs.length < 2) {
        return "Matching должен содержать минимум две пары.";
    }

    for (const pair of block.pairs) {
        if (!hasUniqueId(pair, ids)) {
            return "Каждая пара Matching должна иметь уникальный ID.";
        }

        if (!isNonEmptyString(pair.left)) {
            return "Левая сторона каждой пары Matching обязательна.";
        }

        if (!isNonEmptyString(pair.right)) {
            return "Правая сторона каждой пары Matching обязательна.";
        }
    }

    return null;
}

function validateExerciseBlock(
    block: Record<string, unknown>,
    ids: Set<string>,
): string | null {
    switch (block.type) {
        case "fill-in-the-blank":
            return validateFillInTheBlankBlock(block, ids);

        case "error-correction":
            return validateErrorCorrectionBlock(block, ids);

        case "matching":
            return validateMatchingBlock(block, ids);

        default:
            return null;
    }
}

function normalizeBlockOrder(
    blocks: GrammarContentBlock[],
): GrammarContentBlock[] {
    const exerciseTypes = new Set([
        "fill-in-the-blank",
        "error-correction",
        "matching",
    ]);

    const theoryBlocks = blocks.filter(
        (block) => !exerciseTypes.has(block.type),
    );

    const exerciseBlocks = blocks.filter((block) =>
        exerciseTypes.has(block.type),
    );

    return [...theoryBlocks, ...exerciseBlocks];
}

function validateTopicBody(body: unknown, partial: boolean): ValidationResult {
    if (!isObject(body)) {
        return {
            data: null,
            error: "Ожидается объект с данными темы.",
        };
    }

    const allowedFields = ["title", "level", "description", "content"];

    const unknownFields = Object.keys(body).filter(
        (field) => !allowedFields.includes(field),
    );

    if (unknownFields.length > 0) {
        return {
            data: null,
            error: `Неизвестные поля: ${unknownFields.join(", ")}.`,
        };
    }

    if (!partial && (!("title" in body) || !("level" in body))) {
        return {
            data: null,
            error: "Название и уровень темы обязательны.",
        };
    }

    const data: ValidatedTopicData = {};

    if ("title" in body) {
        if (typeof body.title !== "string" || !body.title.trim()) {
            return {
                data: null,
                error: "Название темы не должно быть пустым.",
            };
        }

        data.title = body.title.trim();
    }

    if ("level" in body) {
        if (
            typeof body.level !== "string" ||
            !GRAMMAR_LEVELS.includes(body.level as GrammarLevel)
        ) {
            return {
                data: null,
                error: "Уровень должен быть от A1 до C2.",
            };
        }

        data.level = body.level as GrammarLevel;
    }

    if ("description" in body) {
        if (body.description === null) {
            data.description = null;
        } else if (typeof body.description === "string") {
            data.description = body.description.trim() || null;
        } else {
            return {
                data: null,
                error: "Описание должно быть строкой или null.",
            };
        }
    }

    if ("content" in body) {
        if (!Array.isArray(body.content)) {
            return {
                data: null,
                error: "Содержимое темы должно быть массивом блоков.",
            };
        }

        const blocks: GrammarContentBlock[] = [];
        const ids = new Set<string>();

        for (const block of body.content) {
            if (
                !isObject(block) ||
                !isNonEmptyString(block.id) ||
                block.id !== block.id.trim() ||
                typeof block.type !== "string" ||
                !GRAMMAR_BLOCK_TYPES.includes(
                    block.type as (typeof GRAMMAR_BLOCK_TYPES)[number],
                )
            ) {
                return {
                    data: null,
                    error: "Каждый блок должен иметь ID и допустимый тип.",
                };
            }

            if (ids.has(block.id)) {
                return {
                    data: null,
                    error: "ID блоков должны быть уникальными.",
                };
            }

            ids.add(block.id);

            const exerciseError = validateExerciseBlock(block, ids);

            if (exerciseError) {
                return {
                    data: null,
                    error: exerciseError,
                };
            }

            blocks.push(block as GrammarContentBlock);
        }

        data.content = normalizeBlockOrder(blocks);
    }

    if (partial && Object.keys(data).length === 0) {
        return {
            data: null,
            error: "Не переданы поля для обновления.",
        };
    }

    return {
        data,
        error: null,
    };
}

// Получить все темы
router.get("/topics", (_req, res) => {
    res.json(getGrammarTopics());
});

// Получить одну тему
router.get("/topics/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({
            error: "INVALID_TOPIC_ID",
            message: "Некорректный ID темы.",
        });
        return;
    }

    const topic = getGrammarTopicById(id);

    if (!topic) {
        res.status(404).json({
            error: "TOPIC_NOT_FOUND",
            message: "Тема не найдена.",
        });
        return;
    }

    res.json(topic);
});

// Создать тему
router.post("/topics", (req, res) => {
    const validation = validateTopicBody(req.body, false);

    if (!validation.data) {
        res.status(400).json({
            error: "INVALID_TOPIC_DATA",
            message: validation.error,
        });
        return;
    }

    const data = validation.data as GrammarTopicInput;

    const topic = createGrammarTopic({
        title: data.title,
        level: data.level,
        description: data.description ?? null,
        content: data.content ?? [],
    });

    res.status(201).json(topic);
});

// Изменить тему
router.patch("/topics/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({
            error: "INVALID_TOPIC_ID",
            message: "Некорректный ID темы.",
        });
        return;
    }

    const existingTopic = getGrammarTopicById(id);

    if (!existingTopic) {
        res.status(404).json({
            error: "TOPIC_NOT_FOUND",
            message: "Тема не найдена.",
        });
        return;
    }

    const validation = validateTopicBody(req.body, true);

    if (!validation.data) {
        res.status(400).json({
            error: "INVALID_TOPIC_DATA",
            message: validation.error,
        });
        return;
    }

    const topic = updateGrammarTopic(id, validation.data as GrammarTopicUpdate);

    if (!topic) {
        res.status(404).json({
            error: "TOPIC_NOT_FOUND",
            message: "Тема не найдена.",
        });
        return;
    }

    res.json(topic);
});

// Удалить тему
router.delete("/topics/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({
            error: "INVALID_TOPIC_ID",
            message: "Некорректный ID темы.",
        });
        return;
    }

    const deleted = deleteGrammarTopic(id);

    if (!deleted) {
        res.status(404).json({
            error: "TOPIC_NOT_FOUND",
            message: "Тема не найдена.",
        });
        return;
    }

    res.status(204).send();
});

export default router;
