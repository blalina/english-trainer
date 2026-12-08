import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { DictionaryTable } from "../../components/DictionaryTable/DictionaryTable";

import {
    getWords,
    createWord,
    updateWord,
    removeWord,
} from "../../services/wordService";

import type { Word, WordInput, WordUpdate } from "../../types/word";

import styles from "./DictionaryPage.module.css";

export function DictionaryPage() {
    const [words, setWords] = useState<Word[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [adding, setAdding] = useState(false);

    // Загрузка слов при открытии страницы
    useEffect(() => {
        async function loadWords() {
            try {
                const data = await getWords();
                setWords([...data].sort((a, b) => a.id - b.id));
            } catch {
                setError("Не удалось загрузить слова. Проверь работу backend.");
            } finally {
                setLoading(false);
            }
        }

        void loadWords();
    }, []);

    // Добавление слова
    async function handleAdd(data: WordInput): Promise<void> {
        setAdding(true);
        setError("");

        try {
            await createWord(data);

            const updatedWords = await getWords();
            setWords([...updatedWords].sort((a, b) => a.id - b.id));
        } catch (error) {
            throw error instanceof Error
                ? error
                : new Error("Не удалось добавить слово");
        } finally {
            setAdding(false);
        }
    }

    // Изменение слова или отдельного поля
    async function handleUpdate(id: number, data: WordUpdate): Promise<void> {
        setError("");

        try {
            await updateWord(id, data);

            const updatedWords = await getWords();
            setWords([...updatedWords].sort((a, b) => a.id - b.id));
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Не удалось сохранить изменения",
            );

            throw error;
        }
    }

    // Удаление слова
    async function handleDelete(id: number): Promise<void> {
        const confirmed = window.confirm(
            "Ты действительно хочешь удалить это слово?",
        );

        if (!confirmed) return;

        setError("");

        try {
            await removeWord(id);

            setWords((currentWords) =>
                currentWords.filter((word) => word.id !== id),
            );
        } catch {
            setError("Не удалось удалить слово.");
        }
    }

    // Поиск по английскому слову и переводу
    const query = searchQuery.trim().toLowerCase();

    const filteredWords = words.filter((word) => {
        return (
            word.word.toLowerCase().includes(query) ||
            word.translation.toLowerCase().includes(query)
        );
    });

    return (
        <main className={styles.dictionaryPage}>
            <Link
                to="/"
                className={styles.backButton}>
                ← Home
            </Link>

            <header className={styles.pageHeader}>
                <div className={styles.headerContent}>
                    <span className={styles.eyebrow}>
                        PERSONAL LEARNING TOOL
                    </span>

                    <h1 className={styles.pageTitle}>English Trainer</h1>
                </div>

                <div className={styles.wordCounter}>
                    <strong className={styles.wordCounterValue}>
                        {words.length}
                    </strong>

                    <span className={styles.wordCounterLabel}>слов в базе</span>
                </div>
            </header>

            {error && (
                <div
                    className={styles.errorMessage}
                    role="alert">
                    {error}
                </div>
            )}

            <div className={styles.searchContainer}>
                <input
                    type="search"
                    placeholder="Найти слово или перевод..."
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className={styles.searchInput}
                />
            </div>

            <section className={styles.section}>
                <div className={styles.sectionHeading}>
                    <h2 className={styles.sectionTitle}>Мои слова</h2>

                    <span className={styles.sectionCount}>
                        {filteredWords.length} из {words.length}
                    </span>
                </div>

                {loading ? (
                    <p className={styles.loadingMessage}>Загружаем слова...</p>
                ) : (
                    <DictionaryTable
                        words={filteredWords}
                        onUpdate={handleUpdate}
                        onDelete={handleDelete}
                        onAdd={handleAdd}
                        adding={adding}
                        searchQuery={searchQuery}
                    />
                )}
            </section>
        </main>
    );
}
