import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '../../api/auth.api';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

type FormData = z.infer<typeof schema>;

export const ForgotPasswordPage: React.FC = () => {
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setErrorMessage(null);
    try {
      await authApi.forgotPassword(data.email);
      setIsSuccess(true);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to request reset. Please try again.');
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

        <h1 className="text-xl font-bold text-surface-900">Forgot Password</h1>
        <p className="text-xs text-surface-500 mt-1">
          Enter your registered email address and we'll send you instructions to reset your password.
        </p>

        {isSuccess ? (
          <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-800">
              <p className="font-semibold">Reset Link Dispatched</p>
              <p className="mt-1">
                If an account exists with that email, a password reset token has been sent to your inbox.
              </p>
              <Link
                to="/reset-password"
                className="inline-block mt-3 text-xs font-bold text-emerald-800 underline hover:text-emerald-950"
              >
                Enter Reset Token &amp; Set New Password &rarr;
              </Link>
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
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  {...register('email')}
                  placeholder="name@vatsacademy.com"
                  className="w-full pl-10 pr-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white transition-all"
                />
              </div>
              {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-brandBlue hover:bg-brandBlueHover text-white text-sm font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              Send Password Reset Instructions
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
