import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Join from './pages/Join'
import Login from './pages/Login'
import CheckEmail from './pages/CheckEmail'
import Verify from './pages/Verify'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Welcome from './pages/Welcome'
import ComingSoon from './pages/ComingSoon'
import Opportunities from './pages/Opportunities'
import OpportunityDetail from './pages/OpportunityDetail'
import Guides from './pages/Guides'
import GuideDetail from './pages/GuideDetail'
import Calendar from './pages/Calendar'
import AdminCalendar from './pages/AdminCalendar'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="join" element={<Join />} />
        {/* Printed business cards link here, so sign-ups from cards can be counted. */}
        <Route path="card" element={<Navigate to="/join?utm_source=business_card&utm_medium=print" replace />} />
        <Route path="login" element={<Login />} />
        <Route path="check-email" element={<CheckEmail />} />
        <Route path="verify" element={<Verify />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset" element={<ResetPassword />} />
        <Route
          path="welcome"
          element={
            <ProtectedRoute>
              <Welcome />
            </ProtectedRoute>
          }
        />
        <Route path="opportunities" element={<Opportunities />} />
        <Route path="o/:slug" element={<OpportunityDetail />} />
        <Route path="guides" element={<Guides />} />
        <Route path="guides/:slug" element={<GuideDetail />} />
        <Route path="calendar" element={<Calendar />} />
        <Route
          path="admin/calendar"
          element={
            <ProtectedRoute>
              <AdminCalendar />
            </ProtectedRoute>
          }
        />
        <Route
          path="community"
          element={<ComingSoon title="Community" text="Posts, questions and tips arrive in week 4 of the plan." />}
        />
        <Route path="*" element={<ComingSoon title="Page not found" text="That page doesn't exist. It may have moved." />} />
      </Route>
    </Routes>
  )
}
