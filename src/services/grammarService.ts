import type {
    GrammarTopic,
    GrammarTopicInput,
    GrammarTopicUpdate,
} from "../types/grammar";

const API_URL = "/api/grammar/topics";

type ApiError = {
    message?: string;
    error?: string;
};

async function handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
        const errorData = (await response
            .json()
            .catch(() => null)) as ApiError | null;

        throw new Error(
            errorData?.message ??
                errorData?.error ??
                `Ошибка запроса: ${response.status}`,
        );
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json() as Promise<T>;
}

// Получить все темы
export async function getGrammarTopics(): Promise<GrammarTopic[]> {
    const response = await fetch(API_URL);

    return handleResponse<GrammarTopic[]>(response);
}

// Получить одну тему
export async function getGrammarTopic(id: number): Promise<GrammarTopic> {
    const response = await fetch(`${API_URL}/${id}`);

    return handleResponse<GrammarTopic>(response);
}

// Создать тему
export async function createGrammarTopic(
    input: GrammarTopicInput,
): Promise<GrammarTopic> {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
    });

    return handleResponse<GrammarTopic>(response);
}

// Изменить тему
export async function updateGrammarTopic(
    id: number,
    updates: GrammarTopicUpdate,
): Promise<GrammarTopic> {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(updates),
    });

    return handleResponse<GrammarTopic>(response);
}

// Удалить тему
export async function removeGrammarTopic(id: number): Promise<void> {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
    });

    return handleResponse<void>(response);
}
