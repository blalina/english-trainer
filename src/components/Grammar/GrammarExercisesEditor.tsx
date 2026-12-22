import type {
    GrammarNewExerciseBlock,
    GrammarFillInTheBlankBlock,
    GrammarErrorCorrectionBlock,
    GrammarMatchingBlock,
} from "../../types/grammar";
import styles from "./GrammarExercisesEditor.module.css";

type GrammarExercisesEditorProps = {
    blocks: GrammarNewExerciseBlock[];
    onChange: (blocks: GrammarNewExerciseBlock[]) => void;
};

const EXERCISE_OPTIONS = [
    { type: "fill-in-the-blank", label: "Fill in the blank" },
    { type: "error-correction", label: "Error correction" },
    { type: "matching", label: "Matching" },
] as const;

function createId(): string {
    return crypto.randomUUID();
}

function createExercise(
    type: GrammarNewExerciseBlock["type"],
): GrammarNewExerciseBlock {
    const id = createId();

    switch (type) {
        case "fill-in-the-blank":
            return {
                id,
                type,
                items: [
                    {
                        id: createId(),
                        sentence: "",
                        options: [
                            { id: createId(), text: "" },
                            { id: createId(), text: "" },
                            { id: createId(), text: "" },
                        ],
                        correctOptionId: "",
                        explanation: "",
                    },
                ],
            };

        case "error-correction":
            return {
                id,
                type,
                items: [
                    {
                        id: createId(),
                        incorrect: "",
                        correct: "",
                        explanation: "",
                    },
                ],
            };

        case "matching":
            return {
                id,
                type,
                pairs: [
                    { id: createId(), left: "", right: "" },
                    { id: createId(), left: "", right: "" },
                ],
            };
    }
}

function getExerciseTitle(block: GrammarNewExerciseBlock): string {
    switch (block.type) {
        case "fill-in-the-blank":
            return "Fill in the blank";
        case "error-correction":
            return "Error correction";
        case "matching":
            return "Matching";
    }
}

