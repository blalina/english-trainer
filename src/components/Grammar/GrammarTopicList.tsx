import { Link } from "react-router-dom";

import type { GrammarTopic } from "../../types/grammar";

import styles from "./GrammarTopicList.module.css";

type GrammarTopicListProps = {
    topics: GrammarTopic[];
};

export function GrammarTopicList({ topics }: GrammarTopicListProps) {
    if (topics.length === 0) {
        return (
            <div className={styles.emptyState}>
                <h2>No grammar topics yet</h2>

                <p>
                    Add your first topic to start building your personal grammar
                    library.
                </p>
            </div>
        );
    }

    return (
        <div className={styles.list}>
            {topics.map((topic) => (
                <Link
                    to={`/grammar/${topic.id}`}
                    className={styles.card}
                    key={topic.id}>
                    <div className={styles.cardHeader}>
                        <h2>{topic.title}</h2>

                        <span className={styles.level}>{topic.level}</span>
                    </div>

                    {topic.description && (
                        <p className={styles.description}>
                            {topic.description}
                        </p>
                    )}

                    <span className={styles.openLabel}>Open lesson →</span>
                </Link>
            ))}
        </div>
    );
}
