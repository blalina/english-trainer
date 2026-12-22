import { useMemo, useState } from "react";

import type {
    GrammarContentBlock,
    GrammarFormulaBlock,
    GrammarNewExerciseBlock,
} from "../../types/grammar";

import styles from "./GrammarTopicContent.module.css";

type GrammarTopicContentProps = {
    blocks: GrammarContentBlock[];
};

function FillInTheBlank({
    block,
}: {
    block: Extract<GrammarNewExerciseBlock, { type: "fill-in-the-blank" }>;
}) {
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [checked, setChecked] = useState<Record<string, boolean>>({});

    return (
        <section className={styles.exercise}>
            <div className={styles.exerciseHeader}>
                <span className={styles.exerciseNumber}>Fill in the blank</span>
                <span className={styles.exerciseType}>Choose one answer</span>
            </div>

            {block.items.map((item, index) => {
                const selectedOptionId = answers[item.id];
                const isChecked = checked[item.id] === true;
                const isCorrect = selectedOptionId === item.correctOptionId;

                return (
                    <div
                        className={styles.practiceTask}
                        key={item.id}>
                        <p className={styles.exercisePrompt}>
                            <span className={styles.taskNumber}>
                                {index + 1}.
                            </span>{" "}
                            {item.sentence}
                        </p>

                        <div className={styles.answerOptions}>
                            {item.options.map((option) => {
                                const isSelected =
                                    selectedOptionId === option.id;
                                const isCorrectOption =
                                    option.id === item.correctOptionId;

                                let optionClass = styles.answerOption;

                                if (isChecked && isCorrectOption) {
                                    optionClass += ` ${styles.correctOption}`;
                                } else if (
                                    isChecked &&
                                    isSelected &&
                                    !isCorrect
                                ) {
                                    optionClass += ` ${styles.incorrectOption}`;
                                } else if (isSelected) {
                                    optionClass += ` ${styles.selectedOption}`;
                                }

                                return (
                                    <label
                                        className={optionClass}
                                        key={option.id}>
                                        <input
                                            type="radio"
                                            name={`fill-${item.id}`}
                                            value={option.id}
                                            checked={isSelected}
                                            disabled={isChecked}
                                            onChange={() =>
                                                setAnswers((current) => ({
                                                    ...current,
                                                    [item.id]: option.id,
                                                }))
                                            }
                                        />
                                        <span>{option.text}</span>
                                    </label>
                                );
                            })}
                        </div>

                        {!isChecked ? (
                            <button
                                type="button"
                                className={styles.answerButton}
                                disabled={!selectedOptionId}
                                onClick={() =>
                                    setChecked((current) => ({
                                        ...current,
                                        [item.id]: true,
                                    }))
                                }>
                                Check
                            </button>
                        ) : (
                            <div
                                className={
                                    isCorrect
                                        ? styles.feedbackCorrect
                                        : styles.feedbackIncorrect
                                }
                                role="status">
                                {isCorrect
                                    ? "Correct!"
                                    : `Incorrect. Correct answer: ${
                                          item.options.find(
                                              (option) =>
                                                  option.id ===
                                                  item.correctOptionId,
                                          )?.text ?? ""
                                      }`}

                                {item.explanation?.trim() && (
                                    <p className={styles.exerciseExplanation}>
                                        {item.explanation}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </section>
    );
}

function ErrorCorrection({
    block,
}: {
    block: Extract<GrammarNewExerciseBlock, { type: "error-correction" }>;
}) {
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [checked, setChecked] = useState<Record<string, boolean>>({});

    return (
        <section className={styles.exercise}>
            <div className={styles.exerciseHeader}>
                <span className={styles.exerciseNumber}>Error correction</span>
                <span className={styles.exerciseType}>
                    Correct the sentence
                </span>
            </div>

            {block.items.map((item, index) => {
                const answer = answers[item.id] ?? "";
                const isChecked = checked[item.id] === true;

                const isCorrect =
                    answer.trim().toLowerCase() ===
                    item.correct.trim().toLowerCase();

                return (
                    <div
                        className={styles.practiceTask}
                        key={item.id}>
                        <p className={styles.exercisePrompt}>
                            <span className={styles.taskNumber}>
                                {index + 1}.
                            </span>{" "}
                            {item.incorrect}
                        </p>

                        <label className={styles.practiceLabel}>
                            Your correction
                            <input
                                className={styles.practiceInput}
                                type="text"
                                value={answer}
                                disabled={isChecked}
                                onChange={(event) =>
                                    setAnswers((current) => ({
                                        ...current,
                                        [item.id]: event.target.value,
                                    }))
                                }
                                placeholder="Write the corrected sentence"
                            />
                        </label>

                        {!isChecked ? (
                            <button
                                type="button"
                                className={styles.answerButton}
                                disabled={!answer.trim()}
                                onClick={() =>
                                    setChecked((current) => ({
                                        ...current,
                                        [item.id]: true,
                                    }))
                                }>
                                Check
                            </button>
                        ) : (
                            <div
                                className={
                                    isCorrect
                                        ? styles.feedbackCorrect
                                        : styles.feedbackIncorrect
                                }
                                role="status">
                                <strong>
                                    {isCorrect ? "Correct!" : "Correct answer:"}
                                </strong>

                                {!isCorrect && <p>{item.correct}</p>}

                                {item.explanation && <p>{item.explanation}</p>}
                            </div>
                        )}
                    </div>
                );
            })}
        </section>
    );
}

function Matching({
    block,
}: {
    block: Extract<GrammarNewExerciseBlock, { type: "matching" }>;
}) {
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [isChecked, setIsChecked] = useState(false);

    const shuffledRightItems = useMemo(() => {
        const items = block.pairs.map((pair) => ({
            id: pair.id,
            text: pair.right,
        }));

        let seed = 0;

        const seedString = `${block.id}:${items
            .map((item) => item.id)
            .join(":")}`;

        for (let index = 0; index < seedString.length; index += 1) {
            seed = (seed * 31 + seedString.charCodeAt(index)) | 0;
        }

        const random = () => {
            seed = (seed * 1664525 + 1013904223) | 0;
            return (seed >>> 0) / 4294967296;
        };

        for (let index = items.length - 1; index > 0; index -= 1) {
            const randomIndex = Math.floor(random() * (index + 1));

            [items[index], items[randomIndex]] = [
                items[randomIndex],
                items[index],
            ];
        }

        return items;
    }, [block.id, block.pairs]);

    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

    const correctCount = block.pairs.filter(
        (pair) => answers[pair.id] === pair.id,
    ).length;

    return (
        <section className={styles.exercise}>
            <div className={styles.exerciseHeader}>
                <span className={styles.exerciseNumber}>Matching</span>
                <span className={styles.exerciseType}>Match the pairs</span>
            </div>

            <div className={styles.matchingGrid}>
                <div className={styles.matchingColumn}>
                    {block.pairs.map((pair, index) => (
                        <div
                            className={styles.matchingItem}
                            key={pair.id}>
                            <span className={styles.matchingMarker}>
                                {index + 1}
                            </span>
                            <span>{pair.left}</span>
                        </div>
                    ))}
                </div>

                <div className={styles.matchingColumn}>
                    {shuffledRightItems.map((item, index) => (
                        <div
                            className={styles.matchingItem}
                            key={item.id}>
                            <span className={styles.matchingMarker}>
                                {letters[index]}
                            </span>
                            <span>{item.text}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className={styles.matchingAnswers}>
                {block.pairs.map((pair, index) => (
                    <label
                        className={styles.matchingSelectRow}
                        key={pair.id}>
                        <span>Pair {index + 1}</span>

                        <select
                            className={styles.practiceInput}
                            value={answers[pair.id] ?? ""}
                            disabled={isChecked}
                            onChange={(event) =>
                                setAnswers((current) => ({
                                    ...current,
                                    [pair.id]: event.target.value,
                                }))
                            }>
                            <option value="">Choose a letter</option>

                            {shuffledRightItems.map((item, rightIndex) => {
                                const isUsed = Object.entries(answers).some(
                                    ([pairId, answer]) =>
                                        pairId !== pair.id &&
                                        answer === item.id,
                                );

                                return (
                                    <option
                                        key={item.id}
                                        value={item.id}
                                        disabled={isUsed}>
                                        {letters[rightIndex]}
                                    </option>
                                );
                            })}
                        </select>

                        {isChecked && (
                            <span
                                className={
                                    answers[pair.id] === pair.id
                                        ? styles.correctMark
                                        : styles.incorrectMark
                                }>
                                {answers[pair.id] === pair.id
                                    ? "Correct"
                                    : `Correct: ${
                                          letters[
                                              shuffledRightItems.findIndex(
                                                  (item) => item.id === pair.id,
                                              )
                                          ]
                                      }`}
                            </span>
                        )}
                    </label>
                ))}
            </div>

            {!isChecked ? (
                <button
                    type="button"
                    className={styles.answerButton}
                    disabled={
                        block.pairs.some((pair) => !answers[pair.id]) ||
                        block.pairs.length !== Object.keys(answers).length
                    }
                    onClick={() => setIsChecked(true)}>
                    Check
                </button>
            ) : (
                <div
                    className={styles.feedbackCorrect}
                    role="status">
                    Correct pairs: {correctCount} / {block.pairs.length}
                </div>
            )}
        </section>
    );
}

function NewExercise({ block }: { block: GrammarNewExerciseBlock }) {
    switch (block.type) {
        case "fill-in-the-blank":
            return <FillInTheBlank block={block} />;

        case "error-correction":
            return <ErrorCorrection block={block} />;

        case "matching":
            return <Matching block={block} />;
    }
}

function FormulaContent({ block }: { block: GrammarFormulaBlock }) {
    const formulas = block.formulas ?? {
        positive: block.formula ?? "",
        negative: "",
        question: "",
    };

    const formulaRows = [
        { label: "Positive", value: formulas.positive },
        { label: "Negative", value: formulas.negative },
        { label: "Question", value: formulas.question },
    ].filter((item) => item.value?.trim());

    return (
        <section className={styles.block}>
            <div className={styles.blockHeading}>
                <span className={styles.blockEyebrow}>Structure</span>
                <h3>{block.heading?.trim() || "How to form it"}</h3>
            </div>

            {formulaRows.length > 0 && (
                <div className={styles.formulaForms}>
                    {formulaRows.map((item) => (
                        <div
                            className={styles.formulaRow}
                            key={item.label}>
                            <span className={styles.formulaLabel}>
                                {item.label}
                            </span>
                            <p className={styles.formulaText}>{item.value}</p>
                        </div>
                    ))}
                </div>
            )}

            {block.explanation?.trim() && (
                <p className={styles.plainText}>{block.explanation}</p>
            )}

            {typeof block.examples === "string" && block.examples.trim() && (
                <div className={styles.formulaExamples}>
                    <p
                        className={styles.plainText}
                        style={{ whiteSpace: "pre-line" }}>
                        {block.examples}
                    </p>
                </div>
            )}

            {Array.isArray(block.examples) && block.examples.length > 0 && (
                <div className={styles.formulaExamples}>
                    {block.examples.map((item, index) => (
                        <article
                            className={styles.example}
                            key={`${block.id}-${index}`}>
                            <p className={styles.english}>{item.english}</p>
                            <p className={styles.translation}>
                                {item.translation}
                            </p>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}

function ContentBlock({ block }: { block: GrammarContentBlock }) {
    switch (block.type) {
        case "explanation":
            return (
                <section
                    className={`${styles.block} ${styles.explanationBlock}`}>
                    <div className={styles.blockHeading}>
                        <span className={styles.blockEyebrow}>The concept</span>
                        <h3>{block.heading || "Key concept"}</h3>
                    </div>
                    <p className={styles.plainText}>{block.text}</p>
                </section>
            );

        case "formula":
            return <FormulaContent block={block} />;

        case "examples":
            return (
                <section className={styles.block}>
                    <div className={styles.blockHeading}>
                        <span className={styles.blockEyebrow}>In context</span>
                        <h3>Examples in context</h3>
                    </div>
                    <div className={styles.examples}>
                        {block.items.map((item, index) => (
                            <article
                                className={styles.example}
                                key={`${block.id}-${index}`}>
                                <p className={styles.english}>{item.english}</p>
                                <p className={styles.translation}>
                                    {item.translation}
                                </p>
                                {item.note && (
                                    <p className={styles.exampleNote}>
                                        {item.note}
                                    </p>
                                )}
                            </article>
                        ))}
                    </div>
                </section>
            );

        case "comparison":
            return (
                <section className={styles.block}>
                    <div className={styles.blockHeading}>
                        <span className={styles.blockEyebrow}>Compare</span>
                        <h3>What's the difference?</h3>
                    </div>
                    <div className={styles.comparison}>
                        <article className={styles.comparisonCard}>
                            <h4>{block.leftTitle}</h4>
                            <p>{block.leftText}</p>
                        </article>
                        <article className={styles.comparisonCard}>
                            <h4>{block.rightTitle}</h4>
                            <p>{block.rightText}</p>
                        </article>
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
                                        <th key={index}>{column}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {block.rows.map((row, rowIndex) => (
                                    <tr key={rowIndex}>
                                        {row.map((cell, cellIndex) => (
                                            <td key={cellIndex}>{cell}</td>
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
                    <div className={styles.blockHeading}>
                        <span className={styles.blockEyebrow}>Watch out</span>
                        <h3>Common mistakes</h3>
                    </div>
                    <div className={styles.mistakes}>
                        {block.items.map((item, index) => (
                            <article
                                className={styles.mistake}
                                key={`${block.id}-${index}`}>
                                <div className={styles.mistakeLine}>
                                    <span className={styles.mistakeLabel}>
                                        Incorrect
                                    </span>
                                    <p className={styles.incorrect}>
                                        {item.incorrect}
                                    </p>
                                </div>
                                <div className={styles.mistakeLine}>
                                    <span className={styles.correctLabel}>
                                        Correct
                                    </span>
                                    <p className={styles.correct}>
                                        {item.correct}
                                    </p>
                                </div>
                                {item.explanation && (
                                    <p className={styles.mistakeExplanation}>
                                        {item.explanation}
                                    </p>
                                )}
                            </article>
                        ))}
                    </div>
                </section>
            );

        case "note":
            return (
                <aside className={styles.note}>
                    <span className={styles.noteLabel}>Remember</span>
                    <p>{block.text}</p>
                </aside>
            );

        case "fill-in-the-blank":
        case "error-correction":
        case "matching":
            return null;
    }
}

export function GrammarTopicContent({ blocks }: GrammarTopicContentProps) {
    const theoryBlocks = blocks.filter(
        (block) =>
            block.type !== "fill-in-the-blank" &&
            block.type !== "error-correction" &&
            block.type !== "matching",
    );

    const exerciseBlocks = blocks.filter(
        (block): block is GrammarNewExerciseBlock =>
            block.type === "fill-in-the-blank" ||
            block.type === "error-correction" ||
            block.type === "matching",
    );

    const hasContent = theoryBlocks.length > 0 || exerciseBlocks.length > 0;

    return (
        <div className={styles.content}>
            {theoryBlocks.length > 0 && (
                <section className={styles.theorySection}>
                    <header className={styles.sectionHeader}>
                        <span className={styles.sectionEyebrow}>
                            Understand the topic
                        </span>
                        <h2 className={styles.sectionHeading}>Theory</h2>
                        <p className={styles.sectionDescription}>
                            Learn the rule, see how it works, and compare
                            examples.
                        </p>
                    </header>

                    <div className={styles.blocks}>
                        {theoryBlocks.map((block) => (
                            <ContentBlock
                                block={block}
                                key={block.id}
                            />
                        ))}
                    </div>
                </section>
            )}

            {exerciseBlocks.length > 0 && (
                <section className={styles.exercisesSection}>
                    <header className={styles.sectionHeader}>
                        <span className={styles.sectionEyebrow}>
                            Put it into practice
                        </span>
                        <h2 className={styles.sectionHeading}>Practice</h2>
                        <p className={styles.sectionDescription}>
                            Check your understanding with the exercises below.
                        </p>
                    </header>

                    <div className={styles.exercises}>
                        {exerciseBlocks.map((block) => (
                            <NewExercise
                                block={block}
                                key={block.id}
                            />
                        ))}
                    </div>
                </section>
            )}

            {!hasContent && (
                <div className={styles.emptyContent}>
                    <h2>This lesson is not ready yet</h2>
                    <p>
                        There is no content in this lesson. You can add theory
                        and practice exercises by editing the topic.
                    </p>
                </div>
            )}
        </div>
    );
}
