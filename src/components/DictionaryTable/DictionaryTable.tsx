import type { Word, WordInput, WordUpdate } from "../../types/word";

import { WordList } from "../WordList/WordList";
import { WordForm } from "../WordForm/WordForm";

import styles from "./DictionaryTable.module.css";

type DictionaryTableProps = {
    words: Word[];
    onUpdate: (id: number, data: WordUpdate) => Promise<void>;
    onDelete: (id: number) => void;
    onAdd: (data: WordInput) => Promise<void>;
    adding?: boolean;
    searchQuery: string;
};

export function DictionaryTable({
    words,
    onUpdate,
    onDelete,
    onAdd,
    adding = false,
    searchQuery,
}: DictionaryTableProps) {
    return (
        <div className={styles.tableWrapper}>
            <table className={styles.dictionaryTable}>
                <thead>
                    <tr>
                        <th className={styles.actionColumn}></th>
                        <th>English</th>
                        <th>Russian</th>
                        <th>Pronunciation</th>
                        <th>Audio</th>
                        <th>Part of Speech</th>
                    </tr>
                </thead>

                <tbody>
                    <WordList
                        words={words}
                        onUpdate={onUpdate}
                        onDelete={onDelete}
                        searchQuery={searchQuery}
                    />

                    <WordForm
                        onAdd={onAdd}
                        busy={adding}
                    />
                </tbody>
            </table>
        </div>
    );
}
