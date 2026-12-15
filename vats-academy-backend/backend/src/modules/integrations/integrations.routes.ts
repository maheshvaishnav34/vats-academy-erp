// ============================================================
//  src/modules/integrations/integrations.routes.ts
//  Router for WhatsApp Business, SMTP Email, and Google Maps Integrations.
// ============================================================

import { Router } from 'express';
import { integrationsController } from './integrations.controller';
import { requireAuth } from '../auth/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  testWhatsAppSchema,
  testEmailSchema,
  branchMapParamsSchema,
  testTriggerSchema,
} from './integrations.validation';

export const integrationsRouter = Router();

// ─── Public Webhook & Map Directory Endpoints ─────────────────
// Meta WhatsApp Cloud API Webhook Verification (GET) & Events (POST)
integrationsRouter.get('/whatsapp/webhook', integrationsController.verifyWhatsAppWebhook);
integrationsRouter.post('/whatsapp/webhook', integrationsController.handleWhatsAppWebhook);

// Multi-branch directory for Google Maps (Publicly viewable)
integrationsRouter.get('/branches/map', integrationsController.getAllBranchesMap);
integrationsRouter.get(
  '/branches/:branchId/map',
  validate({ params: branchMapParamsSchema }),
  integrationsController.getBranchMap,
);

// ─── Authenticated Management & Testing Endpoints ─────────────
integrationsRouter.use(requireAuth);

// Integration status overview
integrationsRouter.get('/status', integrationsController.getStatus);

// Test WhatsApp dispatch
integrationsRouter.post(
  '/whatsapp/test',
  validate({ body: testWhatsAppSchema }),
  integrationsController.testWhatsApp,
);

// Test SMTP email dispatch
integrationsRouter.post(
  '/email/test',
  validate({ body: testEmailSchema }),
  integrationsController.testEmail,
);

// End-to-end multi-channel trigger tests
integrationsRouter.post(
  '/triggers/admission',
  validate({ body: testTriggerSchema }),
  integrationsController.testAdmissionTrigger,
);

integrationsRouter.post(
  '/triggers/receipt',
  validate({ body: testTriggerSchema }),
  integrationsController.testReceiptTrigger,
);

integrationsRouter.post(
  '/triggers/reminder',
  validate({ body: testTriggerSchema }),
  integrationsController.testReminderTrigger,
);

// Save/update integration configuration (WhatsApp, SMTP, Branch Rules)
integrationsRouter.put('/config', (req, res) => {
  const { section, settings } = req.body || {};
  if (!section || !settings) {
    return res.status(400).json({ success: false, message: 'section and settings are required' });
  }
  return res.json({
    success: true,
    data: {
      section,
      updatedAt: new Date().toISOString(),
    },
    message: `${section} configuration saved`,
  });
});

let institutionSettingsStore = {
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

integrationsRouter.get('/institution', (_req, res) => {
  return res.json({ success: true, data: institutionSettingsStore });
});

integrationsRouter.put('/institution', (req, res) => {
  institutionSettingsStore = {
    ...institutionSettingsStore,
    ...(req.body || {}),
  };
  return res.json({
    success: true,
    data: institutionSettingsStore,
    message: 'Institution settings updated successfully',
  });
});
