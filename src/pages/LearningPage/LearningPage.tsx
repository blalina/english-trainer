import { useNavigate } from "react-router-dom";
import styles from "./LearningPage.module.css";

const trainers = [
    {
        id: "flashcards",
        title: "Flashcards",
        description:
            "Learn words using flashcards and check how well you remember them.",
        path: "/learning/flashcards",
    },
    {
        id: "translate",
        title: "Translate",
        description: "Translate words from Russian into English.",
        path: "/learning/translate",
    },
    {
        id: "quick-review",
        title: "Quick Review",
        description: "Test your knowledge with a quick multiple-choice quiz.",
        path: "/learning/quick-review",
    },
    {
        id: "word-builder",
        title: "Word Builder",
        description:
            "Build English phrases by arranging words in the correct order.",
        path: "/learning/word-builder",
    },
];

export function LearningPage() {
    const navigate = useNavigate();

    return (
        <main className={styles.page}>
            <button
                className={styles.backButton}
                onClick={() => navigate("/")}>
                ← Home
            </button>

            <header className={styles.header}>
                <h1>Learning</h1>
                <p>Choose a trainer and start practising.</p>
            </header>

            <section className={styles.trainerGrid}>
                {trainers.map((trainer) => (
                    <button
                        key={trainer.id}
                        className={styles.trainerCard}
                        onClick={() => navigate(trainer.path)}>
                        <span className={styles.trainerTitle}>
                            {trainer.title}
                        </span>

                        <span className={styles.trainerDescription}>
                            {trainer.description}
                        </span>

                        <span className={styles.cardArrow}>→</span>
                    </button>
                ))}
            </section>
        </main>
    );
}
