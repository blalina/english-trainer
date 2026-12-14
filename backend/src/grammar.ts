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

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateTopicBody(
    body: unknown,
    partial: boolean,
): { data: ValidatedTopicData | null; error: string | null } {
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
        const blockIds = new Set<string>();

        for (const block of body.content) {
            if (
                !isObject(block) ||
                typeof block.id !== "string" ||
                !block.id.trim() ||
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

            if (blockIds.has(block.id)) {
                return {
                    data: null,
                    error: "ID блоков должны быть уникальными.",
                };
            }

            blockIds.add(block.id);

            blocks.push(block as GrammarContentBlock);
        }

        data.content = blocks;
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
        title: data.title!,
        level: data.level!,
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
