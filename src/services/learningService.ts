import type {
    WordProgress,
    FlashcardsSession,
    QuickReviewSession,
    WordBuilderSession,
    LearningAttemptInput,
    LearningAttemptResponse,
} from "../types/learning";

const API_URL = "/api/learning";

type ApiError = {
    error?: string;
    message?: string;
};

async function handleResponseError(response: Response): Promise<void> {
    let errorData: ApiError = {};

    try {
        errorData = (await response.json()) as ApiError;
    } catch {
        // Ответ сервера не удалось прочитать как JSON.
    }

    if (errorData.message) {
        throw new Error(errorData.message);
    }

    switch (response.status) {
        case 400:
            throw new Error("Некорректные данные запроса.");

        case 404:
            throw new Error("Запрашиваемые данные не найдены.");

        case 409:
            throw new Error(
                "Этот ID запроса уже использован для другой попытки.",
            );

        case 500:
            throw new Error("Ошибка сервера. Попробуй ещё раз позже.");

        default:
            throw new Error(
                `Не удалось выполнить запрос. Код ошибки: ${response.status}.`,
            );
    }
}

// Получить прогресс всех слов
export async function getLearningProgress(): Promise<WordProgress[]> {
    const response = await fetch(`${API_URL}/progress`);

    if (!response.ok) {
        await handleResponseError(response);
    }

    return response.json();
}

// Получить слова для текущей сессии Flashcards
export async function getFlashcardsSession(): Promise<FlashcardsSession> {
    const response = await fetch(`${API_URL}/flashcards/session`);

    if (!response.ok) {
        await handleResponseError(response);
    }

    return response.json();
}

// Получить слова для текущей сессии Translate
export async function getTranslateSession(): Promise<FlashcardsSession> {
    const response = await fetch(`${API_URL}/translate/session`);

    if (!response.ok) {
        await handleResponseError(response);
    }

    return response.json();
}

// Получить вопросы для текущей сессии Quick Review
export async function getQuickReviewSession(): Promise<QuickReviewSession> {
    const response = await fetch(`${API_URL}/quick-review/session`);

    if (!response.ok) {
        await handleResponseError(response);
    }

    return response.json();
}

// Получить задания для текущей сессии Word Builder
export async function getWordBuilderSession(): Promise<WordBuilderSession> {
    const response = await fetch(`${API_URL}/word-builder/session`);

    if (!response.ok) {
        await handleResponseError(response);
    }

    return response.json();
}

// Сохранить результат учебной попытки
export async function saveLearningAttempt(
    data: LearningAttemptInput,
): Promise<LearningAttemptResponse> {
    const response = await fetch(`${API_URL}/attempts`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        await handleResponseError(response);
    }

    return response.json();
}
