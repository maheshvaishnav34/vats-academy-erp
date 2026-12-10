import React, { useState } from 'react';
import { authApi } from '../../api/auth.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { useForm } from 'react-hook-form';
import { Lock, ShieldCheck, CheckCircle2 } from 'lucide-react';

export const SecuritySettingsPage: React.FC = () => {
  const [successNotice, setSuccessNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPassword = watch('newPassword');

  const onSubmit = async (data: any) => {
    if (data.newPassword !== data.confirmPassword) {
      setErrorMessage('New passwords do not match');
      return;
    }
    setSuccessNotice(false);
    setErrorMessage(null);
    try {
      await authApi.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      setSuccessNotice(true);
      toast.success('Password updated successfully');
      reset();
    } catch (err: any) {
      const msg = extractApiError(err);
      setErrorMessage(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-surface-900">Security & Credentials</h1>
        <p className="text-xs text-surface-500 mt-0.5">Change your portal login password and review active session security</p>
      </div>

      <div className="bg-white rounded-2xl border border-surface-200 shadow-xs p-6 space-y-6">
        {successNotice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Password updated successfully. Other active sessions have been revoked.</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Current Password *</label>
            <input
              type="password"
              {...register('currentPassword', { required: true })}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">New Secure Password *</label>
            <input
              type="password"
              {...register('newPassword', { required: true, minLength: 8 })}
              placeholder="Minimum 8 characters"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Confirm New Password *</label>
            <input
              type="password"
              {...register('confirmPassword', { required: true })}
              placeholder="Re-type new password"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              {isSubmitting && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
              <span>Update Password</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
