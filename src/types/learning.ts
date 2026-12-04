export type LearningStatus = "New" | "Learning" | "Review" | "Mastered";

export type Trainer =
    | "flashcards"
    | "translate"
    | "quick-review"
    | "word-builder";

export type WordProgress = {
    word_id: number;
    word: string;
    translation: string;
    pronunciation: string | null;
    part_of_speech: string | null;
    audio_path: string | null;

    status: LearningStatus;

    total_attempts: number;
    correct_answers: number;
    incorrect_answers: number;

    consecutive_correct: number;
    consecutive_incorrect: number;

    last_practiced: string | null;
    last_result: number | null;
    last_trainer: Trainer | null;

    next_review_at: string | null;
    mastered_interval_index: number;
};

export type FlashcardsSession = {
    words: WordProgress[];
    totalWords: number;
};

export type QuickReviewDirection = "english-to-russian" | "russian-to-english";

export type QuickReviewQuestion = {
    word_id: number;
    direction: QuickReviewDirection;
    prompt: string;
    correctAnswer: string;
    options: string[];
};

export type QuickReviewSession = {
    questions: QuickReviewQuestion[];
    totalWords: number;
};

export type ProgressStats = {
    word_id: number;
    status: LearningStatus;

    total_attempts: number;
    correct_answers: number;
    incorrect_answers: number;

    consecutive_correct: number;
    consecutive_incorrect: number;

    last_practiced: string | null;
    last_result: number | null;
    last_trainer: Trainer | null;
};

export type LearningAttemptInput = {
    wordId: number;
    trainer: Trainer;
    isCorrect: boolean;
    requestId?: string;
};

export type LearningAttemptResponse = {
    attemptId: number;
    duplicate: boolean;
    progress: ProgressStats;
};

export type WordBuilderToken = {
    id: string;
    text: string;
};

export type WordBuilderTask = {
    word_id: number;
    prompt: string;
    correctTokens: string[];
    availableTokens: WordBuilderToken[];
};

export type WordBuilderSession = {
    tasks: WordBuilderTask[];
    totalTasks: number;
};
