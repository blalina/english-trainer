import type {
    GrammarBlockType,
    GrammarContentBlock,
    GrammarExample,
    GrammarFormulaExample,
    GrammarFormulaBlock,
    GrammarMistake,
    GrammarNewExerciseBlock,
} from "../../types/grammar";

import { GrammarExercisesEditor } from "./GrammarExercisesEditor";

import styles from "./GrammarContentEditor.module.css";

type GrammarContentEditorProps = {
    blocks: GrammarContentBlock[];
    onChange: (blocks: GrammarContentBlock[]) => void;
};

type TheoryBlockType = Exclude<
    GrammarBlockType,
    "fill-in-the-blank" | "error-correction" | "matching"
>;

type GrammarTheoryBlock = Exclude<GrammarContentBlock, GrammarNewExerciseBlock>;

const THEORY_BLOCK_OPTIONS: { type: TheoryBlockType; label: string }[] = [
    { type: "explanation", label: "Explanation" },
    { type: "formula", label: "Formula" },
    { type: "examples", label: "Examples" },
    { type: "comparison", label: "Comparison" },
    { type: "table", label: "Table" },
    { type: "common-mistakes", label: "Common mistakes" },
    { type: "note", label: "Note" },
];

function createBlock(type: TheoryBlockType): GrammarTheoryBlock {
    const id = crypto.randomUUID();

    switch (type) {
        case "explanation":
            return { id, type, heading: "", text: "" };

        case "formula":
            return {
                id,
                type,
                heading: "",
                formulas: {
                    positive: "",
                    negative: "",
                    question: "",
                },
                explanation: "",
                examples: [{ english: "", translation: "" }],
            };

        case "examples":
            return {
                id,
                type,
                items: [{ english: "", translation: "", note: "" }],
            };

        case "comparison":
            return {
                id,
                type,
                leftTitle: "",
                leftText: "",
                rightTitle: "",
                rightText: "",
            };

        case "table":
            return {
                id,
                type,
                columns: ["Column 1", "Column 2"],
                rows: [["", ""]],
            };

        case "common-mistakes":
            return {
                id,
                type,
                items: [{ incorrect: "", correct: "", explanation: "" }],
            };

        case "note":
            return { id, type, text: "" };
    }
}

function getBlockTitle(type: GrammarBlockType): string {
    return (
        THEORY_BLOCK_OPTIONS.find((option) => option.type === type)?.label ??
        type
    );
}

