import { TrainerLayout } from "../TrainerLayout/TrainerLayout";

type TrainerPlaceholderProps = {
    title: string;
};

export function TrainerPlaceholder({ title }: TrainerPlaceholderProps) {
    return (
        <TrainerLayout title={title}>
            <p>This trainer is under development.</p>
        </TrainerLayout>
    );
}
