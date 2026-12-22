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
    "fill-in-the-blank",
    "error-correction",
    "matching",
] as const;

export type GrammarBlockType = (typeof GRAMMAR_BLOCK_TYPES)[number];

export type GrammarExample = {
    english: string;
    translation: string;
    note: string;
};

export type GrammarFormulaExample = {
    english: string;
    translation: string;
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
    heading?: string;
    formulas?: {
        positive?: string;
        negative?: string;
        question?: string;
    };
    explanation?: string;
    examples?: string | GrammarFormulaExample[];

    // Legacy field: kept to support previously saved Formula blocks.
    formula?: string;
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

export type GrammarFillInTheBlankOption = {
    id: string;
    text: string;
};

export type GrammarFillInTheBlankItem = {
    id: string;
    sentence: string;
    options: GrammarFillInTheBlankOption[];
    correctOptionId: string;
    explanation?: string;
};

export type GrammarFillInTheBlankBlock = GrammarBlockBase & {
    type: "fill-in-the-blank";
    items: GrammarFillInTheBlankItem[];
};

export type GrammarErrorCorrectionItem = {
    id: string;
    incorrect: string;
    correct: string;
    explanation?: string;
};

export type GrammarErrorCorrectionBlock = GrammarBlockBase & {
    type: "error-correction";
    items: GrammarErrorCorrectionItem[];
};

export type GrammarMatchingPair = {
    id: string;
    left: string;
    right: string;
};

export type GrammarMatchingBlock = GrammarBlockBase & {
    type: "matching";
    pairs: GrammarMatchingPair[];
};

export type GrammarTheoryBlock =
    | GrammarExplanationBlock
    | GrammarFormulaBlock
    | GrammarExamplesBlock
    | GrammarComparisonBlock
    | GrammarTableBlock
    | GrammarCommonMistakesBlock
    | GrammarNoteBlock;

export type GrammarNewExerciseBlock =
    | GrammarFillInTheBlankBlock
    | GrammarErrorCorrectionBlock
    | GrammarMatchingBlock;

export type GrammarContentBlock = GrammarTheoryBlock | GrammarNewExerciseBlock;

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
