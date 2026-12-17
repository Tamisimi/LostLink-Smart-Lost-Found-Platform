import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { MainLayout } from '@/components/layout/MainLayout'
import { AdminModerationPage } from '@/features/admin/pages/AdminModerationPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { MessagesPage } from '@/features/chat/pages/MessagesPage'
import { NotificationsPage } from '@/features/notifications/pages/NotificationsPage'
import { ProfilePage } from '@/features/profile/pages/ProfilePage'
import { HomePage } from '@/features/reports/pages/HomePage'
import { ReportDetailPage } from '@/features/reports/pages/ReportDetailPage'
import { ReportFormPage } from '@/features/reports/pages/ReportFormPage'
import { ReportListPage } from '@/features/reports/pages/ReportListPage'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/messages/:conversationId" element={<MessagesPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin/moderation" element={<AdminModerationPage />} />
          <Route path="/search" element={<ReportListPage />} />
          <Route path="/reports" element={<ReportListPage />} />
          <Route path="/reports/new" element={<ReportFormPage />} />
          <Route path="/reports/:id" element={<ReportDetailPage />} />
          <Route path="/reports/:id/edit" element={<ReportFormPage />} />
          <Route
            path="*"
            element={
              <div className="ll-container py-20">
                <div className="ll-card mx-auto max-w-md p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                    <Compass className="h-6 w-6" />
                  </div>
                  <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    The page you are looking for doesn&apos;t exist or has been moved.
                  </p>
                  <div className="mt-6 flex justify-center gap-3">
                    <Link to="/" className="ll-btn ll-btn-primary">
                      Go Home
                    </Link>
                    <Link to="/search" className="ll-btn ll-btn-secondary">
                      Browse Reports
                    </Link>
                  </div>
                </div>
              </div>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
