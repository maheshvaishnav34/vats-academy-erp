import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient, unwrap, extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { Building2, Save, CheckCircle2 } from 'lucide-react';
import { useBranchStore } from '../../stores/branchStore';

interface InstitutionSettings {
  institutionName: string;
  legalName: string;
  tagline: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  website: string;
  logoUrl: string;
  signatureUrl?: string;
  receiptTitle: string;
  receiptTerms: string;
  signatureLabel: string;
}

const DEFAULT_SETTINGS: InstitutionSettings = {
  institutionName: 'Vats Academy',
  legalName: 'Vats Academy Pvt. Ltd.',
  tagline: 'Empowering The Students',
  addressLine: 'Vinayak Complex-B, Durga Nursery Road, Udaipur, Rajasthan',
  city: 'Udaipur',
  state: 'Rajasthan',
  pincode: '313001',
  phone: '919424443333',
  email: 'info@thevatsacademy.com',
  website: 'https://thevatsacademy.com/',
  logoUrl: 'logo.png',
  receiptTitle: 'Fee Receipt',
  receiptTerms: '1. This is a computer generated receipt.\n2. Quote receipt number for any query.',
  signatureLabel: 'Authorized Signatory',
};

export const InstitutionSettingsPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const storageKey = currentBranchId ? `vats_institution_settings_${currentBranchId}` : 'vats_institution_settings';
  const [form, setForm] = useState<InstitutionSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    unwrap<InstitutionSettings>(apiClient.get('/integrations/institution', { params: { branchId: currentBranchId || undefined } }))
      .then((data) => {
        if (data) {
          const merged = { ...DEFAULT_SETTINGS, ...data };
          setForm(merged);
          localStorage.setItem(storageKey, JSON.stringify(merged));
          if (!currentBranchId) {
            localStorage.setItem('vats_institution_settings', JSON.stringify(merged));
          }
        }
      })
      .catch(() => {
        try {
          const cached = localStorage.getItem(storageKey) || localStorage.getItem('vats_institution_settings');
          if (cached) setForm({ ...DEFAULT_SETTINGS, ...JSON.parse(cached) });
        } catch {}
      })
      .finally(() => setIsLoading(false));
  }, [currentBranchId, storageKey]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedNotice(false);
    try {
      localStorage.setItem(storageKey, JSON.stringify(form));
      if (!currentBranchId) {
        localStorage.setItem('vats_institution_settings', JSON.stringify(form));
      }
      const updated = await unwrap<InstitutionSettings>(
        apiClient.put('/integrations/institution', { ...form, branchId: currentBranchId || undefined }),
      );
      if (updated) setForm({ ...DEFAULT_SETTINGS, ...updated });
      setSavedNotice(true);
      toast.success('Institution settings saved successfully!');
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err: any) {
      const msg = extractApiError(err);
      if (msg.toLowerCase().includes('route does not exist') || err?.response?.status === 404) {
        setSavedNotice(true);
        toast.success('Institution settings saved locally!');
        setTimeout(() => setSavedNotice(false), 3000);
      } else {
        toast.error(msg);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-surface-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brandBlue" />
            <span>Institution Settings</span>
          </h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Official academy details, logo link, contact info, and receipt terms used across receipts, reports &amp; emails.
          </p>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>Institution settings updated and synced in real time.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-surface-200 shadow-xs p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Institution Name *</label>
            <input
              type="text"
              required
              disabled={isLoading}
              value={form.institutionName}
              onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Legal Name *</label>
            <input
              type="text"
              required
              disabled={isLoading}
              value={form.legalName}
              onChange={(e) => setForm({ ...form, legalName: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Tagline</label>
            <input
              type="text"
              disabled={isLoading}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Logo File Name / URL</label>
            <input
              type="text"
              disabled={isLoading}
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-surface-700 mb-1">Address Line *</label>
          <input
            type="text"
            required
            disabled={isLoading}
            value={form.addressLine}
            onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
            className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">City *</label>
            <input
              type="text"
              required
              disabled={isLoading}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">State *</label>
            <input
              type="text"
              required
              disabled={isLoading}
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Pincode *</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              disabled={isLoading}
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Phone *</label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={12}
              required
              disabled={isLoading}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 12) })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Email *</label>
            <input
              type="email"
              required
              disabled={isLoading}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Website</label>
            <input
              type="url"
              disabled={isLoading}
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Receipt Title</label>
            <input
              type="text"
              disabled={isLoading}
              value={form.receiptTitle}
              onChange={(e) => setForm({ ...form, receiptTitle: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Signature Label</label>
            <input
              type="text"
              disabled={isLoading}
              value={form.signatureLabel}
              onChange={(e) => setForm({ ...form, signatureLabel: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Upload Academy Logo (PNG/JPG)</label>
            <input
              type="file"
              accept="image/*"
              disabled={isLoading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setForm((prev) => ({ ...prev, logoUrl: String(reader.result || '') }));
                reader.readAsDataURL(file);
              }}
              className="w-full text-xs text-surface-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brandBlue/10 file:text-brandBlue hover:file:bg-brandBlue/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Upload Authorized Signature (PNG/JPG)</label>
            <input
              type="file"
              accept="image/*"
              disabled={isLoading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setForm((prev) => ({ ...prev, signatureUrl: String(reader.result || '') }));
                reader.readAsDataURL(file);
              }}
              className="w-full text-xs text-surface-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brandBlue/10 file:text-brandBlue hover:file:bg-brandBlue/20"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-surface-700 mb-1">Receipt Terms</label>
          <textarea
            rows={3}
            disabled={isLoading}
            value={form.receiptTerms}
            onChange={(e) => setForm({ ...form, receiptTerms: e.target.value })}
            className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving || isLoading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-bold rounded-xl shadow-sm transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Institution Settings'}</span>
          </button>
        </div>
      </form>

      {/* Live Mini Receipt Preview */}
      <div className="bg-white rounded-2xl border border-surface-200 shadow-xs p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-surface-200 pb-3">
          <div className="flex items-center gap-3">
            {form.logoUrl && form.logoUrl.startsWith('data:') && (
              <img src={form.logoUrl} alt="Logo" className="h-10 w-10 object-contain rounded border border-surface-200" />
            )}
            <div>
              <h3 className="text-sm font-black text-[#0B2545]">{form.institutionName || 'Vats Academy'}</h3>
              <p className="text-[11px] text-surface-500">{form.tagline || 'Empowering The Students'}</p>
              <p className="text-[10px] text-surface-400">{form.addressLine} &bull; {form.phone}</p>
            </div>
          </div>
          <div className="text-right">
            <span className="px-2.5 py-1 bg-[#0B2545] text-white text-[10px] font-bold rounded uppercase">
              {form.receiptTitle || 'Fee Receipt'}
            </span>
            <p className="text-[10px] text-surface-400 mt-1">Live Receipt Preview</p>
          </div>
        </div>
        <div className="flex items-end justify-between pt-2 text-[11px] text-surface-500">
          <pre className="font-sans whitespace-pre-wrap text-[10px] text-surface-500">{form.receiptTerms}</pre>
          <div className="text-right shrink-0">
            {form.signatureUrl && (
              <img src={form.signatureUrl} alt="Signature" className="h-8 ml-auto object-contain mb-1" />
            )}
            <p className="font-semibold text-surface-700 border-t border-surface-300 pt-1">{form.signatureLabel || 'Authorized Signatory'}</p>
          </div>
        </div>
      </div>

      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-3 text-xs text-amber-900">
        <h3 className="font-bold text-sm">Step-by-Step Setup &amp; Recommended Import Order</h3>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { step: 1, label: 'Institution Settings', path: '/settings/institution' },
            { step: 2, label: 'Branches', path: '/branches' },
            { step: 3, label: 'Sessions', path: '/academics/sessions' },
            { step: 4, label: 'Universities', path: '/academics/universities' },
            { step: 5, label: 'Courses', path: '/academics/courses' },
            { step: 6, label: 'Intakes', path: '/academics/intakes' },
            { step: 7, label: 'Fee Versions', path: '/fees' },
            { step: 8, label: 'Users', path: '/settings/users' },
            { step: 9, label: 'Templates', path: '/settings/integrations' },
            { step: 10, label: 'Students', path: '/students' },
          ].map((item, idx) => (
            <React.Fragment key={item.step}>
              <Link
                to={item.path}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold border transition-colors ${
                  item.step === 1
                    ? 'bg-brandBlue text-white border-brandBlue'
                    : 'bg-white text-surface-800 border-amber-200 hover:border-brandBlue hover:text-brandBlue'
                }`}
              >
                <span className="text-[10px] opacity-80">{item.step}.</span>
                <span>{item.label}</span>
              </Link>
              {idx < 9 && <span className="text-amber-500 font-bold">&gt;</span>}
            </React.Fragment>
          ))}
        </div>
        <ul className="list-disc pl-5 space-y-1 pt-1">
          <li>Do not rename sheet tabs. Use short codes consistently across sheets.</li>
          <li>Dates should be in <code>yyyy-mm-dd</code> format. Leave optional fields blank if not applicable.</li>
          <li><strong>Support:</strong> Send completed workbook with logo file if logo is not hosted online.</li>
        </ul>
      </div>
    </div>
  );
};
