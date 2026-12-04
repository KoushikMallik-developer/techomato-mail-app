import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAppDispatch } from '@/app/store'
import { Toaster } from '@/components/ui/Toaster'
import { restoreSession, sessionExpired } from '@/features/auth/authSlice'
import { setSessionExpiredHandler } from '@/lib/api'
import { RedirectIfAuthed, RequireAdmin, RequireAuth } from '@/routes/guards'
import LandingPage from '@/pages/LandingPage'
import LoginPage from '@/pages/auth/LoginPage'

// Code-split everything past the first screen.
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'))
const LegalPage = lazy(() => import('@/pages/LegalPage'))
const ComposeLayout = lazy(() => import('@/components/compose/ComposeDock'))
const MailLayout = lazy(() => import('@/components/layout/MailLayout'))
const MailView = lazy(() => import('@/pages/mail/MailView'))
const MessagePage = lazy(() => import('@/pages/mail/MessagePage'))
const SearchPage = lazy(() => import('@/pages/mail/SearchPage'))
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage'))
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

export default function App() {
  const dispatch = useAppDispatch()
  useEffect(() => {
    setSessionExpiredHandler(() => dispatch(sessionExpired()))
    void dispatch(restoreSession())
  }, [dispatch])

  return (
    <>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/terms" element={<LegalPage doc="terms" />} />
          <Route path="/privacy" element={<LegalPage doc="privacy" />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/activate" element={<ResetPasswordPage setup />} />
          <Route element={<RedirectIfAuthed />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route element={<ComposeLayout />}>
              <Route element={<MailLayout />}>
                <Route path="/mail" element={<Navigate to="/mail/inbox" replace />} />
                <Route path="/mail/search/:q" element={<SearchPage />} />
                <Route path="/mail/:folder" element={<MailView />}>
                  <Route path=":uid" element={<MessagePage />} />
                </Route>
                <Route path="/mail/label/:label" element={<MailView />}>
                  <Route path=":uid" element={<MessagePage />} />
                </Route>
                <Route path="/settings" element={<Navigate to="/settings/general" replace />} />
                <Route path="/settings/:tab" element={<SettingsPage />} />
              </Route>
              <Route element={<RequireAdmin />}>
                <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />
                <Route path="/admin/:tab" element={<AdminPage />} />
                <Route path="/admin/:tab/:id" element={<AdminPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <Toaster />
    </>
  )
}
