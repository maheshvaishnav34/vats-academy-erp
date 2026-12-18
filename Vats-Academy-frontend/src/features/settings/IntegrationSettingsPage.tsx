import React, { useState, useEffect } from 'react';
import { useBranchStore } from '../../stores/branchStore';
import { toast } from '../../stores/toastStore';
import { integrationsApi, IntegrationStatusResponse, BranchMapInfo } from '../../api/integrations.api';
import { extractApiError } from '../../api/axiosInstance';
import {
  MessageSquare,
  Mail,
  Building,
  ShieldCheck,
  Send,
  Save,
  Check,
  Sparkles,
  Smartphone,
  Lock,
  DollarSign,
  MapPin,
  Globe,
  ExternalLink,
  Navigation,
  CheckCircle2,
  AlertCircle,
  Play,
  Copy,
} from 'lucide-react';

export const IntegrationSettingsPage: React.FC = () => {
  const { currentBranchName, branches } = useBranchStore();
  const [activeTab, setActiveTab] = useState<'WHATSAPP' | 'SMTP' | 'MAPS' | 'TRIGGERS' | 'BRANCH' | 'TEMPLATES'>('WHATSAPP');
  const [templates, setTemplates] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('vats_notification_templates');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'tpl-1',
        channel: 'WhatsApp',
        eventKey: 'PAYMENT_RECEIPT',
        templateName: 'Fee Payment Receipt',
        subject: 'Fee Receipt {{receipt_number}}',
        body: '[{{branch_name}}] — Fee received: ₹{{amount_paid}} for {{student_id}} ({{student_name}}). Mode: {{payment_method}}. Receipt: {{receipt_number}}. Remaining: ₹{{remaining_balance}}.',
        active: true,
        placeholders: '{{branch_name}}, {{student_id}}, {{student_name}}, {{amount_paid}}, {{remaining_balance}}, {{payment_method}}, {{receipt_number}}',
      },
      {
        id: 'tpl-2',
        channel: 'Email',
        eventKey: 'ADMISSION_CONFIRMATION',
        templateName: 'Admission Confirmation',
        subject: 'Welcome to {{branch_name}} — Admission Confirmed',
        body: 'Dear {{student_name}}, your admission for {{course_name}} ({{session}}) is confirmed. Student ID: {{student_id}}.',
        active: true,
        placeholders: '{{student_name}}, {{student_id}}, {{course_name}}, {{session}}, {{branch_name}}',
      },
      {
        id: 'tpl-3',
        channel: 'WhatsApp',
        eventKey: 'PENDING_REMINDER',
        templateName: 'Pending Fee Reminder',
        subject: 'Fee Due Reminder',
        body: 'Dear {{student_name}}, your pending fee balance of ₹{{remaining_balance}} for {{course_name}} is due. Please clear at the earliest.',
        active: true,
        placeholders: '{{student_name}}, {{course_name}}, {{remaining_balance}}',
      },
    ];
  });
  const [savedSuccess, setSavedSuccess] = useState<string | null>(null);
  const [status, setStatus] = useState<IntegrationStatusResponse | null>(null);
  const [branchMaps, setBranchMaps] = useState<BranchMapInfo[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');

  // Test WhatsApp State
  const [testPhone, setTestPhone] = useState('919876543210');
  const [testWaMsg, setTestWaMsg] = useState('Test notification from Vats Academy ERP Portal');
  const [testWaTemplate, setTestWaTemplate] = useState('hello_world');
  const [liveCoords, setLiveCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isSendingWa, setIsSendingWa] = useState(false);
  const [waResult, setWaResult] = useState<any>(null);

  // Test Email State
  const [testEmailAddr, setTestEmailAddr] = useState('student@example.com');
  const [testEmailSubj, setTestEmailSubj] = useState('Vats Academy Admission & Fee Notification Verification');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailResult, setEmailResult] = useState<any>(null);

  // Trigger test states
  const [isTriggering, setIsTriggering] = useState<string | null>(null);
  const [triggerResult, setTriggerResult] = useState<any>(null);

  // Form states for Settings
  const [waSettings, setWaSettings] = useState({
    provider: 'META_CLOUD',
    studentFacingNumber: '+91-9876543210',
    adminForwardNumber: '+91-9999999999',
    phoneNumberId: '••••••••8129',
    businessAccountId: '••••••••4912',
    accessToken: '••••••••••••••••••••••••',
    webhookToken: 'vats_wa_webhook_secure_2026',
  });

  const [smtpSettings, setSmtpSettings] = useState({
    host: 'smtp.gmail.com',
    port: '587',
    secure: false,
    user: 'notifications@vatsacademy.com',
    pass: '••••••••••••••••',
    fromName: 'Vats Academy ERP Portal',
    fromEmail: 'no-reply@vatsacademy.com',
  });

  const [branchSettings, setBranchSettings] = useState({
    receiptPrefix: 'VA-REC-HQ',
    gstEnabled: true,
    gstNumber: '07AAAAA0000A1Z5',
    timezone: 'Asia/Kolkata (IST +5:30)',
    currency: 'INR (₹)',
    defaultIntake: 'Autumn Intake 2026',
  });

  const fetchStatusAndMaps = async () => {
    try {
      const [statusRes, mapsRes] = await Promise.all([
        integrationsApi.getStatus(),
        integrationsApi.getAllBranchesMap(),
      ]);
      setStatus(statusRes);
      setBranchMaps(mapsRes);
      if (mapsRes.length > 0 && !selectedBranchId) {
        setSelectedBranchId(mapsRes[0].id);
      }
    } catch (err) {
      console.warn('Could not load integration status:', err);
    }
  };

  useEffect(() => {
    fetchStatusAndMaps();
  }, []);

  const handleSendTestWhatsApp = async () => {
    const cleaned = testPhone.replace(/\D/g, '');
    if (cleaned.length < 10) {
      toast.error('Please enter a valid 10-digit WhatsApp number (with country code, e.g. 919876543210)');
      return;
    }
    const normalizedPhone = cleaned.length === 10 ? `91${cleaned}` : cleaned;
    setIsSendingWa(true);
    setWaResult(null);
    try {
      const res = await integrationsApi.testWhatsApp({
        phone: normalizedPhone,
        message: testWaTemplate ? undefined : testWaMsg,
        templateName: testWaTemplate || undefined,
      });
      setWaResult(res);
      if (status?.whatsapp?.mode !== 'LIVE' || res?.mode === 'SIMULATION') {
        toast.info('Simulation Mode: Meta WhatsApp credentials not configured, so no real WhatsApp message was sent.');
      } else {
        toast.success('WhatsApp test message dispatched successfully!');
      }
    } catch (err: any) {
      const msg = extractApiError(err);
      toast.error(`WhatsApp test failed: ${msg}`);
      setWaResult({ error: msg });
    } finally {
      setIsSendingWa(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmailAddr || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmailAddr.trim())) {
      toast.error('Please enter a valid recipient email address');
      return;
    }
    setIsSendingEmail(true);
    setEmailResult(null);
    try {
      const res = await integrationsApi.testEmail({
        email: testEmailAddr.trim(),
        subject: testEmailSubj,
      });
      setEmailResult(res);
      if (status?.smtp?.mode !== 'LIVE' || res?.mode === 'SIMULATION') {
        toast.info('Simulation Mode: SMTP credentials not configured, so no real email was sent.');
      } else {
        toast.success('SMTP test email dispatched successfully!');
      }
    } catch (err: any) {
      const msg = extractApiError(err);
      toast.error(`SMTP test failed: ${msg}`);
      setEmailResult({ error: msg });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleRunTrigger = async (type: 'admission' | 'receipt' | 'reminder') => {
    setIsTriggering(type);
    setTriggerResult(null);
    try {
      let res;
      if (type === 'admission') {
        res = await integrationsApi.testAdmissionTrigger({});
        toast.success('Admission confirmation multi-channel trigger executed!');
      } else if (type === 'receipt') {
        res = await integrationsApi.testReceiptTrigger({});
        toast.success('Fee receipt multi-channel trigger executed!');
      } else {
        res = await integrationsApi.testReminderTrigger({ amountDue: 25000, dueDate: '15 Dec 2026' });
        toast.success('Fee reminder multi-channel trigger executed!');
      }
      setTriggerResult({ type, ...res });
    } catch (err: any) {
      const msg = extractApiError(err);
      toast.error(`Trigger failed: ${msg}`);
      setTriggerResult({ type, error: msg });
    } finally {
      setIsTriggering(null);
    }
  };

  const handleSave = async (tab: string) => {
    try {
      const section =
        tab === 'WhatsApp API'
          ? 'whatsapp'
          : tab === 'SMTP Configuration'
          ? 'smtp'
          : 'branch_rules';
      const settings =
        section === 'whatsapp'
          ? waSettings
          : section === 'smtp'
          ? smtpSettings
          : branchSettings;

      await integrationsApi.saveConfig(section, settings);
      const updatedStatus = await integrationsApi.getStatus().catch(() => null);
      if (updatedStatus) setStatus(updatedStatus);

      const msg = `${tab} configuration saved and synced in real time!`;
      setSavedSuccess(msg);
      toast.success(msg);
      setTimeout(() => setSavedSuccess(null), 3000);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const selectedBranchMap = branchMaps.find((b) => b.id === selectedBranchId) || branchMaps[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-surface-900">Third-Party Platform Integrations</h1>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-brandBlue text-white rounded-full">
              Production Gateways
            </span>
          </div>
          <p className="text-xs text-surface-500 mt-0.5">
            Manage WhatsApp Business Cloud API, automated SMTP email delivery, Google Maps Platform, and multi-channel triggers
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-surface-100 p-1 rounded-xl border border-surface-200 overflow-x-auto">
          <button
            onClick={() => setActiveTab('WHATSAPP')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'WHATSAPP'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-surface-600 hover:text-surface-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>WhatsApp API</span>
          </button>
          <button
            onClick={() => setActiveTab('SMTP')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'SMTP'
                ? 'bg-white text-brandBlue shadow-xs'
                : 'text-surface-600 hover:text-surface-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-brandBlue" />
            <span>SMTP Email</span>
          </button>
          <button
            onClick={() => setActiveTab('MAPS')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'MAPS'
                ? 'bg-white text-rose-700 shadow-xs'
                : 'text-surface-600 hover:text-surface-900'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-rose-600" />
            <span>Google Maps</span>
          </button>
          <button
            onClick={() => setActiveTab('TRIGGERS')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'TRIGGERS'
                ? 'bg-white text-amber-700 shadow-xs'
                : 'text-surface-600 hover:text-surface-900'
            }`}
          >
            <Play className="w-3.5 h-3.5 text-amber-600" />
            <span>Live Triggers</span>
          </button>
          <button
            onClick={() => setActiveTab('BRANCH')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'BRANCH'
                ? 'bg-white text-purple-700 shadow-xs'
                : 'text-surface-600 hover:text-surface-900'
            }`}
          >
            <Building className="w-3.5 h-3.5 text-purple-600" />
            <span>Branch Rules</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('TEMPLATES')}
            className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all ${
              activeTab === 'TEMPLATES'
                ? 'bg-white text-brandBlue shadow-2xs'
                : 'text-surface-500 hover:text-surface-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Templates</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{savedSuccess}</span>
        </div>
      )}

      {/* ─── TAB 1: WHATSAPP BUSINESS API ─── */}
      {activeTab === 'WHATSAPP' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-100">
              <h3 className="text-sm font-bold text-surface-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span>Meta WhatsApp Cloud API Configuration</span>
              </h3>
              <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                status?.whatsapp.mode === 'LIVE'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {status?.whatsapp.mode === 'LIVE' ? '● LIVE MODE' : '○ SIMULATION MODE'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Provider Architecture</label>
                <select
                  value={waSettings.provider}
                  onChange={(e) => setWaSettings({ ...waSettings, provider: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-semibold"
                >
                  <option value="META_CLOUD">Meta Cloud API (Official v21.0)</option>
                  <option value="GUPSHUP">Gupshup Enterprise</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Phone Number ID</label>
                <input
                  type="text"
                  value={waSettings.phoneNumberId}
                  onChange={(e) => setWaSettings({ ...waSettings, phoneNumberId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Business Account ID</label>
                <input
                  type="text"
                  value={waSettings.businessAccountId}
                  onChange={(e) => setWaSettings({ ...waSettings, businessAccountId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Webhook Verify Token</label>
                <input
                  type="text"
                  value={waSettings.webhookToken}
                  onChange={(e) => setWaSettings({ ...waSettings, webhookToken: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 text-xs text-surface-600 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-surface-800">Webhook Receiver URL:</p>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${(import.meta as any).env?.VITE_API_BASE_URL || 'https://vats-academy-backend.vercel.app/api/v1'}/integrations/whatsapp/webhook`;
                    navigator.clipboard?.writeText(url);
                    toast.success('Webhook URL copied to clipboard');
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-white hover:bg-surface-100 border border-surface-200 rounded text-[11px] font-semibold text-surface-700"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </button>
              </div>
              <code className="text-[11px] font-mono text-brandBlue block bg-white px-2 py-1 rounded border border-surface-200 break-all">
                {`${(import.meta as any).env?.VITE_API_BASE_URL || 'https://vats-academy-backend.vercel.app/api/v1'}/integrations/whatsapp/webhook`}
              </code>
              <p className="text-[11px] text-surface-500">
                Supports Meta Cloud API automatic webhook challenge verification (GET) and status callbacks (POST: sent, delivered, read, failed).
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Permanent Access Token (System User)</label>
              <input
                type="password"
                value={waSettings.accessToken}
                onChange={(e) => setWaSettings({ ...waSettings, accessToken: e.target.value })}
                placeholder="EAAG..."
                className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleSave('WhatsApp API')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save WhatsApp Gateway</span>
              </button>
            </div>
          </div>

          {/* Test WhatsApp Messenger */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-surface-800 flex items-center gap-1.5">
              <Send className="w-4 h-4 text-emerald-600" />
              <span>Live WhatsApp Dispatch Tester</span>
            </h4>
            <p className="text-xs text-surface-500">
              Trigger real-time message or Meta-approved template dispatch to verify gateway health and delivery logs.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Recipient Mobile Number</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={12}
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="e.g. 919876543210"
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Approved Template (Optional)</label>
                <select
                  value={testWaTemplate}
                  onChange={(e) => setTestWaTemplate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl"
                >
                  <option value="">Free-form Text Message</option>
                  <option value="hello_world">hello_world (Meta Default)</option>
                  <option value="admission_confirmation">admission_confirmation</option>
                  <option value="fee_payment_receipt">fee_payment_receipt</option>
                  <option value="fee_payment_reminder">fee_payment_reminder</option>
                  <option value="fee_collection_alert">fee_collection_alert</option>
                </select>
              </div>

              {!testWaTemplate && (
                <div>
                  <label className="block text-xs font-semibold text-surface-700 mb-1">Custom Message Body</label>
                  <textarea
                    rows={3}
                    value={testWaMsg}
                    onChange={(e) => setTestWaMsg(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleSendTestWhatsApp}
                disabled={isSendingWa || !testPhone}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isSendingWa ? (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Send WhatsApp Test</span>
              </button>

              {waResult && (
                <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-surface-800">Gateway Result</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        waResult.success ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {waResult.isMock ? 'Simulation Sent' : waResult.success ? 'Delivered' : 'Failed'}
                    </span>
                  </div>
                  <pre className="text-[10px] font-mono text-surface-600 overflow-x-auto whitespace-pre-wrap bg-white p-2 rounded border border-surface-200">
                    {JSON.stringify(waResult, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: ENCRYPTED SMTP EMAIL ─── */}
      {activeTab === 'SMTP' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-100">
              <h3 className="text-sm font-bold text-surface-900 flex items-center gap-2">
                <Mail className="w-4 h-4 text-brandBlue" />
                <span>SMTP Email Delivery Configuration</span>
              </h3>
              <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                status?.smtp.isConfigured || emailResult?.isMock === false
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {status?.smtp.isConfigured || emailResult?.isMock === false ? '● LIVE SMTP' : '○ SIMULATION MODE'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">SMTP Host</label>
                <input
                  type="text"
                  value={smtpSettings.host}
                  onChange={(e) => setSmtpSettings({ ...smtpSettings, host: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">SMTP Port</label>
                <input
                  type="text"
                  value={smtpSettings.port}
                  onChange={(e) => setSmtpSettings({ ...smtpSettings, port: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">SMTP Username / Email</label>
                <input
                  type="email"
                  value={smtpSettings.user}
                  onChange={(e) => setSmtpSettings({ ...smtpSettings, user: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">SMTP Password / App Secret</label>
                <input
                  type="password"
                  value={smtpSettings.pass}
                  onChange={(e) => setSmtpSettings({ ...smtpSettings, pass: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Sender Display Name</label>
                <input
                  type="text"
                  value={smtpSettings.fromName}
                  onChange={(e) => setSmtpSettings({ ...smtpSettings, fromName: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">From Email Address</label>
                <input
                  type="email"
                  value={smtpSettings.fromEmail}
                  onChange={(e) => setSmtpSettings({ ...smtpSettings, fromEmail: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleSave('SMTP Configuration')}
                className="px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save SMTP Settings</span>
              </button>
            </div>
          </div>

          {/* Test Email Form */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-surface-800 flex items-center gap-1.5">
              <Send className="w-4 h-4 text-brandBlue" />
              <span>Live SMTP Email Tester</span>
            </h4>
            <p className="text-xs text-surface-500">
              Send an automated HTML test email using the Nodemailer engine and check delivery confirmation.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Recipient Email Address</label>
                <input
                  type="email"
                  value={testEmailAddr}
                  onChange={(e) => setTestEmailAddr(e.target.value)}
                  placeholder="e.g. student@vatsacademy.com"
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Email Subject Line</label>
                <input
                  type="text"
                  value={testEmailSubj}
                  onChange={(e) => setTestEmailSubj(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl"
                />
              </div>

              <button
                type="button"
                onClick={handleSendTestEmail}
                disabled={isSendingEmail || !testEmailAddr}
                className="w-full py-2.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isSendingEmail ? (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Dispatch SMTP Test Email</span>
              </button>

              {emailResult && (
                <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 text-xs font-mono space-y-1">
                  <span className="font-bold text-surface-800 block">Delivery Log:</span>
                  <pre className="text-[10px] text-surface-600 overflow-x-auto whitespace-pre-wrap">
                    {JSON.stringify(emailResult, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 3: GOOGLE MAPS PLATFORM INTEGRATION ─── */}
      {activeTab === 'MAPS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Maps Overview & Controls */}
            <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-surface-100">
                <h3 className="text-sm font-bold text-surface-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-rose-600" />
                  <span>Google Maps Platform Integration</span>
                </h3>
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                  status?.googleMaps.hasApiKey
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {status?.googleMaps.hasApiKey ? '● GOOGLE MAPS API KEY' : '○ SMART EMBED ACTIVE'}
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-surface-700 mb-1">
                    Select Branch Location to Preview
                  </label>
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-semibold"
                  >
                    {branchMaps.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.city}, {b.code})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedBranchMap && (
                  <div className="p-3.5 bg-surface-50 rounded-xl border border-surface-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-surface-900">{selectedBranchMap.name}</span>
                      <span className="px-2 py-0.5 bg-blue-100 text-brandBlue font-mono text-[10px] font-bold rounded">
                        {selectedBranchMap.code}
                      </span>
                    </div>
                    <p className="text-surface-600">
                      {selectedBranchMap.address || `${selectedBranchMap.city}, ${selectedBranchMap.state}`}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-surface-500 font-mono">
                      <span>Lat: {selectedBranchMap.latitude}</span>
                      <span>Lng: {selectedBranchMap.longitude}</span>
                    </div>

                    <div className="pt-2 flex items-center gap-2">
                      <a
                        href={selectedBranchMap.mapLinks.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-brandBlue font-bold rounded-lg text-xs flex items-center gap-1 transition-colors"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>Directions</span>
                      </a>
                      <a
                        href={selectedBranchMap.mapLinks.externalSearchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-surface-200 hover:bg-surface-300 text-surface-700 font-bold rounded-lg text-xs flex items-center gap-1 transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Google Maps</span>
                      </a>
                      <button
                        type="button"
                        disabled={isLocating}
                        onClick={() => {
                          if (!navigator.geolocation) {
                            toast.error('Geolocation is not supported by your browser');
                            return;
                          }
                          setIsLocating(true);
                          navigator.geolocation.getCurrentPosition(
                            (pos) => {
                              setLiveCoords({
                                lat: Number(pos.coords.latitude.toFixed(6)),
                                lng: Number(pos.coords.longitude.toFixed(6)),
                              });
                              setIsLocating(false);
                              toast.success('Real-time GPS location loaded on map!');
                            },
                            (err) => {
                              setIsLocating(false);
                              toast.error(err.message || 'Location permission denied');
                            },
                            { enableHighAccuracy: true, timeout: 10000 },
                          );
                        }}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>{isLocating ? 'Locating...' : 'Use My Current Location'}</span>
                      </button>
                    </div>
                    {liveCoords && (
                      <p className="text-[11px] font-mono text-emerald-700 pt-1">
                        Live GPS: Lat {liveCoords.lat}, Lng {liveCoords.lng}
                      </p>
                    )}
                  </div>
                )}

                <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200/80 text-[11px] text-blue-900 space-y-1">
                  <p className="font-bold">Automated Geocoding & Coordinate Fallbacks:</p>
                  <p>
                    Branches without custom coordinates automatically inherit regional campus landmarks (Delhi HQ: 28.6139, 77.2090; North Branch: 28.7159, 77.1147; Jaipur: 26.9124, 75.7873).
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Embedded Google Map */}
            <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-surface-900 text-xs">Live Interactive Map Viewer</span>
                <span className="text-[11px] text-surface-400">Google Maps Platform Embed</span>
              </div>

              {selectedBranchMap && (
                <div className="rounded-xl overflow-hidden border border-surface-200 shadow-inner bg-surface-100">
                  <iframe
                    title={`Google Map - ${selectedBranchMap.name}`}
                    src={
                      liveCoords
                        ? `https://maps.google.com/maps?q=${liveCoords.lat},${liveCoords.lng}&z=15&output=embed`
                        : selectedBranchMap.mapLinks.embedUrl
                    }
                    className="w-full h-88 border-0"
                    loading="lazy"
                    allowFullScreen
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 4: LIVE EVENT TRIGGERS (ADMISSIONS, RECEIPTS, REMINDERS) ─── */}
      {activeTab === 'TRIGGERS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs space-y-4">
            <div className="pb-3 border-b border-surface-100">
              <h3 className="text-sm font-bold text-surface-900 flex items-center gap-2">
                <Play className="w-4 h-4 text-amber-600" />
                <span>Multi-Channel Automation Triggers</span>
              </h3>
              <p className="text-xs text-surface-500 mt-0.5">
                Execute end-to-end multi-channel notifications (WhatsApp + SMTP Email) for real admissions and fee collections
              </p>
            </div>

            <div className="space-y-4">
              {/* Trigger 1: Admission Confirmation */}
              <div className="p-4 bg-surface-50 rounded-xl border border-surface-200 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-surface-900">1. Admission Confirmation Trigger</h4>
                  <p className="text-[11px] text-surface-500">
                    Dispatches welcome email with enrollment code + WhatsApp template to student & alerts Branch Manager.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRunTrigger('admission')}
                  disabled={Boolean(isTriggering)}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                >
                  {isTriggering === 'admission' ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>Test Admission Trigger</span>
                </button>
              </div>

              {/* Trigger 2: Fee Receipt Dispatch */}
              <div className="p-4 bg-surface-50 rounded-xl border border-surface-200 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-surface-900">2. Fee Receipt Dispatch Trigger</h4>
                  <p className="text-[11px] text-surface-500">
                    Dispatches official receipt HTML email + WhatsApp receipt summary with amount, payment mode, and receipt number.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRunTrigger('receipt')}
                  disabled={Boolean(isTriggering)}
                  className="px-3.5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                >
                  {isTriggering === 'receipt' ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>Test Fee Receipt Trigger</span>
                </button>
              </div>

              {/* Trigger 3: Fee Due Reminder */}
              <div className="p-4 bg-surface-50 rounded-xl border border-surface-200 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-surface-900">3. Fee Due Date Reminder Trigger</h4>
                  <p className="text-[11px] text-surface-500">
                    Dispatches scheduled upcoming installment reminder with due date and balance payment instructions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRunTrigger('reminder')}
                  disabled={Boolean(isTriggering)}
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                >
                  {isTriggering === 'reminder' ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>Test Reminder Trigger</span>
                </button>
              </div>
            </div>
          </div>

          {/* Trigger Execution Result Output */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-surface-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Trigger Output & Audit Verification</span>
              </h4>
              <a
                href="/settings/notification-logs"
                className="text-[11px] font-bold text-brandBlue hover:underline"
              >
                View Dispatch Logs &rarr;
              </a>
            </div>
            <p className="text-xs text-surface-500">
              Shows real-time response from notification orchestration engine and database record updates.
            </p>

            {triggerResult ? (
              <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 font-mono text-xs space-y-1">
                <span className="font-bold text-surface-800 block">Execution Payload:</span>
                <pre className="text-[10px] text-surface-700 overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(triggerResult, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="p-8 text-center bg-surface-50 rounded-xl border border-dashed border-surface-200 text-surface-400 text-xs">
                Click any trigger on the left to execute multi-channel dispatch.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 5: BRANCH LEVEL RULES & FISCAL PREFERENCES ─── */}
      {activeTab === 'BRANCH' && (
        <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-xs max-w-2xl space-y-4">
          <div className="pb-3 border-b border-surface-100">
            <h3 className="text-sm font-bold text-surface-900 flex items-center gap-2">
              <Building className="w-4 h-4 text-purple-600" />
              <span>Branch Settings & Fiscal Preferences ({currentBranchName})</span>
            </h3>
            <p className="text-xs text-surface-500 mt-0.5">
              Auto-receipt number prefix, GST tax toggle, and default intake mapping
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Auto Receipt Number Prefix
              </label>
              <input
                type="text"
                value={branchSettings.receiptPrefix}
                onChange={(e) => setBranchSettings({ ...branchSettings, receiptPrefix: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Default Intake Mapping
              </label>
              <input
                type="text"
                value={branchSettings.defaultIntake}
                onChange={(e) => setBranchSettings({ ...branchSettings, defaultIntake: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Base Currency</label>
              <input
                type="text"
                readOnly
                value={branchSettings.currency}
                className="w-full px-3 py-2 text-xs bg-surface-100 border border-surface-200 rounded-xl text-surface-600 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Timezone</label>
              <input
                type="text"
                readOnly
                value={branchSettings.timezone}
                className="w-full px-3 py-2 text-xs bg-surface-100 border border-surface-200 rounded-xl text-surface-600"
              />
            </div>

            <div className="sm:col-span-2 p-3 bg-surface-50 rounded-xl border border-surface-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-surface-800">Local Tax / GST Toggle</p>
                <p className="text-[11px] text-surface-500">
                  Itemize GST breakdown on student invoices and receipts
                </p>
              </div>
              <input
                type="checkbox"
                checked={branchSettings.gstEnabled}
                onChange={(e) => setBranchSettings({ ...branchSettings, gstEnabled: e.target.checked })}
                className="w-4 h-4 rounded text-brandBlue focus:ring-brandBlue border-surface-300"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="button"
              onClick={() => handleSave('Branch Rules')}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Update Branch Preferences</span>
            </button>
          </div>
        </div>
      )}
      {/* ─── TAB 6: NOTIFICATION TEMPLATES ─── */}
      {activeTab === 'TEMPLATES' && (
        <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-surface-900">Notification Templates</h3>
              <p className="text-xs text-surface-500 mt-0.5">
                Optional custom Email &amp; WhatsApp templates. Use placeholders exactly as written.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setTemplates([
                    ...templates,
                    {
                      id: `tpl-${Date.now()}`,
                      channel: 'WhatsApp',
                      eventKey: 'CUSTOM_EVENT',
                      templateName: 'New Custom Template',
                      subject: '',
                      body: 'Dear {{student_name}}, ...',
                      active: true,
                      placeholders: '{{student_name}}, {{student_id}}, {{branch_name}}',
                    },
                  ])
                }
                className="px-3 py-1.5 bg-surface-100 hover:bg-surface-200 text-surface-800 text-xs font-semibold rounded-xl"
              >
                + Add Template
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('vats_notification_templates', JSON.stringify(templates));
                  toast.success('Notification templates saved!');
                }}
                className="px-4 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Templates</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {templates.map((tpl, idx) => (
              <div key={tpl.id} className="p-4 bg-surface-50 rounded-xl border border-surface-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Channel</label>
                    <select
                      value={tpl.channel}
                      onChange={(e) => {
                        const next = [...templates];
                        next[idx].channel = e.target.value;
                        setTemplates(next);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-surface-200 rounded-lg"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Email">Email</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Event Key</label>
                    <input
                      type="text"
                      value={tpl.eventKey}
                      onChange={(e) => {
                        const next = [...templates];
                        next[idx].eventKey = e.target.value;
                        setTemplates(next);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-surface-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Template Name</label>
                    <input
                      type="text"
                      value={tpl.templateName}
                      onChange={(e) => {
                        const next = [...templates];
                        next[idx].templateName = e.target.value;
                        setTemplates(next);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-surface-200 rounded-lg"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-surface-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tpl.active}
                        onChange={(e) => {
                          const next = [...templates];
                          next[idx].active = e.target.checked;
                          setTemplates(next);
                        }}
                        className="w-4 h-4 rounded text-brandBlue"
                      />
                      <span>Active</span>
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Subject</label>
                    <input
                      type="text"
                      value={tpl.subject}
                      onChange={(e) => {
                        const next = [...templates];
                        next[idx].subject = e.target.value;
                        setTemplates(next);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-surface-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Supported Placeholders</label>
                    <input
                      type="text"
                      readOnly
                      value={tpl.placeholders}
                      className="w-full px-2.5 py-1.5 text-xs bg-surface-100 border border-surface-200 rounded-lg font-mono text-surface-600"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Body</label>
                  <textarea
                    rows={2}
                    value={tpl.body}
                    onChange={(e) => {
                      const next = [...templates];
                      next[idx].body = e.target.value;
                      setTemplates(next);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-surface-200 rounded-lg"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
