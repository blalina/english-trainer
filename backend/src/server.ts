import express from "express";
import db from "./database.js";
import learningRouter from "./learning.js";
import grammarRouter from "./grammar.js";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use("/api", learningRouter);
app.use("/api/grammar", grammarRouter);

// Тип записи в нашей базе
interface Word {
    id: number;
    word: string;
    translation: string;
    created_at: string;
}

export function isDuplicateWord(word: string, excludeId?: number): boolean {
    const query = excludeId
        ? db.prepare(`
        SELECT id FROM words
        WHERE LOWER(TRIM(word)) = LOWER(?)
        AND id != ?
      `)
        : db.prepare(`
        SELECT id FROM words
        WHERE LOWER(TRIM(word)) = LOWER(?)
      `);

    const duplicate = excludeId ? query.get(word, excludeId) : query.get(word);

    return Boolean(duplicate);
}

// Проверка работы сервера
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
});

// READ — получить все слова
app.get("/api/words", (_req, res) => {
    const words = db
        .prepare("SELECT * FROM words ORDER BY id DESC")
        .all() as Word[];

    res.json(words);
});

// CREATE — добавить слово
app.post("/api/words", (req, res) => {
    const word = String(req.body.word ?? "").trim();
    const translation = String(req.body.translation ?? "").trim();

    if (!word || !translation) {
        res.status(400).json({
            error: "Word and translation are required",
        });
        return;
    }

    if (isDuplicateWord(word)) {
        res.status(409).json({
            error: "This word already exists",
        });
        return;
    }

    const result = db
        .prepare("INSERT INTO words (word, translation) VALUES (?, ?)")
        .run(word, translation);

    const newWord = db
        .prepare("SELECT * FROM words WHERE id = ?")
        .get(Number(result.lastInsertRowid)) as Word;

    res.status(201).json(newWord);
});

// // UPDATE — изменить слово
// app.put("/api/words/:id", (req, res) => {
//     const id = Number(req.params.id);
//     const word = String(req.body.word ?? "").trim();
//     const translation = String(req.body.translation ?? "").trim();

//     if (!Number.isInteger(id) || id <= 0) {
//         res.status(400).json({ error: "Invalid word ID" });
//         return;
//     }

//     if (!word || !translation) {
//         res.status(400).json({
//             error: "Word and translation are required",
//         });
//         return;
//     }

//     if (isDuplicateWord(word, id)) {
//         res.status(409).json({
//             error: "This word already exists",
//         });
//         return;
//     }

//     const result = db
//         .prepare("UPDATE words SET word = ?, translation = ? WHERE id = ?")
//         .run(word, translation, id);

//     if (result.changes === 0) {
//         res.status(404).json({ error: "Word not found" });
//         return;
//     }

//     const updatedWord = db
//         .prepare("SELECT * FROM words WHERE id = ?")
//         .get(id) as Word;

//     res.json(updatedWord);
// });

type WordUpdate = {
    word?: string;
    translation?: string;
    pronunciation?: string | null;
    audio_path?: string | null;
    part_of_speech?: string | null;
};

const ALLOWED_UPDATE_FIELDS = [
    "word",
    "translation",
    "pronunciation",
    "audio_path",
    "part_of_speech",
] as const;

app.patch("/api/words/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({
            error: "INVALID_WORD_ID",
            message: "Некорректный ID слова.",
        });
        return;
    }

    const body: unknown = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        res.status(400).json({
            error: "INVALID_REQUEST_BODY",
            message: "Ожидается объект с полями для обновления.",
        });
        return;
    }

    const receivedFields = Object.keys(body);

    if (receivedFields.length === 0) {
        res.status(400).json({
            error: "NO_FIELDS_TO_UPDATE",
            message: "Не переданы поля для обновления.",
        });
        return;
    }

    const unknownFields = receivedFields.filter(
        (field) =>
            !ALLOWED_UPDATE_FIELDS.includes(
                field as (typeof ALLOWED_UPDATE_FIELDS)[number],
            ),
    );

    if (unknownFields.length > 0) {
        res.status(400).json({
            error: "UNKNOWN_FIELDS",
            message: `Неизвестные поля: ${unknownFields.join(", ")}.`,
        });
        return;
    }

    const updates: WordUpdate = {};
    const data = body as Record<string, unknown>;

    for (const field of ALLOWED_UPDATE_FIELDS) {
        if (!(field in data)) {
            continue;
        }

        const value = data[field];

        // Основные поля обязательны и не могут быть null.
        if (field === "word" || field === "translation") {
            if (typeof value !== "string" || !value.trim()) {
                res.status(400).json({
                    error: "INVALID_REQUIRED_FIELD",
                    message: `Поле "${field}" должно содержать непустую строку.`,
                });
                return;
            }

            updates[field] = value.trim();
            continue;
        }

        // Необязательные поля допускают null.
        if (value === null) {
            updates[field] = null;
            continue;
        }

        if (typeof value !== "string") {
            res.status(400).json({
                error: "INVALID_FIELD_TYPE",
                message: `Поле "${field}" должно быть строкой или null.`,
            });
            return;
        }

        updates[field] = value.trim() || null;
    }

    const existingWord = db
        .prepare("SELECT * FROM words WHERE id = ?")
        .get(id) as Word | undefined;

    if (!existingWord) {
        res.status(404).json({
            error: "WORD_NOT_FOUND",
            message: "Слово не найдено. Возможно, оно уже удалено.",
        });
        return;
    }

    if (updates.word !== undefined && isDuplicateWord(updates.word, id)) {
        res.status(409).json({
            error: "DUPLICATE_WORD",
            message: "Такое английское слово уже есть в словаре.",
        });
        return;
    }

    const fields = Object.keys(updates) as (keyof WordUpdate)[];

    const setClause = fields.map((field) => `${field} = ?`).join(", ");

    const values = fields.map((field) => updates[field]);

    db.prepare(
        `
        UPDATE words
        SET ${setClause}
        WHERE id = ?
    `,
    ).run(...values, id);

    const updatedWord = db
        .prepare("SELECT * FROM words WHERE id = ?")
        .get(id) as Word;

    res.json(updatedWord);
});

// DELETE — удалить слово
app.delete("/api/words/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "Invalid word ID" });
        return;
    }

    const result = db.prepare("DELETE FROM words WHERE id = ?").run(id);

    if (result.changes === 0) {
        res.status(404).json({ error: "Word not found" });
        return;
    }

    res.status(204).send();
});

app.listen(PORT, () => {
    console.log(`Backend is running at http://localhost:${PORT}`);
});
