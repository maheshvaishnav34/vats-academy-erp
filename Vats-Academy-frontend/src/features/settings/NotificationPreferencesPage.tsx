import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { notificationsApi } from '../../api/notifications.api';
import { Bell, Mail, MessageSquare, CheckCircle2 } from 'lucide-react';

export const NotificationPreferencesPage: React.FC = () => {
  const [prefs, setPrefs] = useState<any>({
    emailEnabled: true,
    smsEnabled: true,
    whatsappEnabled: false,
    inAppEnabled: true,
  });
  const [savedNotice, setSavedNotice] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    notificationsApi
      .getPreferences()
      .then((data) => {
        if (data) setPrefs((prev: any) => ({ ...prev, ...data }));
      })
      .catch(console.error);
  }, []);

  const handleToggle = (key: string) => {
    setPrefs((prev: any) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    setSavedNotice(false);
    try {
      await notificationsApi.updatePreferences(prefs);
      setSavedNotice(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Notification Preferences</h1>
          <p className="text-xs text-surface-500 mt-0.5">Control how and when you receive automated admissions and fee alerts</p>
        </div>
        <Link
          to="/settings/notification-logs"
          className="px-3.5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-xs transition-colors whitespace-nowrap"
        >
          View Sent Messages &amp; Logs →
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-surface-200 shadow-xs p-6 space-y-6">
        {savedNotice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Preferences saved successfully.</span>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl border border-surface-200">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-brandBlue" />
              <div>
                <h4 className="text-xs font-bold text-surface-900">Email Notifications</h4>
                <p className="text-[11px] text-surface-500">Receive lead assignments and admission summaries via email</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.emailEnabled ?? true}
              onChange={() => handleToggle('emailEnabled')}
              className="w-4 h-4 text-brandBlue rounded"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-surface-200">
            <div className="flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-emerald-600" />
              <div>
                <h4 className="text-xs font-bold text-surface-900">SMS Alerts</h4>
                <p className="text-[11px] text-surface-500">Urgent payment verification and follow-up alerts on mobile</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.smsEnabled ?? true}
              onChange={() => handleToggle('smsEnabled')}
              className="w-4 h-4 text-brandBlue rounded"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-surface-200">
            <div className="flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-emerald-500" />
              <div>
                <h4 className="text-xs font-bold text-surface-900">WhatsApp Notifications</h4>
                <p className="text-[11px] text-surface-500">Instant fee receipts, counseling reminders and admission updates on WhatsApp</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.whatsappEnabled ?? false}
              onChange={() => handleToggle('whatsappEnabled')}
              className="w-4 h-4 text-brandBlue rounded"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-surface-200">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-brandOrange" />
              <div>
                <h4 className="text-xs font-bold text-surface-900">In-App Notification Drawer</h4>
                <p className="text-[11px] text-surface-500">Header bell badges and real-time operational notifications</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.inAppEnabled ?? true}
              onChange={() => handleToggle('inAppEnabled')}
              className="w-4 h-4 text-brandBlue rounded"
            />
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            onClick={handleSave}
            disabled={isSubmitting}
            className="px-5 py-2.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            {isSubmitting ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
};
