import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import styles from "./TrainerLayout.module.css";

type TrainerLayoutProps = {
    title: string;
    currentStep?: number;
    totalSteps?: number;
    headerActions?: ReactNode;
    progressLabel?: string;
    backTo?: string;
    backLabel?: string;
    children: ReactNode;
};

export function TrainerLayout({
    title,
    currentStep = 0,
    totalSteps = 0,
    headerActions,
    progressLabel = "Progress",
    backTo = "/learning",
    backLabel = "← Learning",
    children,
}: TrainerLayoutProps) {
    const navigate = useNavigate();

    const progress =
        totalSteps > 0 ? Math.min((currentStep / totalSteps) * 100, 100) : 0;

    return (
        <main className={styles.page}>
            <button
                type="button"
                className={styles.backButton}
                onClick={() => navigate(backTo)}>
                {backLabel}
            </button>

            <section className={styles.trainer}>
                <header className={styles.header}>
                    <h1>{title}</h1>

                    {totalSteps > 0 && (
                        <div className={styles.progressRow}>
                            <div className={styles.progressSection}>
                                <div className={styles.progressInfo}>
                                    <span>{progressLabel}</span>

                                    <span>
                                        {currentStep} / {totalSteps}
                                    </span>
                                </div>

                                <div
                                    className={styles.progressTrack}
                                    role="progressbar"
                                    aria-label="Training progress"
                                    aria-valuemin={0}
                                    aria-valuemax={totalSteps}
                                    aria-valuenow={Math.min(
                                        currentStep,
                                        totalSteps,
                                    )}>
                                    <div
                                        className={styles.progressBar}
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                            </div>

                            {headerActions && (
                                <div className={styles.headerActions}>
                                    {headerActions}
                                </div>
                            )}
                        </div>
                    )}
                </header>

                <div className={styles.content}>{children}</div>
            </section>
        </main>
    );
}