export function GrammarExercisesEditor({
    blocks,
    onChange,
}: GrammarExercisesEditorProps) {
    function addExercise(type: GrammarNewExerciseBlock["type"]) {
        onChange([...blocks, createExercise(type)]);
    }

    function updateExercise(updatedBlock: GrammarNewExerciseBlock) {
        onChange(
            blocks.map((block) =>
                block.id === updatedBlock.id ? updatedBlock : block,
            ),
        );
    }

    function removeExercise(id: string) {
        onChange(blocks.filter((block) => block.id !== id));
    }

    function moveExercise(index: number, direction: -1 | 1) {
        const targetIndex = index + direction;

        if (targetIndex < 0 || targetIndex >= blocks.length) {
            return;
        }

        const updated = [...blocks];

        [updated[index], updated[targetIndex]] = [
            updated[targetIndex],
            updated[index],
        ];

        onChange(updated);
    }

    function renderFillInTheBlank(block: GrammarFillInTheBlankBlock) {
        return (
            <>
                {block.items.map((item, itemIndex) => (
                    <div
                        className={styles.item}
                        key={item.id}>
                        <div className={styles.itemHeader}>
                            <strong>Task {itemIndex + 1}</strong>

                            <button
                                type="button"
                                className={styles.removeButton}
                                disabled={block.items.length <= 1}
                                onClick={() =>
                                    updateExercise({
                                        ...block,
                                        items: block.items.filter(
                                            (current) => current.id !== item.id,
                                        ),
                                    })
                                }>
                                Remove task
                            </button>
                        </div>

                        <div className={styles.field}>
                            <label>Sentence with a blank (use ___)</label>
                            <textarea
                                required
                                value={item.sentence}
                                onChange={(event) =>
                                    updateExercise({
                                        ...block,
                                        items: block.items.map((current) =>
                                            current.id === item.id
                                                ? {
                                                      ...current,
                                                      sentence:
                                                          event.target.value,
                                                  }
                                                : current,
                                        ),
                                    })
                                }
                                placeholder="I ___ to London three times."
                                rows={2}
                            />
                        </div>

                        <div className={styles.field}>
                            <label>Answer options</label>

                            {item.options.map((option, optionIndex) => (
                                <div
                                    className={styles.optionRow}
                                    key={option.id}>
                                    <span>{optionIndex + 1}.</span>

                                    <input
                                        required
                                        value={option.text}
                                        onChange={(event) =>
                                            updateExercise({
                                                ...block,
                                                items: block.items.map(
                                                    (current) =>
                                                        current.id === item.id
                                                            ? {
                                                                  ...current,
                                                                  options:
                                                                      current.options.map(
                                                                          (
                                                                              currentOption,
                                                                          ) =>
                                                                              currentOption.id ===
                                                                              option.id
                                                                                  ? {
                                                                                        ...currentOption,
                                                                                        text: event
                                                                                            .target
                                                                                            .value,
                                                                                    }
                                                                                  : currentOption,
                                                                      ),
                                                              }
                                                            : current,
                                                ),
                                            })
                                        }
                                        placeholder={`Option ${optionIndex + 1}`}
                                    />
                                </div>
                            ))}
                        </div>

                        <div className={styles.field}>
                            <label>Correct answer</label>

                            <select
                                required
                                value={item.correctOptionId}
                                onChange={(event) =>
                                    updateExercise({
                                        ...block,
                                        items: block.items.map((current) =>
                                            current.id === item.id
                                                ? {
                                                      ...current,
                                                      correctOptionId:
                                                          event.target.value,
                                                  }
                                                : current,
                                        ),
                                    })
                                }>
                                <option value="">Select correct option</option>

                                {item.options.map((option, optionIndex) => (
                                    <option
                                        key={option.id}
                                        value={option.id}>
                                        Option {optionIndex + 1}
                                        {option.text ? ` — ${option.text}` : ""}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className={styles.field}>
                            <label>Explanation (optional)</label>
                            <textarea
                                value={item.explanation ?? ""}
                                onChange={(event) =>
                                    updateExercise({
                                        ...block,
                                        items: block.items.map((current) =>
                                            current.id === item.id
                                                ? {
                                                      ...current,
                                                      explanation:
                                                          event.target.value,
                                                  }
                                                : current,
                                        ),
                                    })
                                }
                                placeholder="Explain why this answer is correct..."
                                rows={2}
                            />
                        </div>
                    </div>
                ))}

                <button
                    type="button"
                    className={styles.addButton}
                    onClick={() =>
                        updateExercise({
                            ...block,
                            items: [
                                ...block.items,
                                {
                                    id: createId(),
                                    sentence: "",
                                    options: [
                                        { id: createId(), text: "" },
                                        { id: createId(), text: "" },
                                        { id: createId(), text: "" },
                                    ],
                                    correctOptionId: "",
                                    explanation: "",
                                },
                            ],
                        })
                    }>
                    + Add task
                </button>
            </>
        );
    }

    function renderErrorCorrection(block: GrammarErrorCorrectionBlock) {
        return (
            <>
                {block.items.map((item, itemIndex) => (
                    <div
                        className={styles.item}
                        key={item.id}>
                        <div className={styles.itemHeader}>
                            <strong>Task {itemIndex + 1}</strong>

                            <button
                                type="button"
                                className={styles.removeButton}
                                disabled={block.items.length <= 1}
                                onClick={() =>
                                    updateExercise({
                                        ...block,
                                        items: block.items.filter(
                                            (current) => current.id !== item.id,
                                        ),
                                    })
                                }>
                                Remove task
                            </button>
                        </div>

                        <div className={styles.field}>
                            <label>Incorrect sentence</label>
                            <textarea
                                required
                                value={item.incorrect}
                                onChange={(event) =>
                                    updateExercise({
                                        ...block,
                                        items: block.items.map((current) =>
                                            current.id === item.id
                                                ? {
                                                      ...current,
                                                      incorrect:
                                                          event.target.value,
                                                  }
                                                : current,
                                        ),
                                    })
                                }
                                placeholder="She have finished her work."
                                rows={2}
                            />
                        </div>

                        <div className={styles.field}>
                            <label>Correct sentence</label>
                            <textarea
                                required
                                value={item.correct}
                                onChange={(event) =>
                                    updateExercise({
                                        ...block,
                                        items: block.items.map((current) =>
                                            current.id === item.id
                                                ? {
                                                      ...current,
                                                      correct:
                                                          event.target.value,
                                                  }
                                                : current,
                                        ),
                                    })
                                }
                                placeholder="She has finished her work."
                                rows={2}
                            />
                        </div>

                        <div className={styles.field}>
                            <label>Explanation (optional)</label>
                            <textarea
                                value={item.explanation}
                                onChange={(event) =>
                                    updateExercise({
                                        ...block,
                                        items: block.items.map((current) =>
                                            current.id === item.id
                                                ? {
                                                      ...current,
                                                      explanation:
                                                          event.target.value,
                                                  }
                                                : current,
                                        ),
                                    })
                                }
                                placeholder="Explain the correction..."
                                rows={2}
                            />
                        </div>
                    </div>
                ))}

                <button
                    type="button"
                    className={styles.addButton}
                    onClick={() =>
                        updateExercise({
                            ...block,
                            items: [
                                ...block.items,
                                {
                                    id: createId(),
                                    incorrect: "",
                                    correct: "",
                                    explanation: "",
                                },
                            ],
                        })
                    }>
                    + Add task
                </button>
            </>
        );
    }

    function renderMatching(block: GrammarMatchingBlock) {
        return (
            <>
                {block.pairs.map((pair, pairIndex) => (
                    <div
                        className={styles.item}
                        key={pair.id}>
                        <div className={styles.itemHeader}>
                            <strong>Pair {pairIndex + 1}</strong>

                            <button
                                type="button"
                                className={styles.removeButton}
                                disabled={block.pairs.length <= 2}
                                onClick={() =>
                                    updateExercise({
                                        ...block,
                                        pairs: block.pairs.filter(
                                            (current) => current.id !== pair.id,
                                        ),
                                    })
                                }>
                                Remove pair
                            </button>
                        </div>

                        <div className={styles.field}>
                            <label>Left side</label>
                            <input
                                required
                                value={pair.left}
                                onChange={(event) =>
                                    updateExercise({
                                        ...block,
                                        pairs: block.pairs.map((current) =>
                                            current.id === pair.id
                                                ? {
                                                      ...current,
                                                      left: event.target.value,
                                                  }
                                                : current,
                                        ),
                                    })
                                }
                                placeholder="e.g. Present Perfect"
                            />
                        </div>

                        <div className={styles.field}>
                            <label>Right side</label>
                            <input
                                required
                                value={pair.right}
                                onChange={(event) =>
                                    updateExercise({
                                        ...block,
                                        pairs: block.pairs.map((current) =>
                                            current.id === pair.id
                                                ? {
                                                      ...current,
                                                      right: event.target.value,
                                                  }
                                                : current,
                                        ),
                                    })
                                }
                                placeholder="e.g. An action connected to the present"
                            />
                        </div>
                    </div>
                ))}

                <button
                    type="button"
                    className={styles.addButton}
                    onClick={() =>
                        updateExercise({
                            ...block,
                            pairs: [
                                ...block.pairs,
                                { id: createId(), left: "", right: "" },
                            ],
                        })
                    }>
                    + Add pair
                </button>
            </>
        );
    }

    return (
        <section className={styles.section}>
            <div className={styles.sectionHeader}>
                <div>
                    <h4>Exercises</h4>
                    <span className={styles.hint}>
                        Exercises appear after all theory blocks.
                    </span>
                </div>

                <span className={styles.count}>{blocks.length}</span>
            </div>

            {blocks.length === 0 ? (
                <div className={styles.emptyState}>
                    <strong>No exercises yet</strong>
                    <p>Choose an exercise type to add practice tasks.</p>
                </div>
            ) : (
                <div className={styles.blocks}>
                    {blocks.map((block, index) => (
                        <article
                            className={styles.exercise}
                            key={block.id}>
                            <header className={styles.exerciseHeader}>
                                <strong>
                                    {index + 1}. {getExerciseTitle(block)}
                                </strong>

                                <div className={styles.actions}>
                                    <button
                                        type="button"
                                        onClick={() => moveExercise(index, -1)}
                                        disabled={index === 0}
                                        aria-label="Move exercise up">
                                        ↑
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => moveExercise(index, 1)}
                                        disabled={index === blocks.length - 1}
                                        aria-label="Move exercise down">
                                        ↓
                                    </button>

                                    <button
                                        type="button"
                                        className={styles.removeButton}
                                        onClick={() =>
                                            removeExercise(block.id)
                                        }>
                                        Remove
                                    </button>
                                </div>
                            </header>

                            <div className={styles.exerciseBody}>
                                {block.type === "fill-in-the-blank" &&
                                    renderFillInTheBlank(block)}

                                {block.type === "error-correction" &&
                                    renderErrorCorrection(block)}

                                {block.type === "matching" &&
                                    renderMatching(block)}
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <div className={styles.addOptions}>
                {EXERCISE_OPTIONS.map((option) => (
                    <button
                        type="button"
                        className={styles.addButton}
                        key={option.type}
                        onClick={() => addExercise(option.type)}>
                        + {option.label}
                    </button>
                ))}
            </div>
        </section>
    );
}
