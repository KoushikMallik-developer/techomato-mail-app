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
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'))
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmailPage'))
const LegalPage = lazy(() => import('@/pages/LegalPage'))
const MailLayout = lazy(() => import('@/components/layout/MailLayout'))
const MailboxPage = lazy(() => import('@/pages/mail/MailboxPage'))
const MessagePage = lazy(() => import('@/pages/mail/MessagePage'))
const SearchPage = lazy(() => import('@/pages/mail/SearchPage'))
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage'))
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'))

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
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route element={<RedirectIfAuthed />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route element={<MailLayout />}>
              <Route path="/mail" element={<Navigate to="/mail/inbox" replace />} />
              <Route path="/mail/search/:q" element={<SearchPage />} />
              <Route path="/mail/:folder" element={<MailboxPage />} />
              <Route path="/mail/:folder/:uid" element={<MessagePage />} />
              <Route path="/mail/label/:label" element={<MailboxPage />} />
              <Route path="/mail/label/:label/:uid" element={<MessagePage />} />
              <Route path="/settings" element={<Navigate to="/settings/general" replace />} />
              <Route path="/settings/:tab" element={<SettingsPage />} />
            </Route>
            <Route element={<RequireAdmin />}>
              <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />
              <Route path="/admin/:tab" element={<AdminPage />} />
              <Route path="/admin/:tab/:id" element={<AdminPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Toaster />
    </>
  )
}
