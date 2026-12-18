import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Определяем путь к файлу базы данных
const databasePath = fileURLToPath(
    new URL("../../data/english-trainer.db", import.meta.url),
);

// Создаём папку data, если её ещё нет
mkdirSync(dirname(databasePath), { recursive: true });

// Подключаем SQLite
const db = new Database(databasePath);

// Включаем проверку внешних ключей
db.pragma("foreign_keys = ON");

// Создаём таблицу words, если её ещё нет
db.exec(`
    CREATE TABLE IF NOT EXISTS words (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word TEXT NOT NULL,
        translation TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
`);

// Проверяем существующие столбцы words
const columns = db.prepare("PRAGMA table_info(words)").all() as {
    name: string;
}[];

const existingColumns = new Set(columns.map((column) => column.name));

// Добавляем недостающие столбцы
const wordMigrations = [
    {
        name: "pronunciation",
        sql: "ALTER TABLE words ADD COLUMN pronunciation TEXT",
    },
    {
        name: "audio_path",
        sql: "ALTER TABLE words ADD COLUMN audio_path TEXT",
    },
    {
        name: "part_of_speech",
        sql: "ALTER TABLE words ADD COLUMN part_of_speech TEXT",
    },
];

for (const migration of wordMigrations) {
    if (!existingColumns.has(migration.name)) {
        db.exec(migration.sql);
    }
}

// Создаём таблицу текущего прогресса
db.exec(`
    CREATE TABLE IF NOT EXISTS word_progress (
        word_id INTEGER PRIMARY KEY,
        status TEXT NOT NULL DEFAULT 'New'
            CHECK (status IN ('New', 'Learning', 'Review', 'Mastered')),

        total_attempts INTEGER NOT NULL DEFAULT 0,
        correct_answers INTEGER NOT NULL DEFAULT 0,
        incorrect_answers INTEGER NOT NULL DEFAULT 0,

        consecutive_correct INTEGER NOT NULL DEFAULT 0,
        consecutive_incorrect INTEGER NOT NULL DEFAULT 0,

        last_practiced TEXT,
        last_result INTEGER
            CHECK (last_result IN (0, 1) OR last_result IS NULL),

        last_trainer TEXT,

        next_review_at TEXT,
        mastered_interval_index INTEGER NOT NULL DEFAULT 0
            CHECK (mastered_interval_index BETWEEN 0 AND 5),

        flashcards_repeat_pending INTEGER NOT NULL DEFAULT 0
            CHECK (flashcards_repeat_pending IN (0, 1)),

        FOREIGN KEY (word_id)
            REFERENCES words(id)
            ON DELETE CASCADE
    )
`);

// Проверяем существующие столбцы word_progress
const progressColumns = db
    .prepare("PRAGMA table_info(word_progress)")
    .all() as { name: string }[];

const existingProgressColumns = new Set(
    progressColumns.map((column) => column.name),
);

// Добавляем столбцы расписания повторений и Flashcards
const progressMigrations = [
    {
        name: "next_review_at",
        sql: "ALTER TABLE word_progress ADD COLUMN next_review_at TEXT",
    },
    {
        name: "mastered_interval_index",
        sql: `ALTER TABLE word_progress
              ADD COLUMN mastered_interval_index INTEGER NOT NULL DEFAULT 0
              CHECK (mastered_interval_index BETWEEN 0 AND 5)`,
    },
    {
        name: "flashcards_repeat_pending",
        sql: `ALTER TABLE word_progress
              ADD COLUMN flashcards_repeat_pending INTEGER NOT NULL DEFAULT 0
              CHECK (flashcards_repeat_pending IN (0, 1))`,
    },
];

for (const migration of progressMigrations) {
    if (!existingProgressColumns.has(migration.name)) {
        db.exec(migration.sql);
    }
}

// Проверяем ограничение mastered_interval_index
const progressTable = db
    .prepare(
        `
        SELECT sql
        FROM sqlite_master
        WHERE type = 'table'
          AND name = 'word_progress'
    `,
    )
    .get() as { sql: string } | undefined;

const hasUpdatedIntervalConstraint =
    progressTable?.sql &&
    /mastered_interval_index\s+BETWEEN\s+0\s+AND\s+5/i.test(progressTable.sql);

