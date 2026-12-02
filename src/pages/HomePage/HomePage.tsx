import { Link } from "react-router-dom";
import styles from "./HomePage.module.css";

export function HomePage() {
    return (
        <main className={styles.homePage}>
            <header className={styles.homeHeader}>
                <span className={styles.eyebrow}>PERSONAL LEARNING TOOL</span>

                <h1>English Trainer</h1>

                <div className={styles.homeButtons}>
                    <Link
                        to="/dictionary"
                        className={styles.homeButton}>
                        Перейти в словарь
                    </Link>

                    <Link
                        to="/learning"
                        className={styles.homeButton}>
                        Learning
                    </Link>
                </div>
            </header>
        </main>
    );
}
