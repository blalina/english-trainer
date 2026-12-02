import type { Word, WordUpdate } from "../../types/word";
import { WordItem } from "../WordItem/WordItem";
import styles from "./WordList.module.css";

type WordListProps = {
    words: Word[];
    onUpdate: (id: number, data: WordUpdate) => Promise<void>;
    onDelete: (id: number) => void;
    searchQuery: string;
};

export function WordList({
    words,
    onUpdate,
    onDelete,
    searchQuery,
}: WordListProps) {
    if (words.length === 0) {
        return (
            <tr>
                <td
                    colSpan={6}
                    className={styles.emptyState}>
                    {searchQuery.trim()
                        ? "Nothing found"
                        : "Your dictionary is empty"}
                </td>
            </tr>
        );
    }

    return (
        <>
            {words.map((word) => (
                <WordItem
                    key={word.id}
                    word={word}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                />
            ))}
        </>
    );
}