export function GrammarContentEditor({
    blocks,
    onChange,
}: GrammarContentEditorProps) {
    const theoryBlocks = blocks.filter(
        (block): block is GrammarTheoryBlock =>
            block.type !== "fill-in-the-blank" &&
            block.type !== "error-correction" &&
            block.type !== "matching",
    );

    const newExerciseBlocks = blocks.filter(
        (block): block is GrammarNewExerciseBlock =>
            block.type === "fill-in-the-blank" ||
            block.type === "error-correction" ||
            block.type === "matching",
    );

    function emitChange(
        nextTheory: GrammarTheoryBlock[],
        nextExercises: GrammarNewExerciseBlock[] = newExerciseBlocks,
    ) {
        onChange([...nextTheory, ...nextExercises]);
    }

    function addTheoryBlock(type: TheoryBlockType) {
        emitChange([...theoryBlocks, createBlock(type)]);
    }

    function updateBlock(id: string, updates: Record<string, unknown>) {
        emitChange(
            theoryBlocks.map((block) =>
                block.id === id
                    ? ({ ...block, ...updates } as GrammarTheoryBlock)
                    : block,
            ),
        );
    }

    function removeBlock(id: string) {
        emitChange(theoryBlocks.filter((block) => block.id !== id));
    }

    function moveInList(
        list: GrammarTheoryBlock[],
        index: number,
        direction: -1 | 1,
    ): GrammarTheoryBlock[] | null {
        const targetIndex = index + direction;

        if (targetIndex < 0 || targetIndex >= list.length) {
            return null;
        }

        const updated = [...list];

        [updated[index], updated[targetIndex]] = [
            updated[targetIndex],
            updated[index],
        ];

        return updated;
    }

    function moveTheoryBlock(index: number, direction: -1 | 1) {
        const updated = moveInList(theoryBlocks, index, direction);

        if (updated) {
            emitChange(updated);
        }
    }

    function updateExample(
        block: Extract<GrammarContentBlock, { type: "examples" }>,
        index: number,
        field: keyof GrammarExample,
        value: string,
    ) {
        const items = block.items.map((item, itemIndex) =>
            itemIndex === index ? { ...item, [field]: value } : item,
        );

        updateBlock(block.id, { items });
    }

    function updateFormulaExample(
        block: GrammarFormulaBlock,
        index: number,
        field: keyof GrammarFormulaExample,
        value: string,
    ) {
        const examples = block.examples ?? [];
        const items = examples.map((item, itemIndex) =>
            itemIndex === index ? { ...item, [field]: value } : item,
        );

        updateBlock(block.id, { examples: items });
    }

    function updateMistake(
        block: Extract<GrammarContentBlock, { type: "common-mistakes" }>,
        index: number,
        field: keyof GrammarMistake,
        value: string,
    ) {
        const items = block.items.map((item, itemIndex) =>
            itemIndex === index ? { ...item, [field]: value } : item,
        );

        updateBlock(block.id, { items });
    }

    function updateTableCell(
        block: Extract<GrammarContentBlock, { type: "table" }>,
        rowIndex: number,
        columnIndex: number,
        value: string,
    ) {
        const rows = block.rows.map((row, currentRowIndex) =>
            currentRowIndex === rowIndex
                ? row.map((cell, currentColumnIndex) =>
                      currentColumnIndex === columnIndex ? value : cell,
                  )
                : row,
        );

        updateBlock(block.id, { rows });
    }

    function updateTableColumn(
        block: Extract<GrammarContentBlock, { type: "table" }>,
        columnIndex: number,
        value: string,
    ) {
        const columns = block.columns.map((column, index) =>
            index === columnIndex ? value : column,
        );

        updateBlock(block.id, { columns });
    }

    function addTableRow(
        block: Extract<GrammarContentBlock, { type: "table" }>,
    ) {
        updateBlock(block.id, {
            rows: [...block.rows, block.columns.map(() => "")],
        });
    }

    function addTableColumn(
        block: Extract<GrammarContentBlock, { type: "table" }>,
    ) {
        updateBlock(block.id, {
            columns: [...block.columns, `Column ${block.columns.length + 1}`],
            rows: block.rows.map((row) => [...row, ""]),
        });
    }

    function removeTableRow(
        block: Extract<GrammarContentBlock, { type: "table" }>,
        rowIndex: number,
    ) {
        if (block.rows.length <= 1) return;

        updateBlock(block.id, {
            rows: block.rows.filter((_, index) => index !== rowIndex),
        });
    }

    function removeTableColumn(
        block: Extract<GrammarContentBlock, { type: "table" }>,
        columnIndex: number,
    ) {
        if (block.columns.length <= 1) return;

        updateBlock(block.id, {
            columns: block.columns.filter((_, index) => index !== columnIndex),
            rows: block.rows.map((row) =>
                row.filter((_, index) => index !== columnIndex),
            ),
        });
    }

    function renderFormula(block: GrammarFormulaBlock) {
        const formulas = block.formulas ?? {
            positive: block.formula ?? "",
            negative: "",
            question: "",
        };

        const examples = block.examples ?? [];

        return (
            <>
                <div className={styles.field}>
                    <label>Heading</label>
                    <input
                        value={block.heading ?? ""}
                        onChange={(event) =>
                            updateBlock(block.id, {
                                heading: event.target.value,
                            })
                        }
                        placeholder="e.g. How to form the Present Perfect"
                    />
                </div>

                <div className={styles.field}>
                    <label>Positive</label>
                    <input
                        value={formulas.positive ?? ""}
                        onChange={(event) =>
                            updateBlock(block.id, {
                                formulas: {
                                    ...formulas,
                                    positive: event.target.value,
                                },
                            })
                        }
                        placeholder="e.g. Subject + have/has + past participle (V3)"
                    />
                </div>

                <div className={styles.field}>
                    <label>Negative</label>
                    <input
                        value={formulas.negative ?? ""}
                        onChange={(event) =>
                            updateBlock(block.id, {
                                formulas: {
                                    ...formulas,
                                    negative: event.target.value,
                                },
                            })
                        }
                        placeholder="e.g. Subject + haven't/hasn't + V3"
                    />
                </div>

                <div className={styles.field}>
                    <label>Question</label>
                    <input
                        value={formulas.question ?? ""}
                        onChange={(event) =>
                            updateBlock(block.id, {
                                formulas: {
                                    ...formulas,
                                    question: event.target.value,
                                },
                            })
                        }
                        placeholder="e.g. Have/Has + subject + V3?"
                    />
                </div>

                <div className={styles.field}>
                    <label>Explanation</label>
                    <textarea
                        value={block.explanation ?? ""}
                        onChange={(event) =>
                            updateBlock(block.id, {
                                explanation: event.target.value,
                            })
                        }
                        placeholder="Explain how to use the three forms..."
                        rows={3}
                    />
                </div>

                <div className={styles.field}>
                    <label>Examples</label>
                    <p className={styles.hint}>
                        Add English sentences and their Russian translations.
                    </p>

                    {examples.map((item, itemIndex) => (
                        <div
                            className={styles.item}
                            key={itemIndex}>
                            <div className={styles.field}>
                                <label>English</label>
                                <input
                                    value={item.english}
                                    onChange={(event) =>
                                        updateFormulaExample(
                                            block,
                                            itemIndex,
                                            "english",
                                            event.target.value,
                                        )
                                    }
                                    placeholder="I've finished my work."
                                />
                            </div>

                            <div className={styles.field}>
                                <label>Translation</label>
                                <input
                                    value={item.translation}
                                    onChange={(event) =>
                                        updateFormulaExample(
                                            block,
                                            itemIndex,
                                            "translation",
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Я закончил(а) работу."
                                />
                            </div>

                            <button
                                type="button"
                                className={styles.textButton}
                                disabled={examples.length <= 1}
                                onClick={() =>
                                    updateBlock(block.id, {
                                        examples: examples.filter(
                                            (_, index) => index !== itemIndex,
                                        ),
                                    })
                                }>
                                Remove example
                            </button>
                        </div>
                    ))}

                    <button
                        type="button"
                        className={styles.addItemButton}
                        onClick={() =>
                            updateBlock(block.id, {
                                examples: [
                                    ...examples,
                                    { english: "", translation: "" },
                                ],
                            })
                        }>
                        + Add example
                    </button>
                </div>
            </>
        );
    }

    function renderBlockCard(
        block: GrammarTheoryBlock,
        index: number,
        total: number,
    ) {
        return (
            <article
                className={styles.block}
                key={block.id}>
                <div className={styles.blockHeader}>
                    <div className={styles.blockTitle}>
                        <span className={styles.blockNumber}>{index + 1}</span>
                        <h4>{getBlockTitle(block.type)}</h4>
                    </div>

                    <div className={styles.blockActions}>
                        <button
                            type="button"
                            onClick={() => moveTheoryBlock(index, -1)}
                            disabled={index === 0}
                            aria-label="Move block up">
                            ↑
                        </button>

                        <button
                            type="button"
                            onClick={() => moveTheoryBlock(index, 1)}
                            disabled={index === total - 1}
                            aria-label="Move block down">
                            ↓
                        </button>

                        <button
                            type="button"
                            className={styles.removeButton}
                            onClick={() => removeBlock(block.id)}>
                            Remove
                        </button>
                    </div>
                </div>

                <div className={styles.blockBody}>
                    {block.type === "explanation" && (
                        <>
                            <div className={styles.field}>
                                <label>Heading</label>
                                <input
                                    value={block.heading}
                                    onChange={(event) =>
                                        updateBlock(block.id, {
                                            heading: event.target.value,
                                        })
                                    }
                                    placeholder="e.g. What is Present Perfect?"
                                />
                            </div>

                            <div className={styles.field}>
                                <label>Explanation</label>
                                <textarea
                                    value={block.text}
                                    onChange={(event) =>
                                        updateBlock(block.id, {
                                            text: event.target.value,
                                        })
                                    }
                                    placeholder="Explain the grammar rule..."
                                    rows={5}
                                />
                            </div>
                        </>
                    )}

                    {block.type === "formula" && renderFormula(block)}

                    {block.type === "examples" && (
                        <>
                            <p className={styles.hint}>
                                Add English sentences and their translations.
                            </p>

                            {block.items.map((item, itemIndex) => (
                                <div
                                    className={styles.item}
                                    key={itemIndex}>
                                    <div className={styles.field}>
                                        <label>English</label>
                                        <input
                                            value={item.english}
                                            onChange={(event) =>
                                                updateExample(
                                                    block,
                                                    itemIndex,
                                                    "english",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="I have finished my work."
                                        />
                                    </div>

                                    <div className={styles.field}>
                                        <label>Translation</label>
                                        <input
                                            value={item.translation}
                                            onChange={(event) =>
                                                updateExample(
                                                    block,
                                                    itemIndex,
                                                    "translation",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Я закончил свою работу."
                                        />
                                    </div>

                                    <div className={styles.field}>
                                        <label>Comment</label>
                                        <input
                                            value={item.note}
                                            onChange={(event) =>
                                                updateExample(
                                                    block,
                                                    itemIndex,
                                                    "note",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Optional explanation"
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        className={styles.textButton}
                                        disabled={block.items.length <= 1}
                                        onClick={() =>
                                            updateBlock(block.id, {
                                                items: block.items.filter(
                                                    (_, idx) =>
                                                        idx !== itemIndex,
                                                ),
                                            })
                                        }>
                                        Remove example
                                    </button>
                                </div>
                            ))}

                            <button
                                type="button"
                                className={styles.addItemButton}
                                onClick={() =>
                                    updateBlock(block.id, {
                                        items: [
                                            ...block.items,
                                            {
                                                english: "",
                                                translation: "",
                                                note: "",
                                            },
                                        ],
                                    })
                                }>
                                + Add example
                            </button>
                        </>
                    )}

                    {block.type === "comparison" && (
                        <div className={styles.comparisonGrid}>
                            <div className={styles.field}>
                                <label>First construction</label>
                                <input
                                    value={block.leftTitle}
                                    onChange={(event) =>
                                        updateBlock(block.id, {
                                            leftTitle: event.target.value,
                                        })
                                    }
                                    placeholder="e.g. Present Perfect"
                                />
                                <textarea
                                    value={block.leftText}
                                    onChange={(event) =>
                                        updateBlock(block.id, {
                                            leftText: event.target.value,
                                        })
                                    }
                                    placeholder="Describe its use..."
                                    rows={4}
                                />
                            </div>

                            <div className={styles.field}>
                                <label>Second construction</label>
                                <input
                                    value={block.rightTitle}
                                    onChange={(event) =>
                                        updateBlock(block.id, {
                                            rightTitle: event.target.value,
                                        })
                                    }
                                    placeholder="e.g. Past Simple"
                                />
                                <textarea
                                    value={block.rightText}
                                    onChange={(event) =>
                                        updateBlock(block.id, {
                                            rightText: event.target.value,
                                        })
                                    }
                                    placeholder="Describe its use..."
                                    rows={4}
                                />
                            </div>
                        </div>
                    )}

                    {block.type === "table" && (
                        <>
                            <p className={styles.hint}>
                                Enter column headings and table cells.
                            </p>

                            <div className={styles.tableWrapper}>
                                <table className={styles.editorTable}>
                                    <thead>
                                        <tr>
                                            {block.columns.map(
                                                (column, columnIndex) => (
                                                    <th key={columnIndex}>
                                                        <input
                                                            value={column}
                                                            onChange={(event) =>
                                                                updateTableColumn(
                                                                    block,
                                                                    columnIndex,
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            aria-label={`Column ${columnIndex + 1} heading`}
                                                        />

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeTableColumn(
                                                                    block,
                                                                    columnIndex,
                                                                )
                                                            }
                                                            disabled={
                                                                block.columns
                                                                    .length <= 1
                                                            }
                                                            aria-label="Remove column">
                                                            ×
                                                        </button>
                                                    </th>
                                                ),
                                            )}
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {block.rows.map((row, rowIndex) => (
                                            <tr key={rowIndex}>
                                                {row.map(
                                                    (cell, columnIndex) => (
                                                        <td key={columnIndex}>
                                                            <input
                                                                value={cell}
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    updateTableCell(
                                                                        block,
                                                                        rowIndex,
                                                                        columnIndex,
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}`}
                                                            />
                                                        </td>
                                                    ),
                                                )}

                                                <td>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeTableRow(
                                                                block,
                                                                rowIndex,
                                                            )
                                                        }
                                                        disabled={
                                                            block.rows.length <=
                                                            1
                                                        }
                                                        aria-label="Remove row">
                                                        ×
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className={styles.inlineActions}>
                                <button
                                    type="button"
                                    className={styles.addItemButton}
                                    onClick={() => addTableRow(block)}>
                                    + Add row
                                </button>

                                <button
                                    type="button"
                                    className={styles.addItemButton}
                                    onClick={() => addTableColumn(block)}>
                                    + Add column
                                </button>
                            </div>
                        </>
                    )}

                    {block.type === "common-mistakes" && (
                        <>
                            <p className={styles.hint}>
                                Show a common mistake, the correct version and
                                why it is correct.
                            </p>

                            {block.items.map((item, itemIndex) => (
                                <div
                                    className={styles.item}
                                    key={itemIndex}>
                                    <div className={styles.field}>
                                        <label>Incorrect</label>
                                        <input
                                            value={item.incorrect}
                                            onChange={(event) =>
                                                updateMistake(
                                                    block,
                                                    itemIndex,
                                                    "incorrect",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="e.g. She have finished."
                                        />
                                    </div>

                                    <div className={styles.field}>
                                        <label>Correct</label>
                                        <input
                                            value={item.correct}
                                            onChange={(event) =>
                                                updateMistake(
                                                    block,
                                                    itemIndex,
                                                    "correct",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="e.g. She has finished."
                                        />
                                    </div>

                                    <div className={styles.field}>
                                        <label>Explanation</label>
                                        <textarea
                                            value={item.explanation}
                                            onChange={(event) =>
                                                updateMistake(
                                                    block,
                                                    itemIndex,
                                                    "explanation",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Explain the mistake..."
                                            rows={2}
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        className={styles.textButton}
                                        disabled={block.items.length <= 1}
                                        onClick={() =>
                                            updateBlock(block.id, {
                                                items: block.items.filter(
                                                    (_, idx) =>
                                                        idx !== itemIndex,
                                                ),
                                            })
                                        }>
                                        Remove mistake
                                    </button>
                                </div>
                            ))}

                            <button
                                type="button"
                                className={styles.addItemButton}
                                onClick={() =>
                                    updateBlock(block.id, {
                                        items: [
                                            ...block.items,
                                            {
                                                incorrect: "",
                                                correct: "",
                                                explanation: "",
                                            },
                                        ],
                                    })
                                }>
                                + Add mistake
                            </button>
                        </>
                    )}

                    {block.type === "note" && (
                        <div className={styles.field}>
                            <label>Note</label>
                            <textarea
                                value={block.text}
                                onChange={(event) =>
                                    updateBlock(block.id, {
                                        text: event.target.value,
                                    })
                                }
                                placeholder="Add a useful reminder or tip..."
                                rows={3}
                            />
                        </div>
                    )}
                </div>
            </article>
        );
    }

    return (
        <section className={styles.editor}>
            <div className={styles.editorHeader}>
                <div>
                    <h3>Lesson content</h3>
                    <p>
                        Theory blocks appear first. Practice exercises are
                        managed separately below.
                    </p>
                </div>
            </div>

            <div className={styles.section}>
                <div className={styles.sectionTitleRow}>
                    <h4>Theory</h4>
                    <span className={styles.sectionCount}>
                        {theoryBlocks.length}
                    </span>
                </div>

                {theoryBlocks.length === 0 ? (
                    <div className={styles.emptyState}>
                        <p>No theory blocks yet.</p>
                        <span>
                            Start with an explanation, formula, or examples.
                        </span>
                    </div>
                ) : (
                    <div className={styles.blocks}>
                        {theoryBlocks.map((block, index) =>
                            renderBlockCard(block, index, theoryBlocks.length),
                        )}
                    </div>
                )}

                <div className={styles.addChips}>
                    {THEORY_BLOCK_OPTIONS.map((option) => (
                        <button
                            key={option.type}
                            type="button"
                            className={styles.addChip}
                            onClick={() => addTheoryBlock(option.type)}>
                            + {option.label}
                        </button>
                    ))}
                </div>
            </div>

            <GrammarExercisesEditor
                blocks={newExerciseBlocks}
                onChange={(updatedBlocks) =>
                    emitChange(theoryBlocks, updatedBlocks)
                }
            />
        </section>
    );
}