// Если таблица ещё использует старое ограничение 0–3,
// пересоздаём её с новым ограничением 0–5.
if (!hasUpdatedIntervalConstraint) {
    const migrateProgressTable = db.transaction(() => {
        db.exec(`
            CREATE TABLE word_progress_new (
                word_id INTEGER PRIMARY KEY,
                status TEXT NOT NULL DEFAULT 'New'
                    CHECK (status IN ('New', 'Learning', 'Review', 'Mastered')),

                total_attempts INTEGER NOT NULL DEFAULT 0,
                correct_answers INTEGER NOT NULL DEFAULT 0,
                incorrect_answers INTEGER NOT NULL DEFAULT 0,

                consecutive_correct INTEGER NOT NULL DEFAULT 0,
                consecutive_incorrect INTEGER NOT NULL DEFAULT 0,

                last_practiced TEXT,
                last_result INTEGER
                    CHECK (last_result IN (0, 1) OR last_result IS NULL),

                last_trainer TEXT,

                next_review_at TEXT,
                mastered_interval_index INTEGER NOT NULL DEFAULT 0
                    CHECK (mastered_interval_index BETWEEN 0 AND 5),

                flashcards_repeat_pending INTEGER NOT NULL DEFAULT 0
                    CHECK (flashcards_repeat_pending IN (0, 1)),

                FOREIGN KEY (word_id)
                    REFERENCES words(id)
                    ON DELETE CASCADE
            )
        `);

        // Переносим все существующие данные
        db.exec(`
            INSERT INTO word_progress_new (
                word_id,
                status,
                total_attempts,
                correct_answers,
                incorrect_answers,
                consecutive_correct,
                consecutive_incorrect,
                last_practiced,
                last_result,
                last_trainer,
                next_review_at,
                mastered_interval_index,
                flashcards_repeat_pending
            )
            SELECT
                word_id,
                status,
                total_attempts,
                correct_answers,
                incorrect_answers,
                consecutive_correct,
                consecutive_incorrect,
                last_practiced,
                last_result,
                last_trainer,
                next_review_at,
                mastered_interval_index,
                flashcards_repeat_pending
            FROM word_progress
        `);

        // Заменяем старую таблицу новой
        db.exec("DROP TABLE word_progress");

        db.exec(`
            ALTER TABLE word_progress_new
            RENAME TO word_progress
        `);
    });

    migrateProgressTable();
}

// Назначаем первое повторение через 7 дней
// для слов, которые уже имеют статус Mastered.
db.exec(`
    UPDATE word_progress
    SET next_review_at = datetime(
        COALESCE(last_practiced, CURRENT_TIMESTAMP),
        '+7 days'
    )
    WHERE status = 'Mastered'
      AND next_review_at IS NULL;
`);

// Создаём таблицу истории попыток
db.exec(`
    CREATE TABLE IF NOT EXISTS learning_attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word_id INTEGER NOT NULL,

        trainer TEXT NOT NULL
            CHECK (
                trainer IN (
                    'flashcards',
                    'translate',
                    'quick-review',
                    'word-builder'
                )
            ),

        is_correct INTEGER NOT NULL
            CHECK (is_correct IN (0, 1)),

        request_id TEXT,

        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (word_id)
            REFERENCES words(id)
            ON DELETE CASCADE
    )
`);

// Проверяем существующие столбцы learning_attempts
const attemptColumns = db
    .prepare("PRAGMA table_info(learning_attempts)")
    .all() as { name: string }[];

const existingAttemptColumns = new Set(
    attemptColumns.map((column) => column.name),
);

// Добавляем request_id, если его ещё нет
if (!existingAttemptColumns.has("request_id")) {
    db.exec(`
        ALTER TABLE learning_attempts
        ADD COLUMN request_id TEXT
    `);
}

// Создаём таблицу тем по грамматике
db.exec(`
    CREATE TABLE IF NOT EXISTS grammar_topics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,

        title TEXT NOT NULL,

        level TEXT NOT NULL
            CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),

        description TEXT,

        content_json TEXT NOT NULL DEFAULT '[]',

        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
`);

// Индекс для сортировки тем по дате изменения
db.exec(`
    CREATE INDEX IF NOT EXISTS idx_grammar_topics_updated_at
    ON grammar_topics(updated_at);
`);

// Создаём уникальный индекс для защиты от повторных запросов
db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_attempts_request_id
    ON learning_attempts(request_id)
    WHERE request_id IS NOT NULL;
`);

// Создаём индексы для ускорения запросов
db.exec(`
    CREATE INDEX IF NOT EXISTS idx_learning_attempts_word_id
    ON learning_attempts(word_id);

    CREATE INDEX IF NOT EXISTS idx_learning_attempts_created_at
    ON learning_attempts(created_at);

    CREATE INDEX IF NOT EXISTS idx_word_progress_status
    ON word_progress(status);

    CREATE INDEX IF NOT EXISTS idx_word_progress_review
    ON word_progress(status, next_review_at);

    CREATE INDEX IF NOT EXISTS idx_word_progress_flashcards_repeat
    ON word_progress(flashcards_repeat_pending);
`);

// Создаём начальный прогресс для всех существующих слов
db.exec(`
    INSERT OR IGNORE INTO word_progress (word_id)
    SELECT id FROM words;
`);

export default db;
