import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useUIStore } from '../stores/uiStore';
import { notificationsApi } from '../api/notifications.api';
import { authApi } from '../api/auth.api';
import { BranchSelector } from './BranchSelector';
import { useNavigate } from 'react-router-dom';
import { Menu, Bell, User, LogOut, Shield, Settings, Search, UserPlus } from 'lucide-react';

export const Header: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { toggleSidebar, setNotificationDrawerOpen, setCommandPaletteOpen, setQuickAdmissionOpen } = useUIStore();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();

  // Poll for unread notification count
  useEffect(() => {
    const fetchUnread = () => {
      notificationsApi
        .getUnreadCount()
        .then((res) => setUnreadCount(res.unreadCount || 0))
        .catch(() => {});
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 15000); // 15s poll
    window.addEventListener('focus', fetchUnread);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', fetchUnread);
    };
  }, []);

  const handleLogout = async () => {
    const { refreshToken } = useAuthStore.getState();
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      logout();
      navigate('/login');
    }
  };

  return (
    <header className="h-16 bg-white border-b border-surface-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left: Mobile Toggle & Quick Search */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="lg:hidden p-2 rounded-lg text-surface-500 hover:bg-surface-100 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-surface-100 hover:bg-surface-200 text-surface-500 text-xs rounded-lg border border-surface-200 transition-all w-60"
        >
          <Search className="w-4 h-4 text-surface-400" />
          <span>Quick search (Students, Leads)...</span>
          <kbd className="ml-auto font-mono text-[10px] bg-white border border-surface-200 px-1.5 py-0.5 rounded text-surface-400 shadow-xs">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Branch Selector, Notifications, Profile */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        {/* Quick Admission Entry Trigger */}
        <button
          onClick={() => setQuickAdmissionOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Quick Admission</span>
        </button>

        {/* Branch Context Dropdown */}
        <BranchSelector />

        {/* Notifications Bell */}
        <button
          onClick={() => {
            setNotificationDrawerOpen(true);
            if (unreadCount > 0) {
              setUnreadCount(0);
              notificationsApi.markAllAsRead().catch(() => {});
            }
          }}
          className="relative p-2 text-surface-500 hover:text-surface-700 hover:bg-surface-100 rounded-lg transition-colors"
          title="View Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-brandOrange text-[10px] font-bold text-white shadow-xs">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <div className="h-6 w-px bg-surface-200" />

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-surface-100 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-brandDark text-white flex items-center justify-center text-xs font-bold shadow-xs">
              {user?.firstName?.[0]}
              {user?.lastName?.[0]}
            </div>
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-semibold text-surface-900 leading-tight">
                {user?.firstName} {user?.lastName}
              </span>
              <span className="text-[10px] text-surface-500 capitalize">
                {user?.role?.name || 'Staff User'}
              </span>
            </div>
          </button>

          {userMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-surface-200 py-1.5 z-50 text-xs">
                <div className="px-4 py-2 border-b border-surface-100">
                  <p className="font-semibold text-surface-900">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="text-[11px] text-surface-500 truncate">{user?.email}</p>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      navigate('/settings/profile');
                      setUserMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-surface-700 hover:bg-surface-50 transition-colors"
                  >
                    <User className="w-4 h-4 text-surface-400" />
                    <span>My Profile</span>
                  </button>
                  <button
                    onClick={() => {
                      navigate('/settings/security');
                      setUserMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-surface-700 hover:bg-surface-50 transition-colors"
                  >
                    <Shield className="w-4 h-4 text-surface-400" />
                    <span>Security & Password</span>
                  </button>
                  <button
                    onClick={() => {
                      navigate('/settings/notifications');
                      setUserMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-surface-700 hover:bg-surface-50 transition-colors"
                  >
                    <Settings className="w-4 h-4 text-surface-400" />
                    <span>Notification Settings</span>
                  </button>
                </div>

                <div className="border-t border-surface-100 pt-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-600 hover:bg-rose-50 transition-colors font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
