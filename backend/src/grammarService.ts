import db from "./database.js";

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

export type GrammarContentBlock = Record<string, unknown> & {
    id: string;
    type: GrammarBlockType;
};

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

type GrammarTopicRow = {
    id: number;
    title: string;
    level: GrammarLevel;
    description: string | null;
    content_json: string;
    created_at: string;
    updated_at: string;
};

function mapGrammarTopic(row: GrammarTopicRow): GrammarTopic {
    let content: GrammarContentBlock[];

    try {
        const parsed: unknown = JSON.parse(row.content_json);
        content = Array.isArray(parsed)
            ? (parsed as GrammarContentBlock[])
            : [];
    } catch {
        content = [];
    }

    return {
        id: row.id,
        title: row.title,
        level: row.level,
        description: row.description,
        content,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

export function getGrammarTopics(): GrammarTopic[] {
    const rows = db
        .prepare(
            `
                SELECT *
                FROM grammar_topics
                ORDER BY updated_at DESC, id DESC
            `,
        )
        .all() as GrammarTopicRow[];

    return rows.map(mapGrammarTopic);
}

export function getGrammarTopicById(id: number): GrammarTopic | null {
    const row = db
        .prepare(
            `
                SELECT *
                FROM grammar_topics
                WHERE id = ?
            `,
        )
        .get(id) as GrammarTopicRow | undefined;

    return row ? mapGrammarTopic(row) : null;
}

export function createGrammarTopic(input: GrammarTopicInput): GrammarTopic {
    const result = db
        .prepare(
            `
                INSERT INTO grammar_topics (
                    title,
                    level,
                    description,
                    content_json
                )
                VALUES (?, ?, ?, ?)
            `,
        )
        .run(
            input.title,
            input.level,
            input.description,
            JSON.stringify(input.content),
        );

    const topic = getGrammarTopicById(Number(result.lastInsertRowid));

    if (!topic) {
        throw new Error("Failed to create grammar topic.");
    }

    return topic;
}

export function updateGrammarTopic(
    id: number,
    updates: GrammarTopicUpdate,
): GrammarTopic | null {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (updates.title !== undefined) {
        fields.push("title = ?");
        values.push(updates.title);
    }

    if (updates.level !== undefined) {
        fields.push("level = ?");
        values.push(updates.level);
    }

    if (updates.description !== undefined) {
        fields.push("description = ?");
        values.push(updates.description);
    }

    if (updates.content !== undefined) {
        fields.push("content_json = ?");
        values.push(JSON.stringify(updates.content));
    }

    if (fields.length === 0) {
        return getGrammarTopicById(id);
    }

    fields.push("updated_at = CURRENT_TIMESTAMP");
    values.push(id);

    db.prepare(
        `
            UPDATE grammar_topics
            SET ${fields.join(", ")}
            WHERE id = ?
        `,
    ).run(...values);

    return getGrammarTopicById(id);
}

export function deleteGrammarTopic(id: number): boolean {
    const result = db
        .prepare(
            `
                DELETE FROM grammar_topics
                WHERE id = ?
            `,
        )
        .run(id);

    return result.changes > 0;
}
