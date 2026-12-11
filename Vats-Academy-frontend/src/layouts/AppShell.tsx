import React from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { NotificationsDrawer } from './NotificationsDrawer';
import { QuickAdmissionModal } from '../components/admissions/QuickAdmissionModal';
import { CommandPalette } from '../components/common/CommandPalette';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ToastContainer } from '../components/common/ToastContainer';
import { useUIStore } from '../stores/uiStore';
import { ChevronRight, Home } from 'lucide-react';

export const AppShell: React.FC = () => {
  const { sidebarCollapsed } = useUIStore();
  const location = useLocation();

  // Generate dynamic breadcrumbs from path
  const pathnames = location.pathname.split('/').filter((x) => x);

  return (
    <div className="min-h-screen bg-surface-50 flex">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Container */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* Header Bar */}
        <Header />

        {/* Dynamic Breadcrumbs Bar */}
        <div className="bg-white/80 backdrop-blur-xs border-b border-surface-200/80 px-4 sm:px-6 py-2.5 flex items-center gap-1.5 text-xs text-surface-500">
          <Link to="/dashboard" className="flex items-center gap-1 hover:text-brandBlue transition-colors">
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
          {pathnames.map((name, index) => {
            const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`;
            const isLast = index === pathnames.length - 1;
            const formattedName = name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

            return (
              <React.Fragment key={name}>
                <ChevronRight className="w-3.5 h-3.5 text-surface-300" />
                {isLast ? (
                  <span className="font-semibold text-surface-800">{formattedName}</span>
                ) : (
                  <Link to={routeTo} className="hover:text-brandBlue transition-colors">
                    {formattedName}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Page Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {/* Global Toast Container */}
      <ToastContainer />

      {/* Slide-over Notifications Drawer */}
      <NotificationsDrawer />

      {/* Global Centered Quick Admission Modal */}
      <QuickAdmissionModal />

      {/* Global Quick Search Command Palette */}
      <CommandPalette />
    </div>
  );
};
