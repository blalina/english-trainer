import { useState } from "react";

import type {
    GrammarContentBlock,
    GrammarExerciseBlock,
} from "../../types/grammar";

import styles from "./GrammarTopicContent.module.css";

type GrammarTopicContentProps = {
    blocks: GrammarContentBlock[];
};

function Exercise({ block }: { block: GrammarExerciseBlock }) {
    const [isAnswerVisible, setIsAnswerVisible] = useState(false);

    return (
        <section className={styles.exercise}>
            <h3>Exercise</h3>

            <p className={styles.exercisePrompt}>{block.prompt}</p>

            <button
                type="button"
                className={styles.answerButton}
                onClick={() => setIsAnswerVisible((visible) => !visible)}>
                {isAnswerVisible ? "Hide answer" : "Show answer"}
            </button>

            {isAnswerVisible && (
                <div className={styles.answer}>
                    <p>
                        <strong>Answer:</strong> {block.answer}
                    </p>

                    {block.explanation && (
                        <p>
                            <strong>Explanation:</strong> {block.explanation}
                        </p>
                    )}
                </div>
            )}
        </section>
    );
}

function ContentBlock({ block }: { block: GrammarContentBlock }) {
    switch (block.type) {
        case "explanation":
            return (
                <section className={styles.block}>
                    {block.heading && <h2>{block.heading}</h2>}
                    <p>{block.text}</p>
                </section>
            );

        case "formula":
            return (
                <section className={styles.block}>
                    <div className={styles.formula}>{block.formula}</div>
                    {block.explanation && <p>{block.explanation}</p>}
                </section>
            );

        case "examples":
            return (
                <section className={styles.block}>
                    <h2>Examples</h2>

                    <div className={styles.examples}>
                        {block.items.map((item, index) => (
                            <div
                                className={styles.example}
                                key={`${block.id}-${index}`}>
                                <p className={styles.english}>{item.english}</p>
                                <p className={styles.translation}>
                                    {item.translation}
                                </p>
                                {item.note && (
                                    <p className={styles.noteText}>
                                        {item.note}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            );

        case "comparison":
            return (
                <section className={styles.block}>
                    <div className={styles.comparison}>
                        <div>
                            <h3>{block.leftTitle}</h3>
                            <p>{block.leftText}</p>
                        </div>

                        <div>
                            <h3>{block.rightTitle}</h3>
                            <p>{block.rightText}</p>
                        </div>
                    </div>
                </section>
            );

        case "table":
            return (
                <section className={styles.block}>
                    <div className={styles.tableWrapper}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    {block.columns.map((column, index) => (
                                        <th key={`${block.id}-column-${index}`}>
                                            {column}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {block.rows.map((row, rowIndex) => (
                                    <tr key={`${block.id}-row-${rowIndex}`}>
                                        {block.columns.map((_, columnIndex) => (
                                            <td
                                                key={`${block.id}-${rowIndex}-${columnIndex}`}>
                                                {row[columnIndex] ?? ""}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            );

        case "common-mistakes":
            return (
                <section className={styles.block}>
                    <h2>Common mistakes</h2>

                    <div className={styles.mistakes}>
                        {block.items.map((item, index) => (
                            <div
                                className={styles.mistake}
                                key={`${block.id}-${index}`}>
                                <p className={styles.incorrect}>
                                    ✕ {item.incorrect}
                                </p>
                                <p className={styles.correct}>
                                    ✓ {item.correct}
                                </p>
                                {item.explanation && (
                                    <p className={styles.noteText}>
                                        {item.explanation}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            );

        case "note":
            return (
                <aside className={styles.note}>
                    <p>{block.text}</p>
                </aside>
            );

        case "exercise":
            return <Exercise block={block} />;
    }
}

export function GrammarTopicContent({ blocks }: GrammarTopicContentProps) {
    const theoryBlocks = blocks.filter((block) => block.type !== "exercise");

    const exerciseBlocks = blocks.filter((block) => block.type === "exercise");

    return (
        <div className={styles.content}>
            {theoryBlocks.map((block) => (
                <ContentBlock
                    block={block}
                    key={block.id}
                />
            ))}

            {exerciseBlocks.length > 0 && (
                <section className={styles.exercisesSection}>
                    <h2>Exercises</h2>

                    {exerciseBlocks.map((block) => (
                        <ContentBlock
                            block={block}
                            key={block.id}
                        />
                    ))}
                </section>
            )}

            {blocks.length === 0 && (
                <p className={styles.emptyContent}>
                    This lesson does not have any content yet.
                </p>
            )}
        </div>
    );
}
