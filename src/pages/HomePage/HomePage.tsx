import { Link } from "react-router-dom";
import styles from "./HomePage.module.css";

const sections = [
    {
        id: "dictionary",
        title: "Dictionary",
        description: "Manage your vocabulary and expressions.",
        path: "/dictionary",
    },
    {
        id: "grammar",
        title: "Grammar",
        description: "Study grammar topics and practise using them.",
        path: "/grammar",
    },
    {
        id: "learning",
        title: "Learning",
        description: "Practise words and build your English skills.",
        path: "/learning",
    },
];

export function HomePage() {
    return (
        <main className={styles.homePage}>
            <div className={styles.homeContent}>
                <header className={styles.homeHeader}>
                    <span className={styles.eyebrow}>
                        PERSONAL LEARNING TOOL
                    </span>

                    <h1 className={styles.homeTitle}>
                        <span>English</span>
                        <span>Trainer.</span>
                    </h1>

                    <p className={styles.homeDescription}>
                        A simple way to make English part of your everyday life.
                    </p>
                </header>

                <section
                    className={styles.homeCards}
                    aria-label="Main sections">
                    {sections.map((section) => (
                        <Link
                            key={section.id}
                            to={section.path}
                            className={styles.homeCard}>
                            <div className={styles.cardContent}>
                                <h2 className={styles.cardTitle}>
                                    {section.title}
                                </h2>

                                <p className={styles.cardDescription}>
                                    {section.description}
                                </p>
                            </div>

                            <span
                                className={styles.cardArrow}
                                aria-hidden="true">
                                ↗
                            </span>
                        </Link>
                    ))}
                </section>
            </div>
        </main>
    );
}
