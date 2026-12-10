/**
 * Formats a number to Indian Rupee standard notation (₹ 1,50,000.00)
 */
export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return '₹ 0.00';
  }
  const numeric = Number(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(numeric);
}

/**
 * Formats an ISO date string to readable format (e.g. 21 Nov 2026)
 */
export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

/**
 * Formats an ISO datetime string (e.g. 21 Nov 2026, 02:30 PM)
 */
export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return dateStr;
  }
}

/**
 * Normalizes and formats status badges
 */
export function getStatusColor(status: string | undefined): {
  bg: string;
  text: string;
  border: string;
} {
  const s = (status || '').toUpperCase();
  switch (s) {
    case 'ACTIVE':
    case 'APPROVED':
    case 'SUCCESS':
    case 'SUCCESSFUL':
    case 'PROCESSED':
    case 'VERIFIED':
    case 'CONVERTED':
    case 'PAID':
    case 'OPEN':
      return { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' };

    case 'REGISTERED':
    case 'ADMITTED':
    case 'ENROLLED':
    case 'APPLICATION_CREATED':
      return { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' };

    case 'COMPLETED':
    case 'CONFIRMED':
    case 'COUNSELLED':
      return { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' };

    case 'TRANSFERRED':
    case 'ASSIGNED':
      return { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' };

    case 'WITHDRAWN':
    case 'DOCUMENTS_PENDING':
      return { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' };

    case 'UPLOADED':
    case 'NEW':
      return { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' };

    case 'COUNSELLING_SCHEDULED':
      return { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' };

    case 'PENDING':
    case 'UPCOMING':
    case 'CONTACTED':
    case 'QUALIFIED':
    case 'PROPOSAL_SENT':
    case 'UNDER_REVIEW':
    case 'REQUESTED':
    case 'PARTIALLY_PAID':
    case 'SUBMITTED':
      return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' };

    case 'SUSPENDED':
    case 'REJECTED':
    case 'FAILED':
    case 'CANCELLED':
    case 'LOST':
    case 'OVERDUE':
      return { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' };

    case 'CLOSED':
    case 'INACTIVE':
    case 'ALUMNI':
    case 'DROPOUT':
    case 'UNPAID':
    case 'DRAFT':
    default:
      return { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200' };
  }
}

/**
 * Initiates a browser download for a Blob payload
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

/**
 * Converts a numeric amount to Indian English words (e.g. 2,25,000 -> Two Lakh Twenty Five Thousand Only)
 */
export function amountToWords(num: number | string | null | undefined): string {
  if (num === null || num === undefined || isNaN(Number(num))) return 'Zero Rupees Only';
  const n = Math.floor(Math.abs(Number(num)));
  if (n === 0) return 'Zero Rupees Only';

  const units = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const convertLessThanOneThousand = (val: number): string => {
    let current = '';
    if (val >= 100) {
      current += units[Math.floor(val / 100)] + ' Hundred ';
      val %= 100;
    }
    if (val >= 20) {
      current += tens[Math.floor(val / 10)] + ' ';
      val %= 10;
    }
    if (val > 0) {
      current += units[val] + ' ';
    }
    return current.trim();
  };

  let remainder = n;
  let wordResult = '';

  // Crores (1,00,00,000)
  const crores = Math.floor(remainder / 10000000);
  if (crores > 0) {
    wordResult += convertLessThanOneThousand(crores) + ' Crore ';
    remainder %= 10000000;
  }

  // Lakhs (1,00,000)
  const lakhs = Math.floor(remainder / 100000);
  if (lakhs > 0) {
    wordResult += convertLessThanOneThousand(lakhs) + ' Lakh ';
    remainder %= 100000;
  }

  // Thousands (1,000)
  const thousands = Math.floor(remainder / 1000);
  if (thousands > 0) {
    wordResult += convertLessThanOneThousand(thousands) + ' Thousand ';
    remainder %= 1000;
  }

  // Hundreds and units
  if (remainder > 0) {
    wordResult += convertLessThanOneThousand(remainder) + ' ';
  }

  return `${wordResult.trim()} Only`;
}
