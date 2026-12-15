import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './layouts/AppShell';
import { ProtectedRoute } from './layouts/ProtectedRoute';

// Auth Pages
import { LoginPage } from './features/auth/LoginPage';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';

// Dashboards
import { DashboardPage } from './features/dashboard/DashboardPage';

// Master Data
import { UniversitiesPage } from './features/master/UniversitiesPage';
import { CollegesPage } from './features/master/CollegesPage';
import { CoursesPage } from './features/master/CoursesPage';
import { AcademicSessionsPage } from './features/master/AcademicSessionsPage';
import { IntakesPage } from './features/master/IntakesPage';
import { AcademicTreeViewPage } from './features/master/AcademicTreeViewPage';
import { BranchesPage } from './features/master/BranchesPage';

// Student Management
import { StudentsListPage } from './features/students/StudentsListPage';
import { StudentRegistrationPage } from './features/students/StudentRegistrationPage';
import { StudentDetailPage } from './features/students/StudentDetailPage';

// Admission CRM
import { LeadsPage } from './features/crm/LeadsPage';
import { LeadDetailPage } from './features/crm/LeadDetailPage';
import { FollowUpsPage } from './features/crm/FollowUpsPage';
import { AdmissionsPage } from './features/crm/AdmissionsPage';

// Fees & Payments
import { FeeStructuresPage } from './features/fees/FeeStructuresPage';
import { FeeAllocationsPage } from './features/fees/FeeAllocationsPage';
import { InvoicesPage } from './features/fees/InvoicesPage';
import { PaymentsPage } from './features/fees/PaymentsPage';
import { ReceiptsPage } from './features/fees/ReceiptsPage';
import { RefundsPage } from './features/fees/RefundsPage';

// Reports
import { ReportsHubPage } from './features/reports/ReportsHubPage';

// Settings
import { ProfileSettingsPage } from './features/settings/ProfileSettingsPage';
import { SecuritySettingsPage } from './features/settings/SecuritySettingsPage';
import { RolesMatrixPage } from './features/settings/RolesMatrixPage';
import { StaffUsersPage } from './features/settings/StaffUsersPage';
import { NotificationPreferencesPage } from './features/settings/NotificationPreferencesPage';
import { NotificationLogsPage } from './features/settings/NotificationLogsPage';
import { AuditLogsPage } from './features/settings/AuditLogsPage';
import { IntegrationSettingsPage } from './features/settings/IntegrationSettingsPage';
import { InstitutionSettingsPage } from './features/settings/InstitutionSettingsPage';

// Public Platform (Image 2 Blueprint)
import { PublicShell } from './layouts/PublicShell';
import { HomePage } from './features/public/HomePage';
import { PublicCoursesPage } from './features/public/PublicCoursesPage';
import { PublicCourseDetailPage } from './features/public/PublicCourseDetailPage';
import { PublicCollegesPage } from './features/public/PublicCollegesPage';
import { PublicCollegeDetailPage } from './features/public/PublicCollegeDetailPage';
import { ComparisonPage } from './features/public/ComparisonPage';
import { AdmissionTrackingPage } from './features/public/AdmissionTrackingPage';
import { CareerQuizPage } from './features/public/CareerQuizPage';
import { CareerCounsellingPage } from './features/public/CareerCounsellingPage';
import { AboutUsPage } from './features/public/AboutUsPage';
import { ContactUsPage } from './features/public/ContactUsPage';
import { BlogsPage } from './features/public/BlogsPage';
import { FaqsPage } from './features/public/FaqsPage';

export const router = createBrowserRouter([
  // Public Marketing & Admission Platform (available under /public)
  {
    path: '/public',
    element: <PublicShell />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'courses',
        element: <PublicCoursesPage />,
      },
      {
        path: 'courses/:idOrCode',
        element: <PublicCourseDetailPage />,
      },
      {
        path: 'colleges',
        element: <PublicCollegesPage />,
      },
      {
        path: 'colleges/:id',
        element: <PublicCollegeDetailPage />,
      },
      {
        path: 'compare',
        element: <ComparisonPage />,
      },
      {
        path: 'track',
        element: <AdmissionTrackingPage />,
      },
      {
        path: 'career-quiz',
        element: <CareerQuizPage />,
      },
      {
        path: 'counselling',
        element: <CareerCounsellingPage />,
      },
      {
        path: 'about',
        element: <AboutUsPage />,
      },
      {
        path: 'contact',
        element: <ContactUsPage />,
      },
      {
        path: 'blogs',
        element: <BlogsPage />,
      },
      {
        path: 'faqs',
        element: <FaqsPage />,
      },
    ],
  },

  // Auth Routes
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  },

  // Protected ERP Routes
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          {
            path: '/',
            element: <Navigate to="/dashboard" replace />,
          },
          {
            path: '/dashboard',
            element: <DashboardPage />,
          },

          // Master Data
          {
            path: '/master/universities',
            element: <UniversitiesPage />,
          },
          {
            path: '/master/colleges',
            element: <CollegesPage />,
          },
          {
            path: '/master/courses',
            element: <CoursesPage />,
          },
          {
            path: '/master/sessions',
            element: <AcademicSessionsPage />,
          },
          {
            path: '/master/intakes',
            element: <IntakesPage />,
          },
          {
            path: '/master/tree-view',
            element: <AcademicTreeViewPage />,
          },
          {
            path: '/branches',
            element: <BranchesPage />,
          },

          // Student Management
          {
            path: '/students',
            element: <StudentsListPage />,
          },
          {
            path: '/students/new',
            element: <StudentRegistrationPage />,
          },
          {
            path: '/students/:id',
            element: <StudentDetailPage />,
          },

          // Admission CRM
          {
            path: '/crm/leads',
            element: <LeadsPage />,
          },
          {
            path: '/crm/leads/:id',
            element: <LeadDetailPage />,
          },
          {
            path: '/crm/follow-ups',
            element: <FollowUpsPage />,
          },
          {
            path: '/crm/admissions',
            element: <AdmissionsPage />,
          },

          // Fees & Finance
          {
            path: '/fees/structures',
            element: <FeeStructuresPage />,
          },
          {
            path: '/fees/allocations',
            element: <FeeAllocationsPage />,
          },
          {
            path: '/fees/invoices',
            element: <InvoicesPage />,
          },
          {
            path: '/fees/payments',
            element: <PaymentsPage />,
          },
          {
            path: '/fees/receipts',
            element: <ReceiptsPage />,
          },
          {
            path: '/fees/refunds',
            element: <RefundsPage />,
          },

          // Reports Hub
          {
            path: '/reports',
            element: <ReportsHubPage />,
          },

          // Settings
          {
            path: '/settings/profile',
            element: <ProfileSettingsPage />,
          },
          {
            path: '/settings/security',
            element: <SecuritySettingsPage />,
          },
          {
            path: '/settings/users',
            element: <StaffUsersPage />,
          },
          {
            path: '/settings/roles',
            element: <RolesMatrixPage />,
          },
          {
            path: '/settings/notifications',
            element: <NotificationPreferencesPage />,
          },
          {
            path: '/settings/institution',
            element: <InstitutionSettingsPage />,
          },
          {
            path: '/settings/notification-logs',
            element: <NotificationLogsPage />,
          },
          {
            path: '/settings/audit-logs',
            element: <AuditLogsPage />,
          },
          {
            path: '/settings/integrations',
            element: <IntegrationSettingsPage />,
          },
        ],
      },
    ],
  },

  // 404 Fallback
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
]);
