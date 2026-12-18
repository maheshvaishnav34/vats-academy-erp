import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../stores/authStore';
import { useBranchStore } from '../../stores/branchStore';
import { mapServerErrorsToForm } from '../../utils/errorMapper';
import { Eye, EyeOff, Lock, Mail, ShieldAlert } from 'lucide-react';

const loginSchema = z.object({
  identifier: z.string().min(3, 'Email or Mobile Number is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();
  const { initializeBranch } = useBranchStore();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const queryParams = new URLSearchParams(location.search);
  const isExpired = queryParams.get('expired') === 'true';
  const redirectPath = queryParams.get('redirect') || '/dashboard';

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: 'admin@vatsacademy.com',
      password: 'Admin@123!',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setErrorMessage(null);
    try {
      const response = await authApi.login(data);
      const perms = (response as any).permissions || (response.user as any)?.permissions;
      // Initialize auth store with live permissions from backend
      setAuth(response.user, response.tokens, perms);
      // Reset any stale branch state from previous user before initializing
      useBranchStore.getState().setBranches([]);
      initializeBranch(response.user.branch);

      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      const msg = mapServerErrorsToForm(err, setError);
      setErrorMessage(msg || 'Invalid credentials. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-surface-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-surface-200 overflow-hidden">
        {/* Brand Header Banner */}
        <div className="bg-brandDark text-white p-8 text-center relative">
          <div className="inline-flex bg-white rounded-2xl px-5 py-2.5 shadow-md mb-3">
            <img src="/vats-logo.png" alt="Vats Academy - Empowering The Students" className="h-9 w-auto object-contain" />
          </div>
          <h1 className="text-lg font-bold tracking-tight">ENTERPRISE ERP</h1>
          <p className="text-xs text-surface-300 mt-1">Multi-Branch Admission & Student CRM Portal</p>
        </div>

        {/* Form Body */}
        <div className="p-8">
          {isExpired && (
            <div className="mb-6 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2.5 text-xs text-amber-800">
              <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>Your session expired for security reasons. Please log in again.</span>
            </div>
          )}

          {errorMessage && (
            <div className="mb-6 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-800">
              <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-surface-700 uppercase tracking-wider mb-1.5">
                Email or Mobile Number
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  {...register('identifier')}
                  placeholder="admin@vatsacademy.com or +91-9999999999"
                  className={`w-full pl-10 pr-3 py-2 text-sm bg-surface-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white transition-all ${
                    errors.identifier ? 'border-rose-400 focus:ring-rose-400' : 'border-surface-200'
                  }`}
                />
              </div>
              {errors.identifier && (
                <p className="text-xs text-rose-600 mt-1">{errors.identifier.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-surface-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-brandBlue hover:underline font-medium"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="Enter your password"
                  className={`w-full pl-10 pr-10 py-2 text-sm bg-surface-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white transition-all ${
                    errors.password ? 'border-rose-400 focus:ring-rose-400' : 'border-surface-200'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1 text-surface-400 hover:text-surface-600 absolute right-3 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-2.5 px-4 bg-brandBlue hover:bg-brandBlueHover text-white text-sm font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              Sign In to ERP Portal
            </button>
          </form>

          {/* 5-Role Quick Access Selector */}
          <div className="mt-6 pt-5 border-t border-surface-200">
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-500 mb-2.5 text-center">
              Quick Role Access (Click to Auto-Fill)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { label: 'Super Admin', email: 'admin@vatsacademy.com', pass: 'Admin@123!', scope: 'Full HQ' },
                { label: 'Admin', email: 'admin.staff@vatsacademy.com', pass: 'Admin@123!', scope: 'Operations' },
                { label: 'Branch Manager', email: 'manager@vatsacademy.com', pass: 'Manager@123!', scope: 'Branch' },
                { label: 'Counsellor', email: 'counsellor@vatsacademy.com', pass: 'Counsellor@123!', scope: 'CRM & Leads' },
                { label: 'Accountant', email: 'accountant@vatsacademy.com', pass: 'Accountant@123!', scope: 'Finance & POS' },
              ].map((r) => (
                <button
                  key={r.email}
                  type="button"
                  onClick={() => {
                    setValue('identifier', r.email, { shouldValidate: true });
                    setValue('password', r.pass, { shouldValidate: true });
                    setErrorMessage(null);
                  }}
                  className="text-left p-2 rounded-lg border border-surface-200 hover:border-brandBlue hover:bg-blue-50/50 transition-all group"
                >
                  <div className="text-[11px] font-bold text-surface-800 group-hover:text-brandBlue truncate">
                    {r.label}
                  </div>
                  <div className="text-[10px] text-surface-500 truncate">{r.scope}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-surface-200 text-center">
            <p className="text-xs text-surface-500">
              Need assistance? Contact your Branch Administrator or HQ IT Support at{' '}
              <a href="mailto:support@vatsacademy.com" className="text-brandBlue font-medium">
                support@vatsacademy.com
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
