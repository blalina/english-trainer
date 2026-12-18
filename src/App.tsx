import { BrowserRouter, Routes, Route } from "react-router-dom";

import { HomePage } from "./pages/HomePage/HomePage";
import { DictionaryPage } from "./pages/DictionaryPage/DictionaryPage";
import { LearningPage } from "./pages/LearningPage/LearningPage";
import { FlashcardsPage } from "./pages/FlashcardsPage/FlashcardsPage";
import { TranslatePage } from "./pages/TranslatePage/TranslatePage";
import { QuickReviewPage } from "./pages/QuickReviewPage/QuickReviewPage";
import { WordBuilderPage } from "./pages/WordBuilderPage/WordBuilderPage";
import { GrammarPage } from "./pages/GrammarPage/GrammarPage";
import { GrammarTopicPage } from "./pages/GrammarTopicPage/GrammarTopicPage";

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
                    path="/grammar"
                    element={<GrammarPage />}
                />

                <Route
                    path="/grammar/:id"
                    element={<GrammarTopicPage />}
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
                    element={<WordBuilderPage />}
                />
            </Routes>
        </BrowserRouter>
    );
}
