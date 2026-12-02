import type { Word, WordInput, WordUpdate } from "../types/word";

const API_URL = "/api/words";

type ApiError = {
    error?: string;
    message?: string;
};

async function handleResponseError(response: Response): Promise<void> {
    let errorData: ApiError = {};

    try {
        errorData = (await response.json()) as ApiError;
    } catch {
        // Сервер вернул ответ, который не удалось прочитать как JSON.
    }

    if (errorData.error || errorData.message) {
        throw new Error(errorData.error ?? errorData.message);
    }

    switch (response.status) {
        case 400:
            throw new Error("Некорректные данные. Проверь введённые значения.");

        case 404:
            throw new Error("Слово не найдено. Возможно, оно уже удалено.");

        case 409:
            throw new Error("Это английское слово уже есть в твоём словаре.");

        case 413:
            throw new Error("Переданные данные слишком большие.");

        case 415:
            throw new Error("Неподдерживаемый формат данных.");

        case 500:
            throw new Error(
                "Внутренняя ошибка сервера. Попробуй ещё раз позже.",
            );

        default:
            throw new Error(
                `Не удалось выполнить операцию. Код ошибки: ${response.status}.`,
            );
    }
}

// Получить все слова
export async function getWords(): Promise<Word[]> {
    const response = await fetch(API_URL);

    if (!response.ok) {
        await handleResponseError(response);
    }

    return response.json();
}

// Добавить слово
export async function createWord(data: WordInput): Promise<Word> {
    const response = await fetch(API_URL, {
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

// Частично обновить слово
export async function updateWord(id: number, data: WordUpdate): Promise<Word> {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PATCH",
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

// Удалить слово
export async function removeWord(id: number): Promise<void> {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
    });

    if (!response.ok) {
        await handleResponseError(response);
    }
}
