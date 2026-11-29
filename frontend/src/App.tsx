import { Route, Routes } from 'react-router-dom'
import { AdminRoute, AuthOnly, ProtectedRoute, StudioRoute } from './auth/guards'
import { AdminPage } from './pages/AdminPage'
import { BadgesPage } from './pages/BadgesPage'
import { CertificationPage } from './pages/CertificationPage'
import { CertificationsPage } from './pages/CertificationsPage'
import { DashboardPage } from './pages/DashboardPage'
import { ExamPage } from './pages/ExamPage'
import { LearnPage } from './pages/LearnPage'
import { LessonPage } from './pages/LessonPage'
import { LoginPage } from './pages/LoginPage'
import { ModulePage } from './pages/ModulePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ResultPage } from './pages/ResultPage'
import { StudioPage } from './pages/StudioPage'
import { TrackPage } from './pages/TrackPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/learn/:trackCode" element={<TrackPage />} />
        <Route path="/modules/:moduleId" element={<ModulePage />} />
        <Route path="/lessons/:lessonId" element={<LessonPage />} />
        <Route path="/certifications" element={<CertificationsPage />} />
        <Route path="/certifications/:certificationId" element={<CertificationPage />} />
        <Route path="/badges" element={<BadgesPage />} />
        <Route element={<StudioRoute />}>
          <Route path="/studio" element={<StudioPage />} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>

      <Route element={<AuthOnly />}>
        <Route path="/attempts/:attemptId" element={<ExamPage />} />
        <Route path="/attempts/:attemptId/result" element={<ResultPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
