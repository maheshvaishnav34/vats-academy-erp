import React, { useEffect, useState } from 'react';
import { feesApi } from '../../api/fees.api';
import { formatCurrency, formatDate, amountToWords } from '../../utils/formatters';
import { Printer, X, Download, ShieldCheck } from 'lucide-react';
import { Receipt } from '../../types/models.types';

interface OfficialFeeReceiptModalProps {
  receipt: Receipt | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OfficialFeeReceiptModal: React.FC<OfficialFeeReceiptModalProps> = ({
  receipt,
  isOpen,
  onClose,
}) => {
  const [fullReceipt, setFullReceipt] = useState<any>(receipt);
  const [isLoading, setIsLoading] = useState(false);
  const instSettings = (() => {
    try {
      const branchId = fullReceipt?.branch?.id || receipt?.branch?.id || receipt?.student?.branch?.id;
      const globalRaw = localStorage.getItem('vats_institution_settings');
      const branchRaw = branchId ? localStorage.getItem(`vats_institution_settings_${branchId}`) : null;
      const g = globalRaw ? JSON.parse(globalRaw) : {};
      const b = branchRaw ? JSON.parse(branchRaw) : {};
      return {
        ...g,
        ...b,
        logoUrl: (b.logoUrl && b.logoUrl.startsWith('data:')) ? b.logoUrl : (g.logoUrl || b.logoUrl),
        signatureUrl: (b.signatureUrl && b.signatureUrl.startsWith('data:')) ? b.signatureUrl : (g.signatureUrl || b.signatureUrl),
      };
    } catch {
      return {};
    }
  })();

  useEffect(() => {
    if (receipt?.id) {
      setFullReceipt(receipt);
      setIsLoading(true);
      feesApi
        .getReceiptById(receipt.id)
        .then((data: any) => {
          if (data) {
            setFullReceipt(data);
          }
        })
        .catch((err) => {
          console.warn('Could not fetch full receipt details, using base receipt data:', err);
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setFullReceipt(receipt);
    }
  }, [receipt]);

  if (!isOpen || !receipt) return null;

  // Extract dynamic fields with realistic defaults matching reference
  const student = fullReceipt?.student || receipt?.student;
  const payment = fullReceipt?.payment || receipt?.payment;
  const branch = fullReceipt?.branch || receipt?.branch || student?.branch;
  const course = student?.course;
  const session = student?.academicSession;

  const studentName = student
    ? `${student.firstName} ${student.lastName || ''}`.trim()
    : 'Registered Student';
  const studentCode = student?.studentCode || 'N/A';
  const courseName = course?.name || student?.courseName || 'Higher Education Program';
  const courseCode = course?.code || 'GEN';
  const sessionName = session?.name || '2026-28';
  const durationVal = course?.duration || course?.durationYears || 2;
  const semestersVal = course?.totalSemesters || course?.durationSemesters || durationVal * 2;
  const durationText = `${durationVal} Years (${semestersVal} Semesters)`;
  const modeOfStudy = 'Online';
  const semesterText = '2-4';

  const amountPaid = Number(fullReceipt?.amount ?? receipt?.amount ?? payment?.amount ?? 0);
  const formattedAmount = Number(amountPaid).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const words = amountToWords(amountPaid);

  const receiptDateRaw =
    fullReceipt?.receiptDate || fullReceipt?.paidAt || receipt?.createdAt || new Date();
  const receiptDateFormatted = formatDate(receiptDateRaw);

  const receiptNumberDisplay =
    fullReceipt?.receiptNo ||
    fullReceipt?.receiptNumber ||
    receipt?.receiptNo ||
    receipt?.receiptNumber ||
    `FR/ONLINE/${courseCode}/${sessionName.replace('/', '-')}/03638`;

  const paymentMethod = (fullReceipt?.method || payment?.method || 'Cash').toUpperCase();
  const paymentRefNo =
    payment?.referenceNo ||
    payment?.transactionRef ||
    payment?.paymentNo ||
    fullReceipt?.paymentId?.slice(0, 8) ||
    '0082837';

  const bankName = 'Bank of Baroda';
  const currentAccountNo = '89250200000037';

  // Fee allocations breakdown or single row fallback
  const allocations = payment?.allocations || [];
  const feeRows =
    allocations.length > 0
      ? allocations.map((al: any, idx: number) => ({
        slNo: idx + 1,
        particulars: al.installment?.notes || 'Tuition Fee Program Tuition Fee',
        description: al.invoice?.notes || 'Program tuition fee installment',
        amount: Number(al.amount || 0).toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
      }))
      : [
        {
          slNo: 1,
          particulars: 'Tuition Fee Program Tuition Fee',
          description: 'Program tuition fee',
          amount: formattedAmount,
        },
      ];

  const baseInstName = instSettings.institutionName || 'Vats Academy';
  const branchNameRaw = branch?.name || '';
  const institutionTitle = branchNameRaw
    ? branchNameRaw.toLowerCase().startsWith(baseInstName.toLowerCase())
      ? branchNameRaw
      : `${baseInstName} – ${branchNameRaw}`
    : `${baseInstName} – ${instSettings.tagline || 'Academic Administration'}`;

  const handlePrint = () => {
    const printContent = document.getElementById('official-fee-receipt-sheet');
    if (!printContent) {
      window.print();
      return;
    }

    // Create an isolated printing iframe to eliminate background UI pollution
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    // Collect all stylesheets from main document
    const stylesheets = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((el) => el.outerHTML)
      .join('\n');

    doc.open();

    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Receipt_${receiptNumberDisplay.replace(/[^a-zA-Z0-9_-]/g, '_')}</title>
          ${stylesheets}
          <style>
            @page {
              size: A4 portrait;
              margin: 8mm 10mm;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              box-sizing: border-box;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
              color: #000000 !important;
              font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
            }
            #official-fee-receipt-sheet {
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 auto !important;
              padding: 4mm !important;
              border: none !important;
              box-shadow: none !important;
              overflow: visible !important;
            }
          </style>
        </head>
        <body>
          ${printContent.outerHTML}
        </body>
      </html>
    `);
    doc.close();

    // Trigger print once iframe resources and layout render
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:static print:p-0 print:m-0 print:bg-transparent print:backdrop-blur-none print:overflow-visible print:block">
      {/* Top Modal Container */}
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-auto max-h-[92vh] flex flex-col print:static print:w-full print:max-w-none print:max-h-none print:h-auto print:border-none print:shadow-none print:rounded-none print:overflow-visible print:block">
        {/* Action Header (Hidden in Print) */}
        <div className="print:hidden px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h2 className="text-xs font-bold tracking-wide">
              Official University Fee Receipt &bull; {receiptNumberDisplay}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print A4 Receipt</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* =========================================================================
            OFFICIAL COMPACT A4 PRINTABLE RECEIPT SHEET
           ========================================================================= */}
        <div
          id="official-fee-receipt-sheet"
          className="flex-1 overflow-y-auto p-4 sm:p-5 bg-white text-slate-900 font-sans print:overflow-visible print:p-0 print:m-0 print:border-none print:shadow-none"
        >
          {/* SECTION 1: HEADER */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-3 pb-2.5 border-b-2 border-slate-800">
            {/* Left: Logo & Institutional Identity */}
            <div className="flex items-center gap-3">
              <img
                src={instSettings.logoUrl && instSettings.logoUrl.startsWith('data:') ? instSettings.logoUrl : '/vats-logo.png'}
                alt={instSettings.institutionName || 'Vats Academy'}
                className="h-9 w-auto object-contain flex-shrink-0"
              />
              <div>
                <h1 className="text-base sm:text-lg font-black text-[#0B2545] tracking-tight leading-tight">
                  {institutionTitle}
                </h1>
                <p className="text-[11px] text-slate-600 font-medium">
                  {instSettings.addressLine || branch?.address || 'Connaught Place, Central HQ, New Delhi – 110001'}
                </p>
                <p className="text-[10px] text-slate-500 font-medium">
                  {instSettings.tagline || 'UGC & DEB Recognized Higher Education Network • NAAC Accredited'}
                </p>
              </div>
            </div>

            {/* Right: Fee Receipt Title & Badge */}
            <div className="flex flex-col items-start sm:items-end shrink-0">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-[#0B2545]">
                {instSettings.receiptTitle || 'FEE RECEIPT'}
              </h2>
              <div className="mt-0.5 px-2.5 py-0.5 bg-[#0B2545] text-white rounded text-[10px] font-semibold font-mono tracking-wide">
                Receipt No. : {receiptNumberDisplay}
              </div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-700">
                Date &nbsp;: &nbsp;<span className="font-bold text-slate-900">{receiptDateFormatted}</span>
              </div>
              {paymentMethod === 'CHEQUE' && (payment?.status === 'PENDING' || fullReceipt?.status === 'PENDING') && (
                <div className="mt-1 px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded text-[9px] font-bold uppercase tracking-wider">
                  Provisional (Subject to Cheque Clearance)
                </div>
              )}
            </div>
          </div>

          {/* SECTION 2: INSTITUTIONAL BANK ACCOUNT DETAILS */}
          <div className="py-1.5 text-[11px] text-slate-700 font-medium flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-slate-200">
            <div className="flex items-center">
              <span className="text-slate-600 font-semibold">C.A/c Bank:</span>
              <span className="font-bold text-slate-900 ml-1.5">{bankName}</span>
            </div>
            <div className="flex items-center">
              <span className="text-slate-600 font-semibold">C.A/c No:</span>
              <span className="font-bold font-mono text-slate-900 ml-1.5">{currentAccountNo}</span>
            </div>
          </div>

          {/* SECTION 3: STUDENT DETAILS CARD */}
          <div className="mt-2.5 border border-slate-300 rounded-lg overflow-hidden">
            <div className="bg-[#0B2545] text-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
              STUDENT DETAILS
            </div>
            <div className="p-2 sm:p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-[11px]">
              {/* Left Column */}
              <div className="space-y-1">
                <div className="flex">
                  <span className="w-32 text-slate-600 shrink-0">Name of Student</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-bold text-slate-900">{studentName}</span>
                </div>
                <div className="flex">
                  <span className="w-32 text-slate-600 shrink-0">Reg. No.</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-bold font-mono text-slate-900">{studentCode}</span>
                </div>
                <div className="flex">
                  <span className="w-32 text-slate-600 shrink-0">Program Duration</span>
                  <span className="mr-1.5">:</span>
                  <span className="text-slate-800 font-medium">{durationText}</span>
                </div>
                <div className="flex">
                  <span className="w-32 text-slate-600 shrink-0">Mode of Study</span>
                  <span className="mr-1.5">:</span>
                  <span className="text-slate-800 font-medium">{modeOfStudy}</span>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-1">
                <div className="flex">
                  <span className="w-28 text-slate-600 shrink-0">Course</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-bold text-slate-900">{courseName}</span>
                </div>
                <div className="flex">
                  <span className="w-28 text-slate-600 shrink-0">Batch / Session</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-bold text-slate-900">{sessionName}</span>
                </div>
                <div className="flex">
                  <span className="w-28 text-slate-600 shrink-0">Semester</span>
                  <span className="mr-1.5">:</span>
                  <span className="text-slate-800 font-medium">{semesterText}</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: FEE DETAILS TABLE */}
          <div className="mt-2.5 border border-slate-300 rounded-lg overflow-hidden">
            <div className="bg-[#0B2545] text-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
              FEE DETAILS
            </div>
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                  <th className="py-1.5 px-2.5 text-center w-12">Sl. No.</th>
                  <th className="py-1.5 px-2.5 text-left w-2/5">Particulars</th>
                  <th className="py-1.5 px-2.5 text-left">Description</th>
                  <th className="py-1.5 px-2.5 text-right w-28">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {feeRows.map((row: any) => (
                  <tr key={row.slNo} className="border-b border-slate-100">
                    <td className="py-1.5 px-2.5 text-center text-slate-700 font-medium">{row.slNo}</td>
                    <td className="py-1.5 px-2.5 text-left font-semibold text-slate-900">{row.particulars}</td>
                    <td className="py-1.5 px-2.5 text-left text-slate-600">{row.description}</td>
                    <td className="py-1.5 px-2.5 text-right font-mono font-bold text-slate-900">{row.amount}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-300 bg-slate-50 font-bold">
                  <td colSpan={3} className="py-1.5 px-2.5 text-right uppercase tracking-wider text-slate-800">
                    TOTAL AMOUNT
                  </td>
                  <td className="py-1.5 px-2.5 text-right font-mono text-xs text-[#0B2545] font-black">
                    ₹ {formattedAmount}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* SECTION 5: PAYMENT DETAILS CARD */}
          <div className="mt-2.5 border border-slate-300 rounded-lg overflow-hidden">
            <div className="bg-[#0B2545] text-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
              PAYMENT DETAILS
            </div>
            <div className="p-2 sm:p-2.5 text-[11px] space-y-1">
              <div className="flex">
                <span className="w-32 text-slate-600 shrink-0 font-medium">Amount in words</span>
                <span className="mr-1.5">:</span>
                <span className="font-bold text-slate-900">{words}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 pt-0.5">
                <div className="flex">
                  <span className="w-32 text-slate-600 shrink-0 font-medium">Cash / Cheque No.</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-bold font-mono text-slate-900">{paymentRefNo}</span>
                </div>
                <div className="flex">
                  <span className="w-24 text-slate-600 shrink-0 font-medium">Dated</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-bold text-slate-900">{receiptDateFormatted}</span>
                </div>
                <div className="flex">
                  <span className="w-32 text-slate-600 shrink-0 font-medium">Drawn on</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-bold text-slate-900">{paymentMethod}</span>
                </div>
                <div className="flex">
                  <span className="w-24 text-slate-600 shrink-0 font-medium">For ₹</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-bold font-mono text-slate-900">{formattedAmount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 6: NOTE & POLICIES */}
          <div className="mt-2.5 p-2 sm:p-2.5 border border-slate-300 rounded-lg text-[10px] leading-relaxed text-slate-700 bg-slate-50/50">
            <p className="font-bold text-slate-900 mb-0.5">NOTE :</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
              <ul className="space-y-0.5 list-disc pl-3.5">
                <li>Fee for {courseName} program ({durationText.split('(')[0].trim()}).</li>
                <li>Classes, LMS and assessments conducted as per academic guidelines.</li>
                <li>Fees once paid are non-refundable and non-transferable.</li>
              </ul>
              <ul className="space-y-0.5 list-disc pl-3.5">
                <li>Student portal credentials active within 24 hours of enrollment.</li>
                <li>Computer generated official fee receipt; physical signature not mandatory.</li>
              </ul>
            </div>
          </div>

          {/* SECTION 7: STAMPS, AUTHORIZATION & SIGNATURES */}
          <div className="mt-3 pt-2 flex flex-col sm:flex-row items-end justify-between gap-4 text-[11px]">
            {/* Left: Accounts Department Approval & Seal */}
            <div className="space-y-1">
              <p className="text-[10px] font-semibold text-slate-600">Approved for Payments</p>
              <div className="flex items-center gap-3">
                {/* Signature stroke or uploaded Authorized Signature */}
                <div className="h-8 w-24 flex items-center justify-center">
                  {instSettings.signatureUrl && instSettings.signatureUrl.startsWith('data:') ? (
                    <img src={instSettings.signatureUrl} alt="Authorized Signature" className="h-8 w-full object-contain" />
                  ) : (
                    <svg viewBox="0 0 100 40" className="w-full h-full text-blue-900">
                      <path
                        d="M 10 28 Q 25 5 45 25 T 75 10 T 95 30"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                      <path d="M 30 35 L 75 25" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  )}
                </div>

                {/* Circular Official Seal / Stamp */}
                <div className="w-16 h-16 rounded-full border-2 border-indigo-900/80 p-0.5 flex items-center justify-center text-center rotate-[-8deg] relative">
                  <div className="w-full h-full rounded-full border border-dashed border-indigo-900/80 flex flex-col items-center justify-center p-0.5">
                    <span className="text-[6px] font-black uppercase tracking-tight text-indigo-900 leading-tight">
                      {instSettings.institutionName || 'Vats Academy'}
                    </span>
                    <span className="text-[5px] font-bold text-indigo-800 my-0.5">
                      Accounts Verified
                    </span>
                  </div>
                </div>
              </div>
              <p className="font-semibold text-slate-800 text-[10px]">
                {instSettings.signatureLabel || 'For Accounts Dept.'} &bull; {receiptDateFormatted}
              </p>
            </div>

            {/* Right: Remitter & Receiving Authority */}
            <div className="space-y-2.5 sm:w-56 text-right">
              <div>
                <div className="w-36 ml-auto border-b border-slate-400 mb-0.5" />
                <p className="text-[10px] text-slate-600">Signature of Remitter</p>
              </div>
              <div>
                <div className="w-36 ml-auto border-b border-slate-400 mb-0.5" />
                <p className="text-[10px] font-semibold text-slate-800">Receiving Authority</p>
              </div>
            </div>
          </div>

          {/* SECTION 8: BOTTOM THANK YOU FOOTER */}
          <div className="mt-2.5 bg-[#0B2545] text-white py-1 text-center text-[10px] font-semibold tracking-wider rounded">
            Thank you for your payment.
          </div>
        </div>
      </div>
    </div>
  );
};
