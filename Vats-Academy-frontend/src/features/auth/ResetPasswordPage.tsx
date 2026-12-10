import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '../../api/auth.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { Lock, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';

const resetSchema = z
  .object({
    token: z.string().min(1, 'Reset token is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm password is required'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetFormData = z.infer<typeof resetSchema>;

export const ResetPasswordPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const tokenFromUrl = queryParams.get('token') || '';

  const [showPassword, setShowPassword] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      token: tokenFromUrl,
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: ResetFormData) => {
    setErrorMessage(null);
    try {
      await authApi.resetPassword({
        token: data.token,
        newPassword: data.newPassword,
      });
      setIsSuccess(true);
      toast.success('Password reset successfully. Please log in.');
      setTimeout(() => navigate('/login'), 2500);
    } catch (err: unknown) {
      const msg = extractApiError(err);
      setErrorMessage(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen bg-surface-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-surface-200 p-8">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs text-surface-500 hover:text-brandBlue font-medium mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Sign In</span>
        </Link>

        <h1 className="text-xl font-bold text-surface-900">Set New Password</h1>
        <p className="text-xs text-surface-500 mt-1">
          Create a new secure password for your Vats Academy ERP account.
        </p>

        {isSuccess ? (
          <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-800">
              <p className="font-semibold">Password Reset Complete</p>
              <p className="mt-1">
                Your password has been updated successfully. Redirecting you to sign in...
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                {errorMessage}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-surface-700 uppercase tracking-wider mb-1.5">
                Reset Token
              </label>
              <input
                type="text"
                {...register('token')}
                placeholder="Paste your reset token"
                className={`w-full px-3 py-2 text-sm bg-surface-50 border rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white transition-all ${
                  errors.token ? 'border-rose-400' : 'border-surface-200'
                }`}
              />
              {errors.token && <p className="text-xs text-rose-600 mt-1">{errors.token.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 uppercase tracking-wider mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('newPassword')}
                  placeholder="Minimum 8 characters"
                  className={`w-full pl-10 pr-10 py-2 text-sm bg-surface-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white transition-all ${
                    errors.newPassword ? 'border-rose-400' : 'border-surface-200'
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
              {errors.newPassword && <p className="text-xs text-rose-600 mt-1">{errors.newPassword.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 uppercase tracking-wider mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('confirmPassword')}
                  placeholder="Re-type new password"
                  className={`w-full pl-10 pr-10 py-2 text-sm bg-surface-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white transition-all ${
                    errors.confirmPassword ? 'border-rose-400' : 'border-surface-200'
                  }`}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-rose-600 mt-1">{errors.confirmPassword.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-brandBlue hover:bg-brandBlueHover text-white text-sm font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              Update Password & Continue
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
