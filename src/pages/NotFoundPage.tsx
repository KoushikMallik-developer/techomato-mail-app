import { Link } from 'react-router-dom'
import { AuthActions, AuthCard } from '@/components/auth/AuthCard'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function NotFoundPage() {
  useDocumentTitle('Page not found')
  return (
    <AuthCard title="Page not found" subtitle="Check the address, or go back to the start.">
      <AuthActions>
        <Link to="/" className="inline-flex items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary hover:bg-primary-hover">
          Go to the home page
        </Link>
      </AuthActions>
    </AuthCard>
  )
}
