import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import ComingSoon from './pages/ComingSoon'
import Opportunities from './pages/Opportunities'
import OpportunityDetail from './pages/OpportunityDetail'
import Guides from './pages/Guides'
import GuideDetail from './pages/GuideDetail'
import Calendar from './pages/Calendar'
import Play from './pages/Play'
import Blog from './pages/Blog'
import BlogPost from './pages/BlogPost'
import AdminPosts from './pages/admin/AdminPosts'
import AdminPostForm from './pages/admin/AdminPostForm'
import AdminCalendar from './pages/AdminCalendar'
import AdminHome from './pages/admin/AdminHome'
import AdminListings from './pages/admin/AdminListings'
import AdminListingForm from './pages/admin/AdminListingForm'
import AdminAccount from './pages/admin/AdminAccount'
import AdminTeam from './pages/admin/AdminTeam'

// The games are large (their pictures are built in), so each loads only when someone opens it.
const DailyShift = lazy(() => import('./games/dailyShift/DailyShift'))
const PaperPlane = lazy(() => import('./games/paperPlane/PaperPlane'))
const SquadUp = lazy(() => import('./games/squadUp/SquadUp'))
const Ghosted = lazy(() => import('./games/ghosted/Ghosted'))
const GetAhead = lazy(() => import('./games/getAhead/GetAhead'))
const Match = lazy(() => import('./games/match/Match'))
const TopOfThePile = lazy(() => import('./games/embedded/TopOfThePile'))
const WiseWorldLife = lazy(() => import('./games/embedded/WiseWorldLife'))
const JobHunters = lazy(() => import('./games/jobHunters/JobHunters'))
const RushHour = lazy(() => import('./games/rushHour/RushHour'))
// Grand Job Auto: phase 1 test build (Phaser). Not on the Play page yet.
// Tools: each loads only when opened.
const Tools = lazy(() => import('./tools/Tools'))
const TakeHomePay = lazy(() => import('./tools/TakeHomePay'))
const Tracker = lazy(() => import('./tools/Tracker'))
const CvBuilder = lazy(() => import('./tools/CvBuilder'))
const StarBuilder = lazy(() => import('./tools/StarBuilder'))
const toolLoading = <div style={{ minHeight: '60vh' }} />
const GrandJobAuto = lazy(() => import('./games/gja/GrandJobAutoPage'))
const gameLoading = <div style={{ position: 'fixed', inset: 0, background: '#0c0c1c' }} />

export default function App() {
  return (
    <Routes>
      <Route path="play/daily-shift" element={<Suspense fallback={gameLoading}><DailyShift /></Suspense>} />
      <Route path="play/squad-up" element={<Suspense fallback={gameLoading}><SquadUp /></Suspense>} />
      <Route path="play/ghosted" element={<Suspense fallback={gameLoading}><Ghosted /></Suspense>} />
      <Route path="play/get-ahead" element={<Suspense fallback={gameLoading}><GetAhead /></Suspense>} />
      <Route path="play/match" element={<Suspense fallback={gameLoading}><Match /></Suspense>} />
      <Route path="play/job-hunters" element={<Suspense fallback={gameLoading}><JobHunters /></Suspense>} />
      <Route path="play/rush-hour" element={<Suspense fallback={gameLoading}><RushHour /></Suspense>} />
      <Route path="games/rush-hour" element={<Navigate to="/play/rush-hour" replace />} />
      <Route path="play/grand-job-auto" element={<Suspense fallback={gameLoading}><GrandJobAuto /></Suspense>} />
      <Route path="games/grand-job-auto" element={<Navigate to="/play/grand-job-auto" replace />} />
      <Route path="play/top-of-the-pile" element={<Suspense fallback={gameLoading}><TopOfThePile /></Suspense>} />
      <Route path="play/wiseworld" element={<Suspense fallback={gameLoading}><WiseWorldLife /></Suspense>} />
      <Route path="play/paper-plane" element={<Suspense fallback={gameLoading}><PaperPlane /></Suspense>} />
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        {/* Accounts are switched off for now: old join links and printed cards go to the home page. */}
        <Route path="join" element={<Navigate to="/" replace />} />
        <Route path="card" element={<Navigate to="/?utm_source=business_card&utm_medium=print" replace />} />
        {/* Not linked anywhere: only for the admin, who then lands on the dashboard (/admin). */}
        <Route path="login" element={<Login />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset" element={<ResetPassword />} />
        <Route path="opportunities" element={<Opportunities />} />
        <Route path="o/:slug" element={<OpportunityDetail />} />
        <Route path="guides" element={<Guides />} />
        <Route path="guides/:slug" element={<GuideDetail />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="play" element={<Play />} />
        <Route path="tools" element={<Suspense fallback={toolLoading}><Tools /></Suspense>} />
        <Route path="tools/take-home-pay" element={<Suspense fallback={toolLoading}><TakeHomePay /></Suspense>} />
        <Route path="tools/application-tracker" element={<Suspense fallback={toolLoading}><Tracker /></Suspense>} />
        <Route path="tools/cv-builder" element={<Suspense fallback={toolLoading}><CvBuilder /></Suspense>} />
        <Route path="tools/star-answers" element={<Suspense fallback={toolLoading}><StarBuilder /></Suspense>} />
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:slug" element={<BlogPost />} />
        <Route path="admin/blog" element={<ProtectedRoute><AdminPosts /></ProtectedRoute>} />
        <Route path="admin/blog/new" element={<ProtectedRoute><AdminPostForm /></ProtectedRoute>} />
        <Route path="admin/blog/:id" element={<ProtectedRoute><AdminPostForm /></ProtectedRoute>} />
        <Route path="admin" element={<ProtectedRoute><AdminHome /></ProtectedRoute>} />
        <Route path="admin/listings" element={<ProtectedRoute><AdminListings /></ProtectedRoute>} />
        <Route path="admin/listings/new" element={<ProtectedRoute><AdminListingForm /></ProtectedRoute>} />
        <Route path="admin/listings/:id" element={<ProtectedRoute><AdminListingForm /></ProtectedRoute>} />
        <Route path="admin/account" element={<ProtectedRoute><AdminAccount /></ProtectedRoute>} />
        <Route path="admin/team" element={<ProtectedRoute><AdminTeam /></ProtectedRoute>} />
        <Route
          path="admin/calendar"
          element={
            <ProtectedRoute>
              <AdminCalendar />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<ComingSoon title="Page not found" text="That page doesn't exist. It may have moved." />} />
      </Route>
    </Routes>
  )
}
