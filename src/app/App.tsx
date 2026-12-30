import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { ExploreScreen } from '../features/explore/ExploreScreen'
import { HomeScreen } from '../features/home/HomeScreen'
import { SessionScreen } from '../features/session/SessionScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { TopicScreen } from '../features/topic/TopicScreen'
import { ScrollToTop } from './ScrollToTop'

/**
 * Routes. Hash URLs (#/onderwerp/...) so the app works from any static host (GitHub Pages)
 * and from the home screen without server rewrites.
 */
export function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/onderwerp/:packId" element={<TopicScreen />} />
          <Route path="/onderwerp/:packId/leren" element={<SessionScreen mode="review" />} />
          <Route path="/onderwerp/:packId/kaartquiz" element={<SessionScreen mode="mapQuiz" />} />
          <Route path="/onderwerp/:packId/quiz" element={<SessionScreen mode="quiz" />} />
          <Route path="/onderwerp/:packId/verkennen" element={<ExploreScreen />} />
          <Route path="/instellingen" element={<SettingsScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ErrorBoundary>
  )
}
