import React, { useState } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { authApi } from '../../api/auth.api';
import { useForm } from 'react-hook-form';
import { User, Mail, Phone, Building, Shield, CheckCircle2 } from 'lucide-react';

export const ProfileSettingsPage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const [successNotice, setSuccessNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { register, handleSubmit, formState: { isSubmitting } } = useForm({
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      phone: user?.phone || '',
    },
  });

  const onSubmit = async (data: { firstName: string; lastName: string; phone: string }) => {
    setSuccessNotice(false);
    setErrorMessage(null);
    try {
      const updated = await authApi.updateProfile(data);
      updateUser(updated);
      setSuccessNotice(true);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to update profile');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-surface-900">User Profile Settings</h1>
        <p className="text-xs text-surface-500 mt-0.5">Manage your personal identification details and contact numbers</p>
      </div>

      <div className="bg-white rounded-2xl border border-surface-200 shadow-xs p-6 space-y-6">
        {successNotice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Profile information updated successfully.</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
            {errorMessage}
          </div>
        )}

        {/* Static Role / Branch Info Card */}
        <div className="p-4 bg-surface-50 rounded-xl grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-surface-500">Official System Role:</span>
            <p className="font-bold text-brandBlue mt-0.5 capitalize">{user?.role?.name || 'Staff'}</p>
          </div>
          <div>
            <span className="text-surface-500">Assigned Branch:</span>
            <p className="font-semibold text-surface-800 mt-0.5">{user?.branch?.name || 'Central Head Office'}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">First Name *</label>
              <input
                type="text"
                {...register('firstName', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Last Name *</label>
              <input
                type="text"
                {...register('lastName', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Official Email (Read-Only)</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full px-3 py-2 text-sm bg-surface-100 border border-surface-200 rounded-xl text-surface-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Contact Mobile Number</label>
            <input
              type="tel"
              {...register('phone')}
              placeholder="+91-..."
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
              <span>Save Profile Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
