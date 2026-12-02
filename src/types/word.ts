export type Word = {
    id: number;
    word: string;
    translation: string;
    pronunciation: string | null;
    audio_path: string | null;
    part_of_speech: string | null;
    created_at: string;
};

export type WordInput = {
    word: string;
    translation: string;
    pronunciation?: string | null;
    audio_path?: string | null;
    part_of_speech?: string | null;
};

export type WordUpdate = Partial<WordInput>;

// Что изменилось:
// - Word описывает полную запись, которую получаем из базы.
// - WordInput описывает данные при добавлении.
// - WordUpdate описывает данные при редактировании отдельных ячеек. Например, можно отправить только { pronunciation: "/əˈkʌmplɪʃ/" }, не передавая остальные поля.
// - null означает, что значение пока не заполнено.
// - audio_path оставляем в типе заранее, хотя загрузку аудио будем делать позже.
