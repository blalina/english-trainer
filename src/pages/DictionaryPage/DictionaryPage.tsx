import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { DictionaryTable } from "../../components/DictionaryTable/DictionaryTable";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";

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

    const [selectedWord, setSelectedWord] = useState<Word | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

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

    // Открытие окна подтверждения удаления
    function handleDelete(id: number) {
        const word = words.find((item) => item.id === id);

        if (word) {
            setDeleteError(null);
            setSelectedWord(word);
        }
    }

    // Подтверждение удаления слова
    async function handleConfirmDelete() {
        if (!selectedWord) return;

        const wordId = selectedWord.id;

        setIsDeleting(true);
        setDeleteError(null);

        try {
            await removeWord(wordId);

            setWords((currentWords) =>
                currentWords.filter((word) => word.id !== wordId),
            );

            setSelectedWord(null);
        } catch {
            setDeleteError("Не удалось удалить слово.");
        } finally {
            setIsDeleting(false);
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

            {selectedWord && (
                <ConfirmDialog
                    title="Удалить слово?"
                    description={`Ты действительно хочешь удалить слово "${selectedWord.word}"? Это действие нельзя отменить.`}
                    confirmText="Удалить слово"
                    cancelText="Отмена"
                    isLoading={isDeleting}
                    error={deleteError}
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setSelectedWord(null)}
                />
            )}
        </main>
    );
}
