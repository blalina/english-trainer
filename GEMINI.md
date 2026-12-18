# English Trainer — Контекст и правила проекта

## Описание и стек

Персональное локальное веб-приложение для изучения английской лексики и грамматики.

- **Frontend:** React, TypeScript, Vite, React Router DOM, CSS Modules.
- **Backend:** Node.js (v24), Express 5, TypeScript (`tsx`).
- **Database:** SQLite (`better-sqlite3`), файл БД: `data/english-trainer.db`. Облачные БД (Supabase и др.) строго запрещены.
- **Команды:** `npm run dev` (фронт), `npm run dev:full` (фронт + бэк), `npm run build`, `npm run lint`.

## Навигация по документации

Перед работой с конкретным модулем прочитай актуальный контекст и соответствующую спецификацию:

- `PROJECT_CONTEXT.md` — актуальное состояние проекта, Git-ветки и журнал разработки.
- `docs/progress-system-spec.md` — единая система прогресса, статусы, интервалы повторения и `requestId`.
- `docs/flashcards-spec.md` — спецификация тренажёра Flashcards.
- `docs/translate-spec.md` — спецификация тренажёра Translate.
- `docs/quick-review-spec.md` — спецификация тренажёра Quick Review.
- `docs/word-builder-spec.md` — спецификация тренажёра Word Builder.
- `docs/grammar-spec.md` — спецификация раздела Grammar.
- `docs/grammar-exercises-spec.md` — спецификация Grammar Exercises.

## Структура backend

Минималистичная структура без отдельной папки `routes`:

- `backend/src/database.ts` — подключение SQLite, миграции, создание таблиц и индексов.
- `backend/src/server.ts` — Express-сервер, API словаря (`/api/words`) и подключение маршрутов.
- `backend/src/learning.ts` — логика прогресса, формирование учебных сессий и API обучения (`/api/learning/*`).
- `backend/src/grammar.ts` — API грамматических тем (`/api/grammar/*`).

## Схема базы данных и правила миграций

- **`words`** (**никогда не удалять и не пересоздавать**, данные должны сохраняться): `id`, `word`, `translation`, `created_at`, `pronunciation`, `audio_path`, `part_of_speech`.
- **`word_progress`** (1-к-1 с `words`, `ON DELETE CASCADE`): `word_id`, `status` (`New` | `Learning` | `Review` | `Mastered`), `total_attempts`, `correct_answers`, `incorrect_answers`, `consecutive_correct`, `consecutive_incorrect`, `last_practiced`, `last_result`, `last_trainer`, `next_review_at`, `mastered_interval_index` (`0..5`), `flashcards_repeat_pending` (`0 | 1`).
- **`learning_attempts`** (1-ко-многим с `words`, `ON DELETE CASCADE`): `id`, `word_id`, `trainer` (`flashcards` | `translate` | `quick-review` | `word-builder`), `is_correct` (`0 | 1`), `request_id` (уникальный частичный индекс), `created_at`.
- **`grammar_topics`**: `id`, `title`, `level` (`A1`..`C2`), `description`, `content_json`, `created_at`, `updated_at`.

## Ключевые правила системы обучения

- **Общий прогресс:** все 4 тренажёра записывают попытки через `POST /api/learning/attempts` и обновляют общую таблицу `word_progress`.
- **Интервалы `Mastered`:** `7 → 14 → 21 → 30 → 45 → 60` дней (`mastered_interval_index` `0..5`).
- **Flashcards:** работает только со словами `flashcards_repeat_pending = 1` (случайный порядок, до 20) и `New` (`ORDER BY id ASC`, до 5 на оставшиеся места). Флаг `flashcards_repeat_pending` меняется **только** в Flashcards.
- **Translate, Quick Review, Word Builder:** исключают слова со статусом `New` и используют общую выборку `getPracticeWords()` (`Learning` → просроченные `Review` → просроченные `Mastered` → добор по `last_practiced ASC`).
- **Grammar:** работает без прогресса, счётчиков попыток и интервального повторения.

## Обязательные правила разработки

1. **Не усложнять архитектуру** и не добавлять лишние зависимости.
2. **Предпочитать именованные экспорты и импорты** (`export const ...`, `export function ...`), если `default export` где-то есть, то не трогать.
3. **Перед изменением кода** обязательно сначала прочитай актуальное содержимое файла.
4. **Безопасность БД:** перед любыми изменениями схемы убедись, что есть актуальный бэкап `data/english-trainer.backup.db`, и проверяй сохранность всех записей в `words`.
5. **Git:** не выполнять `merge` в `main` и не делать `push` без проверки `git status`, `git diff` и явного подтверждения пользователя.
6. **Коммуникация:** объясняй архитектурные решения, последовательность действий и какие команды нужно запустить для проверки после каждого шага.
