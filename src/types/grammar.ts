export const GRAMMAR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type GrammarLevel = (typeof GRAMMAR_LEVELS)[number];

export const GRAMMAR_BLOCK_TYPES = [
    "explanation",
    "formula",
    "examples",
    "comparison",
    "table",
    "common-mistakes",
    "note",
    "exercise",
] as const;

export type GrammarBlockType = (typeof GRAMMAR_BLOCK_TYPES)[number];

export type GrammarExample = {
    english: string;
    translation: string;
    note: string;
};

export type GrammarMistake = {
    incorrect: string;
    correct: string;
    explanation: string;
};

type GrammarBlockBase = {
    id: string;
};

export type GrammarExplanationBlock = GrammarBlockBase & {
    type: "explanation";
    heading: string;
    text: string;
};

export type GrammarFormulaBlock = GrammarBlockBase & {
    type: "formula";
    formula: string;
    explanation: string;
};

export type GrammarExamplesBlock = GrammarBlockBase & {
    type: "examples";
    items: GrammarExample[];
};

export type GrammarComparisonBlock = GrammarBlockBase & {
    type: "comparison";
    leftTitle: string;
    leftText: string;
    rightTitle: string;
    rightText: string;
};

export type GrammarTableBlock = GrammarBlockBase & {
    type: "table";
    columns: string[];
    rows: string[][];
};

export type GrammarCommonMistakesBlock = GrammarBlockBase & {
    type: "common-mistakes";
    items: GrammarMistake[];
};

export type GrammarNoteBlock = GrammarBlockBase & {
    type: "note";
    text: string;
};

export type GrammarExerciseBlock = GrammarBlockBase & {
    type: "exercise";
    prompt: string;
    answer: string;
    explanation: string;
};

export type GrammarContentBlock =
    | GrammarExplanationBlock
    | GrammarFormulaBlock
    | GrammarExamplesBlock
    | GrammarComparisonBlock
    | GrammarTableBlock
    | GrammarCommonMistakesBlock
    | GrammarNoteBlock
    | GrammarExerciseBlock;

export type GrammarTopic = {
    id: number;
    title: string;
    level: GrammarLevel;
    description: string | null;
    content: GrammarContentBlock[];
    created_at: string;
    updated_at: string;
};

export type GrammarTopicInput = {
    title: string;
    level: GrammarLevel;
    description: string | null;
    content: GrammarContentBlock[];
};

export type GrammarTopicUpdate = Partial<GrammarTopicInput>;
