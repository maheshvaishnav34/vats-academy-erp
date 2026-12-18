import React from 'react';
import { NavLink } from 'react-router-dom';
import { usePermission } from '../hooks/usePermission';
import { useUIStore } from '../stores/uiStore';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  GraduationCap,
  CalendarCheck,
  CreditCard,
  Receipt,
  FileSpreadsheet,
  Building,
  School,
  BookOpen,
  GitBranch,
  ShieldAlert,
  BarChart3,
  CalendarDays,
  FileCheck2,
  Undo2,
  ChevronLeft,
  ChevronRight,
  Layers,
  FolderTree,
  Bell,
  BellRing,
  Settings,
  Shield,
  User,
  ShieldCheck,
} from 'lucide-react';

interface NavItem {
  name: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
  roles?: string[];
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC = () => {
  const { can, hasRole } = usePermission();
  const { sidebarOpen, setSidebarOpen, sidebarCollapsed, toggleSidebarCollapsed } = useUIStore();

  const sections: NavSection[] = [
    {
      title: 'Dashboard',
      items: [
        {
          name: 'Dashboard',
          path: '/dashboard',
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: 'Master Data',
      items: [
        {
          name: 'Universities',
          path: '/master/universities',
          icon: School,
          permission: 'universities:view',
        },
        {
          name: 'Colleges',
          path: '/master/colleges',
          icon: Building,
          permission: 'colleges:view',
        },
        {
          name: 'Courses',
          path: '/master/courses',
          icon: BookOpen,
          permission: 'courses:view',
        },
        {
          name: 'Academic Sessions',
          path: '/master/sessions',
          icon: CalendarDays,
          permission: 'academic-sessions:view',
        },
        {
          name: 'Intake Batches',
          path: '/master/intakes',
          icon: Layers,
          permission: 'academic-sessions:view',
        },
        {
          name: 'Academic Tree View',
          path: '/master/tree-view',
          icon: FolderTree,
          permission: 'academic-sessions:view',
        },
      ],
    },
    {
      title: 'Branch Management',
      items: [
        {
          name: 'Branches',
          path: '/branches',
          icon: GitBranch,
          permission: 'branches:view',
        },
      ],
    },
    {
      title: 'Student Management',
      items: [
        {
          name: 'Student Directory',
          path: '/students',
          icon: GraduationCap,
          permission: 'students:view',
        },
        {
          name: 'Register Student',
          path: '/students/new',
          icon: UserPlus,
          permission: 'students:create',
        },
      ],
    },
    {
      title: 'Admission CRM',
      items: [
        {
          name: 'Leads Pipeline',
          path: '/crm/leads',
          icon: Users,
          permission: 'leads:view',
          roles: ['counsellor'],
        },
        {
          name: 'Follow-Ups',
          path: '/crm/follow-ups',
          icon: CalendarCheck,
          permission: 'leads:view',
        },
        {
          name: 'Applications',
          path: '/crm/admissions',
          icon: FileCheck2,
          permission: 'admissions:view',
        },
      ],
    },
    {
      title: 'Fee & Payment',
      items: [
        {
          name: 'Fee Structures',
          path: '/fees/structures',
          icon: Layers,
          permission: 'fee-structures:view',
          roles: ['super_admin', 'branch_manager', 'accountant'],
        },
        {
          name: 'Fee Allocations',
          path: '/fees/allocations',
          icon: FileSpreadsheet,
          permission: 'fee-structures:view',
          roles: ['super_admin', 'branch_manager', 'accountant'],
        },
        {
          name: 'Invoices',
          path: '/fees/invoices',
          icon: CreditCard,
          permission: 'fee-structures:view',
          roles: ['super_admin', 'branch_manager', 'accountant'],
        },
        {
          name: 'Payments & POS',
          path: '/fees/payments',
          icon: CreditCard,
          permission: 'payments:view',
          roles: ['super_admin', 'accountant', 'branch_manager'],
        },
        {
          name: 'Receipts',
          path: '/fees/receipts',
          icon: Receipt,
          permission: 'receipts:view',
          roles: ['super_admin', 'branch_manager', 'accountant'],
        },
        {
          name: 'Refunds',
          path: '/fees/refunds',
          icon: Undo2,
          permission: 'refunds:view',
          roles: ['super_admin', 'branch_manager', 'accountant'],
        },
      ],
    },
    {
      title: 'Reports',
      items: [
        {
          name: 'Reports Hub',
          path: '/reports',
          icon: BarChart3,
          permission: 'reports:view',
        },
      ],
    },
    {
      title: 'Notifications',
      items: [
        {
          name: 'Institution Settings',
          path: '/settings/institution',
          icon: Building,
          roles: ['super_admin'],
        },
        {
          name: 'Notification Center',
          path: '/settings/notifications',
          icon: BellRing,
        },
        {
          name: 'Dispatch Logs',
          path: '/settings/notification-logs',
          icon: Bell,
          permission: 'notifications:view',
        },
      ],
    },
    {
      title: 'User Management',
      items: [
        {
          name: 'Staff & Counsellors',
          path: '/settings/users',
          icon: Users,
          permission: 'users:view',
        },
        {
          name: 'Roles & RBAC',
          path: '/settings/roles',
          icon: ShieldCheck,
          roles: ['super_admin'],
        },
      ],
    },
    {
      title: 'Settings',
      items: [
        {
          name: 'My Profile',
          path: '/settings/profile',
          icon: User,
        },
        {
          name: 'Security & Password',
          path: '/settings/security',
          icon: Shield,
        },
        {
          name: 'Integration Settings',
          path: '/settings/integrations',
          icon: Layers,
          roles: ['super_admin'],
        },
        {
          name: 'Security Audit Logs',
          path: '/settings/audit-logs',
          icon: ShieldAlert,
          roles: ['super_admin'],
        },
      ],
    },
  ];

  const systemRoles = ['super_admin', 'admin', 'branch_manager', 'counsellor', 'accountant', 'student', 'faculty'];
  const isCustomRole = !systemRoles.some((r) => hasRole(r));

  const canAccessSidebarItem = (item: NavItem): boolean => {
    if (isCustomRole) {
      return item.permission ? can(item.permission as any) : true;
    }
    if (item.roles && !item.roles.some((r) => hasRole(r))) return false;
    return item.permission ? can(item.permission as any) : true;
  };

  const filteredSections = sections
    .map((section) => ({
      ...section,
      items: section.items.filter(canAccessSidebarItem),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <>
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-surface-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Sidebar Element */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 bg-brandDark text-surface-200 flex flex-col transition-all duration-300 ease-in-out border-r border-surface-800 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-surface-800/80 bg-slate-900/40">
          <NavLink to="/dashboard" className="flex items-center transition-transform">
            {sidebarCollapsed ? (
              <div className="w-10 h-10 flex items-center justify-center flex-shrink-0">
                <img
                  src="/vats-icon-white.png"
                  alt="Vats Academy"
                  className="w-8 h-8 object-contain"
                />
              </div>
            ) : (
              <div className="flex items-center">
                <img
                  src="/vats-logo-white.png"
                  alt="Vats Academy - Empowering The Students"
                  className="h-9 w-auto object-contain max-w-[165px] filter drop-shadow-sm"
                />
              </div>
            )}
          </NavLink>

          <button
            onClick={toggleSidebarCollapsed}
            className="hidden lg:flex p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800/80 transition-colors ml-auto"
            title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Items List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {filteredSections.map((section, sIdx) => (
            <div key={sIdx}>
              {!sidebarCollapsed && (
                <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-surface-400">
                  {section.title}
                </div>
              )}
              <div className="space-y-1">
                {section.items.map((item, iIdx) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={iIdx}
                      to={item.path}
                      onClick={() => setSidebarOpen(false)}
                      title={sidebarCollapsed ? item.name : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                          isActive
                            ? 'bg-brandBlue text-white shadow-sm font-semibold'
                            : 'text-surface-300 hover:bg-surface-800 hover:text-white'
                        } ${sidebarCollapsed ? 'justify-center px-0' : ''}`
                      }
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.name}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer info in sidebar */}
        {!sidebarCollapsed && (
          <div className="p-3 border-t border-surface-800/80 text-[11px] text-surface-400 text-center">
            Vats Academy ERP v1.0
          </div>
        )}
      </aside>
    </>
  );
};
