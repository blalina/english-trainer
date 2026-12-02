// import type { InputHTMLAttributes } from "react";

import styles from "./Input.module.css";

// interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
    return (
        <input
            {...props}
            className={`${styles.input} ${className ?? ""}`}
        />
    );
}
