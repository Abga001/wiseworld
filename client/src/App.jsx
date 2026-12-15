import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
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
        {/* Accounts are switched off for now: old join links and printed cards go to the home page. */}
        <Route path="join" element={<Navigate to="/" replace />} />
        <Route path="card" element={<Navigate to="/?utm_source=business_card&utm_medium=print" replace />} />
        {/* Not linked anywhere: only for the admin to manage the deadline calendar. */}
        <Route path="login" element={<Login />} />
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
        <Route path="*" element={<ComingSoon title="Page not found" text="That page doesn't exist. It may have moved." />} />
      </Route>
    </Routes>
  )
}
