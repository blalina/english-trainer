import { BrowserRouter, Routes, Route } from "react-router-dom";

import { HomePage } from "./pages/HomePage/HomePage";
import { DictionaryPage } from "./pages/DictionaryPage/DictionaryPage";
import { LearningPage } from "./pages/LearningPage/LearningPage";
import { FlashcardsPage } from "./pages/FlashcardsPage/FlashcardsPage";
import { TranslatePage } from "./pages/TranslatePage/TranslatePage";
import { QuickReviewPage } from "./pages/QuickReviewPage/QuickReviewPage";

import { TrainerPlaceholder } from "./components/TrainerPlaceholder/TrainerPlaceholder";

export function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="/"
                    element={<HomePage />}
                />

                <Route
                    path="/dictionary"
                    element={<DictionaryPage />}
                />
                <Route
                    path="/learning"
                    element={<LearningPage />}
                />

                <Route
                    path="/learning/flashcards"
                    element={<FlashcardsPage />}
                />

                <Route
                    path="/learning/translate"
                    element={<TranslatePage />}
                />

                <Route
                    path="/learning/quick-review"
                    element={<QuickReviewPage />}
                />

                <Route
                    path="/learning/word-builder"
                    element={<TrainerPlaceholder title="Word Builder" />}
                />
            </Routes>
        </BrowserRouter>
    );
}
