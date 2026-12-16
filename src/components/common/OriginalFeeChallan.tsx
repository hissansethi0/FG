import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { FeeChallan, FeePayment } from '../../types';
import { FgeiCrestBadge } from './FgeiCrestBadge';

interface OriginalFeeChallanProps {
  challan: FeeChallan;
  payment?: FeePayment;
}

const ONES = [
  '',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];

const TENS = [
  '',
  '',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
];

function convertBelowThousand(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const r = n % 10;
    return r ? `${TENS[t]}-${ONES[r]}` : TENS[t];
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return rem ? `${ONES[h]} hundred and ${convertBelowThousand(rem)}` : `${ONES[h]} hundred`;
}

function numberToRupeesWords(amount: number): string {
  const safe = Math.max(0, Math.round(Number(amount) || 0));
  if (safe === 0) return 'Zero Rupees Only';

  const parts: string[] = [];
  let rem = safe;

  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  if (crore > 0) parts.push(`${convertBelowThousand(crore)} crore`);

  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  if (lakh > 0) parts.push(`${convertBelowThousand(lakh)} lakh`);

  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  if (thousand > 0) parts.push(`${convertBelowThousand(thousand)} thousand`);

  if (rem > 0) parts.push(convertBelowThousand(rem));

  const joined = parts.join(' ').trim();
  const capitalized = joined.charAt(0).toUpperCase() + joined.slice(1);
  return `${capitalized} Rupees Only`;
}

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDueDateDmy(isoDate: string): string {
  const match = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate || '20-Dec-2026';
  const [, yyyy, mm, dd] = match;
  const monthIdx = Math.max(0, Math.min(11, parseInt(mm, 10) - 1));
  return `${dd}-${MONTH_ABBR[monthIdx]}-${yyyy}`;
}

const CLASS_WORDS: Record<string, string> = {
  '6': 'Six',
  '7': 'Seven',
  '8': 'Eight',
  '9': 'Nine',
  '10': 'Ten',
};

function formatClassWord(classSection: string): string {
  const parts = String(classSection || '').split('-');
  if (parts.length !== 2) return classSection;
  const word = CLASS_WORDS[parts[0].trim()] || parts[0].trim();
  return `${word} - ${parts[1].trim()}`;
}

export function getChallanPaymentIdentifiers(challanNumber: string, studentId: string, billingMonth: string) {
  const deterministicDigits = (seed: string, length: number): string => {
    let h1 = 2166136261;
    let h2 = 3735928559;
    for (let i = 0; i < seed.length; i++) {
      const ch = seed.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 16777619);
      h2 ^= ch + i;
      h2 = Math.imul(h2, 2246822519);
    }
    let out = '';
    let state = (h1 >>> 0).toString() + (h2 >>> 0).toString();
    while (out.length < length) {
      h1 = Math.imul(h1 ^ 0x9e3779b9, 16777619);
      state += String(Math.abs(h1 >>> 0));
      out = state.replace(/\D/g, '');
    }
    return out.slice(0, length);
  };

  const consumerNumber = deterministicDigits(`CON:${studentId}:${billingMonth}`, 11);
  const challanNo20 = deterministicDigits(`CH:${challanNumber}:${studentId}`, 20);
  const askariAppId = `474024${consumerNumber}`;
  const oneLinkPsid = `111787${askariAppId}`;

  return { consumerNumber, challanNo20, askariAppId, oneLinkPsid };
}

function encodeBase64Url(jsonText: string): string {
  const bytes = new TextEncoder().encode(jsonText);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function extractChallanCodeFromSearch(search: string): string {
  try {
    const params = new URLSearchParams(search);
    const sToken = (params.get('s') || '').trim();
    if (sToken) {
      const parsed = JSON.parse(decodeBase64Url(sToken)) as { v?: string };
      if (parsed && typeof parsed.v === 'string' && parsed.v.trim()) {
        return parsed.v.trim();
      }
    }
    return (
      params.get('vc') ||
      params.get('verifyChallan') ||
      params.get('challan') ||
      ''
    ).trim();
  } catch {
    return '';
  }
}

export function parseChallanFromQrSearch(search: string): FeeChallan | null {
  try {
    const params = new URLSearchParams(search);
    const sToken = (params.get('s') || '').trim();

    let challanNumber = '';
    let stCode = 'U';
    let studentName = '';
    let guardianName = 'Parent / Guardian';
    let classSection = '';
    let billingMonth = '';
    let dueDate = '';
    let netPayable = 0;
    let rawPaid = 0;
    let paidDate = '';
    let receiptNumber = '';
    let paymentMethod = '';
    let academicSession = '2026-27';
    let sidOverride = '';

    if (sToken) {
      const payload = JSON.parse(decodeBase64Url(sToken)) as Record<string, unknown>;
      challanNumber = String(payload.v || '').trim();
      stCode = String(payload.st || 'U').toUpperCase();
      studentName = String(payload.sn || '').trim();
      guardianName = String(payload.fn || 'Parent / Guardian').trim();
      classSection = String(payload.cs || '').trim();
      billingMonth = String(payload.bm || '').trim();
      dueDate = String(payload.dd || '').trim();
      netPayable = Math.max(0, Math.round(Number(payload.a) || 0));
      rawPaid = Math.max(0, Math.round(Number(payload.pa) || 0));
      paidDate = String(payload.pd || '').trim();
      receiptNumber = String(payload.rc || '').trim();
      paymentMethod = String(payload.pm || '').trim();
      academicSession = String(payload.ss || '2026-27').trim();
    } else {
      challanNumber = (
        params.get('vc') ||
        params.get('verifyChallan') ||
        params.get('challan') ||
        ''
      ).trim();
      stCode = (params.get('st') || 'U').toUpperCase();
      studentName = (params.get('sn') || '').trim();
      guardianName = (params.get('fn') || 'Parent / Guardian').trim();
      classSection = (params.get('cs') || '').trim();
      billingMonth = (params.get('bm') || '').trim();
      dueDate = (params.get('dd') || '').trim();
      netPayable = Math.max(0, Math.round(Number(params.get('a')) || 0));
      rawPaid = Math.max(0, Math.round(Number(params.get('pa')) || 0));
      paidDate = (params.get('pd') || '').trim();
      receiptNumber = (params.get('rc') || '').trim();
      paymentMethod = (params.get('pm') || '').trim();
      academicSession = (params.get('ss') || '2026-27').trim();
      sidOverride = (params.get('sid') || '').trim();
    }

    if (!challanNumber || !studentName) return null;

    const statusMap: Record<string, FeeChallan['status']> = {
      P: 'Paid',
      T: 'Partial',
      O: 'Overdue',
      W: 'Waived',
      U: 'Unpaid',
    };
    const status = statusMap[stCode] || 'Unpaid';
    const paidAmount = status === 'Paid' ? Math.max(netPayable, rawPaid || netPayable) : rawPaid;
    const balanceDue = status === 'Paid' || status === 'Waived' ? 0 : Math.max(0, netPayable - paidAmount);

    const parts = billingMonth.split('-');
    let billingLabel = billingMonth || 'Monthly Fee';
    if (parts.length === 2) {
      const yr = Number(parts[0]);
      const mo = Number(parts[1]) - 1;
      if (Number.isFinite(yr) && mo >= 0 && mo <= 11) {
        billingLabel = new Date(yr, mo, 1).toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        });
      }
    }

    const extractedStudentId =
      (sidOverride || challanNumber.split('-').slice(-1)[0] || '').trim() || challanNumber;

    return {
      id: challanNumber.startsWith('FGEI-') ? `CH-${challanNumber.slice(5)}` : challanNumber,
      challanNumber,
      studentId: extractedStudentId,
      studentName,
      guardianName,
      classSection,
      rollNumber: '01',
      academicSession,
      billingMonth,
      billingLabel,
      feeHeads: [{ title: 'Monthly Fee', amount: netPayable }],
      grossAmount: netPayable,
      concessionPercent: 0,
      discountAmount: 0,
      lateFine: 0,
      netPayable,
      paidAmount,
      balanceDue,
      dueDate,
      status,
      lastPaymentDate: paidDate || undefined,
      lastReceiptNumber: receiptNumber || undefined,
      lastPaymentMethod: (paymentMethod || undefined) as FeeChallan['lastPaymentMethod'],
      generatedBy: 'Accounts Office',
      generatedAt: paidDate || dueDate,
    };
  } catch {
    return null;
  }
}

export const OriginalFeeChallan: React.FC<OriginalFeeChallanProps> = ({ challan, payment }) => {
  const { consumerNumber, challanNo20, askariAppId, oneLinkPsid } = getChallanPaymentIdentifiers(
    challan.challanNumber,
    challan.studentId,
    challan.billingMonth
  );

  const isPaid = challan.status === 'Paid';
  const isPartial = challan.status === 'Partial';
  const isWaived = challan.status === 'Waived';

  const displayAmount = isPaid
    ? payment?.amountPaid || (challan.paidAmount > 0 ? challan.paidAmount : challan.netPayable)
    : challan.balanceDue > 0
    ? challan.balanceDue
    : challan.netPayable;

  const formattedDue = formatDueDateDmy(challan.dueDate);
  const paidDateRaw = payment?.paymentDate || challan.lastPaymentDate || '';
  const formattedPaidDate = paidDateRaw ? formatDueDateDmy(paidDateRaw) : '';
  const receiptNumber = payment?.receiptNumber || challan.lastReceiptNumber || '';
  const paymentMethod = payment?.paymentMethod || challan.lastPaymentMethod || '';
  const paymentRef = payment?.referenceNumber || challan.lastPaymentReference || '';
  const formattedClass = formatClassWord(challan.classSection);
  const amountWords = numberToRupeesWords(displayAmount);

  const verifyOrigin =
    typeof window !== 'undefined' &&
    window.location?.origin &&
    !window.location.origin.startsWith('file:')
      ? window.location.origin
      : 'https://fgpbs.netlify.app';

  const compactScanObj: Record<string, unknown> = {
    v: challan.challanNumber,
    st: isPaid ? 'P' : isPartial ? 'T' : challan.status === 'Overdue' ? 'O' : isWaived ? 'W' : 'U',
    sn: challan.studentName.slice(0, 40),
    fn: challan.guardianName.slice(0, 40),
    cs: challan.classSection,
    bm: challan.billingMonth,
    dd: challan.dueDate,
    a: challan.netPayable,
  };
  if (isPaid || challan.paidAmount > 0) {
    compactScanObj.pa = payment?.amountPaid || challan.paidAmount || challan.netPayable;
  }
  if (paidDateRaw) compactScanObj.pd = paidDateRaw;
  if (receiptNumber) compactScanObj.rc = receiptNumber;
  if (paymentMethod) compactScanObj.pm = paymentMethod;
  if (challan.academicSession && challan.academicSession !== '2026-27') {
    compactScanObj.ss = challan.academicSession;
  }

  const qrVerifyUrl = `${verifyOrigin}/?s=${encodeBase64Url(JSON.stringify(compactScanObj))}`;

  const copies: Array<'BANK COPY' | 'STUDENT COPY' | 'INSTITUTION COPY'> = [
    'BANK COPY',
    'STUDENT COPY',
    'INSTITUTION COPY',
  ];

  return (
    <div className="w-full overflow-x-auto lg:overflow-x-visible bg-white text-black print:overflow-visible">
      <div className="w-full lg:min-w-[980px] xl:min-w-0 print:min-w-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 border border-[#334155] bg-white text-black select-text">
        {copies.map((copyLabel, copyIdx) => (
          <div
            key={copyLabel}
            className={`relative overflow-hidden border-dashed border-[#475569] p-4 sm:p-5 lg:p-3 print:p-3 flex flex-col justify-between min-h-0 lg:min-h-[690px] print:min-h-[640px] bg-white ${
              copyIdx < 2 ? 'border-b lg:border-b-0' : 'border-b md:border-b-0'
            } ${
              copyIdx === 1 ? 'md:border-r-0 lg:border-r' : 'md:border-r lg:border-r'
            } print:border-b-0 print:border-r`}
          >
            {/* Subtle Diagonal Watermark */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
            >
              <div className="flex flex-col justify-between h-full py-4 -ml-6">
                {Array.from({ length: 7 }).map((_, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="font-mono font-bold text-[15px] tracking-widest text-[#e2e8f0] whitespace-nowrap -rotate-[26deg] opacity-75"
                  >
                    {rowIdx === 0
                      ? `6365${consumerNumber.slice(0, 6)}${challanNo20.slice(-6)}`
                      : isPaid && rowIdx === 3
                      ? `PAID • ${challan.challanNumber}`
                      : challanNo20}
                  </div>
                ))}
              </div>
            </div>

            {/* Foreground Voucher Content */}
            <div className="relative z-10 flex flex-col flex-1">
              {/* Top School Crest + Header */}
              <div className="flex items-start gap-2 mb-2">
                <FgeiCrestBadge className="w-9 h-9 lg:w-8 lg:h-8 print:w-8 print:h-8 shrink-0" />
                <div className="flex-1 text-center leading-tight">
                  <div className="text-xs lg:text-[9.5px] print:text-[9.5px] font-extrabold text-black uppercase tracking-tight">
                    FG PUBLIC SCHOOL (BOYS) KHYBER
                    <br />
                    ROAD PESHAWAR CANTT
                  </div>
                  <div className="text-[11px] lg:text-[8.5px] print:text-[8.5px] font-semibold text-[#1e293b] mt-0.5">
                    {challan.billingLabel}
                  </div>
                </div>
              </div>

              {/* Copy Label Divider Pill */}
              <div className="relative flex items-center justify-center my-2 lg:my-1.5 print:my-1.5">
                <div className="absolute inset-x-0 top-1/2 border-t border-[#1e293b]" />
                <span className="relative z-10 bg-black text-white font-extrabold text-[10px] lg:text-[8px] print:text-[8px] tracking-wider uppercase px-3 py-0.5 rounded-full">
                  {copyLabel}
                </span>
              </div>

              {/* QR Code + Consumer/Challan/PSID/Askari Identifiers */}
              <div className="flex items-start justify-between gap-2 my-2.5 lg:my-2 print:my-2">
                <div className="flex flex-col items-center shrink-0">
                  <div className="p-0.5 bg-white border border-[#e2e8f0]">
                    <QRCodeSVG
                      value={qrVerifyUrl}
                      size={62}
                      level="L"
                      bgColor="#ffffff"
                      fgColor="#000000"
                    />
                  </div>
                  <span className="text-[8px] lg:text-[6.5px] print:text-[6.5px] font-extrabold uppercase text-black text-center leading-tight mt-1">
                    SCAN TO CHECK
                    <br />
                    PAYMENT STATUS
                  </span>
                </div>

                <div className="text-right space-y-0.5 leading-tight flex-1 min-w-0">
                  <div>
                    <div className="text-[8px] lg:text-[6.5px] print:text-[6.5px] font-semibold uppercase text-[#475569]">
                      CONSUMER NUMBER
                    </div>
                    <div className="text-[11px] lg:text-[8.5px] print:text-[8.5px] font-extrabold font-mono text-black tabular-nums">
                      {consumerNumber}
                    </div>
                  </div>
                  <div>
                    <div className="text-[8px] lg:text-[6.5px] print:text-[6.5px] font-semibold uppercase text-[#475569]">
                      CHALLAN NO
                    </div>
                    <div className="text-[10px] lg:text-[8px] print:text-[8px] font-extrabold font-mono text-black tabular-nums break-all">
                      {challanNo20}
                    </div>
                  </div>
                  <div>
                    <div className="text-[8px] lg:text-[6.5px] print:text-[6.5px] font-semibold uppercase text-[#475569]">
                      1LINK PSID
                    </div>
                    <div className="text-[10px] lg:text-[8px] print:text-[8px] font-extrabold font-mono text-[#2563EB] tabular-nums break-all">
                      {oneLinkPsid}
                    </div>
                  </div>
                  <div>
                    <div className="text-[8px] lg:text-[6.5px] print:text-[6.5px] font-semibold uppercase text-[#475569]">
                      ASKARI APP
                    </div>
                    <div className="text-[10px] lg:text-[8px] print:text-[8px] font-extrabold font-mono text-black tabular-nums">
                      {askariAppId}
                    </div>
                  </div>
                </div>
              </div>

              {/* Student & Fee Summary Table */}
              <table className="w-full border-collapse border border-[#334155] text-[11px] lg:text-[8.5px] print:text-[8.5px] bg-white">
                <tbody>
                  <tr>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-bold text-black w-[36%]">
                      Student
                    </td>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-semibold text-black">
                      {challan.studentName}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-bold text-black">
                      Father
                    </td>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 text-black">
                      {challan.guardianName}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-bold text-black">
                      Class / Section
                    </td>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 text-black">
                      {formattedClass}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-bold text-black">
                      Session
                    </td>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-mono text-black">
                      {challan.academicSession || '2026-27'}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-bold text-black">
                      {isPaid ? 'Paid Date' : 'Due Date'}
                    </td>
                    <td
                      className={`border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-bold font-mono ${
                        isPaid ? 'text-[#047857]' : 'text-[#DC2626]'
                      }`}
                    >
                      {isPaid ? formattedPaidDate || formattedDue : formattedDue}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-bold text-black">
                      {isPaid ? 'Paid Amount' : 'Payable'}
                    </td>
                    <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-extrabold font-mono text-black tabular-nums">
                      Rs. {displayAmount.toLocaleString('en-PK')}/-
                    </td>
                  </tr>
                  {(isPaid || isPartial || isWaived) && (
                    <tr>
                      <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-bold text-black">
                        Status
                      </td>
                      <td className="border border-[#334155] px-2 py-1.5 lg:px-1.5 lg:py-1 print:px-1.5 print:py-1 font-extrabold font-mono uppercase">
                        {isPaid ? (
                          <span className="text-[#047857]">
                            PAID{receiptNumber ? ` (${receiptNumber})` : ''}
                          </span>
                        ) : isPartial ? (
                          <span className="text-[#0369A1]">
                            PARTIAL • PAID Rs. {challan.paidAmount.toLocaleString('en-PK')}/-
                          </span>
                        ) : (
                          <span className="text-[#475569]">WAIVED</span>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* 1Bill Service Charge Note */}
              <p className="text-[9.5px] lg:text-[7.5px] print:text-[7.5px] text-[#475569] text-center leading-snug mt-2 px-1">
                Note: Rs. 18/- Service Charges apply if paid via 1Bill / Bank Apps.
              </p>

              {/* Amount In Words */}
              <p className="text-[10.5px] lg:text-[8.5px] print:text-[8.5px] italic text-black mt-2 leading-snug">
                <span className="font-bold">In Words:</span> {amountWords}
              </p>

              {/* Spacer + Official Paid / Bank Stamp + Signature Footer */}
              <div className="mt-6 lg:mt-auto pt-4 lg:pt-8 print:mt-auto print:pt-8 space-y-4">
                {isPaid ? (
                  <div className="w-16 h-16 rounded-full border-2 border-[#047857] bg-[#ECFDF5] flex flex-col items-center justify-center text-center mx-auto -rotate-12 shadow-xs">
                    <span className="text-[9px] font-black tracking-widest text-[#047857] uppercase leading-none">
                      PAID
                    </span>
                    <span className="text-[5.5px] font-bold text-[#065F46] uppercase mt-0.5 leading-tight">
                      FGEI VERIFIED
                    </span>
                    {formattedPaidDate && (
                      <span className="text-[5.5px] font-mono font-bold text-[#047857] mt-0.5 leading-none">
                        {formattedPaidDate}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="w-11 h-11 rounded-full border border-dashed border-[#94a3b8] flex items-center justify-center text-[6px] text-[#94a3b8] text-center mx-auto">
                    Bank Stamp
                  </div>
                )}

                <div className="flex justify-between gap-3 pt-1">
                  <div className="flex-1 border-t border-[#334155] pt-0.5 text-center text-[8px] lg:text-[6.5px] print:text-[6.5px] font-bold uppercase text-black">
                    OFFICER SIGNATURE
                  </div>
                  <div className="flex-1 border-t border-[#334155] pt-0.5 text-center text-[8px] lg:text-[6.5px] print:text-[6.5px] font-bold uppercase text-black">
                    DEPOSITOR SIGNATURE
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Column 4: PAYMENT INSTRUCTIONS / PAID VERIFICATION */}
        <div className="p-4 sm:p-5 lg:p-3 print:p-3 flex flex-col bg-white">
          <div className="flex items-start gap-2 mb-2">
            <FgeiCrestBadge className="w-9 h-9 lg:w-8 lg:h-8 print:w-8 print:h-8 shrink-0" />
            <div className="flex-1 text-center leading-tight">
              <div className="text-xs lg:text-[9.5px] print:text-[9.5px] font-extrabold text-black uppercase tracking-tight">
                {isPaid ? 'OFFICIAL FEE PAID SLIP' : 'HOW TO PAY YOUR FEE'}
              </div>
              <div className="text-[10px] lg:text-[8px] print:text-[8px] font-semibold text-[#334155] mt-0.5">
                {isPaid ? 'Verified Payment Confirmation' : 'Step-by-Step Guide'}
              </div>
            </div>
          </div>

          <div className="relative flex items-center justify-center my-2 lg:my-1.5 print:my-1.5">
            <div className="absolute inset-x-0 top-1/2 border-t border-[#1e293b]" />
            <span
              className={`relative z-10 text-white font-extrabold text-[10px] lg:text-[8px] print:text-[8px] tracking-wider uppercase px-3 py-0.5 rounded-full ${
                isPaid ? 'bg-[#047857]' : 'bg-black'
              }`}
            >
              {isPaid ? 'PAYMENT CONFIRMED' : 'PAYMENT INSTRUCTIONS'}
            </span>
          </div>

          <div className="space-y-2.5 mt-2">
            {isPaid && (
              <div className="bg-[#ECFDF5] border-2 border-[#047857] rounded-lg p-3 lg:p-2.5 print:p-2.5 text-[10.5px] lg:text-[7.5px] print:text-[7.5px] leading-relaxed text-[#064E3B] space-y-1">
                <div className="font-extrabold text-[#047857] uppercase flex items-center justify-between gap-2">
                  <span>FEE PAID &amp; VERIFIED</span>
                  <span className="font-mono">{receiptNumber || challan.challanNumber}</span>
                </div>
                <div>
                  • Amount Received:{' '}
                  <strong className="font-mono text-black">
                    Rs. {displayAmount.toLocaleString('en-PK')}/-
                  </strong>
                </div>
                {formattedPaidDate && (
                  <div>
                    • Payment Date: <strong className="font-mono text-black">{formattedPaidDate}</strong>
                  </div>
                )}
                {paymentMethod && (
                  <div>
                    • Method: <strong className="text-black">{paymentMethod}</strong>
                  </div>
                )}
                {paymentRef && (
                  <div>
                    • Ref / Scroll No: <strong className="font-mono text-black">{paymentRef}</strong>
                  </div>
                )}
                <div>
                  • Balance Due: <strong className="font-mono text-[#047857]">Rs. 0/-</strong>
                </div>
              </div>
            )}

            {/* Method 1 */}
            <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg p-3 lg:p-2.5 print:p-2.5 text-[10px] lg:text-[7.5px] print:text-[7.5px] leading-relaxed text-[#064E3B]">
              <div className="font-extrabold text-[#047857] uppercase mb-1">
                METHOD 1: ASKARI MOBILE BANKING APP / OVER-THE-COUNTER
              </div>
              <div className="space-y-0.5">
                <div>
                  • App: Login → One Bill/ 1link → Select Askari Smart Collection → Enter Id:{' '}
                  <strong className="font-mono text-black break-all">{askariAppId}</strong>
                </div>
                <div>
                  • OTC: Visit any Askari Bank branch, Pay &ldquo;FGEI Fee&rdquo; using ID:{' '}
                  <strong className="font-mono text-black break-all">{askariAppId}</strong>
                </div>
              </div>
            </div>

            {/* Method 2 */}
            <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg p-3 lg:p-2.5 print:p-2.5 text-[10px] lg:text-[7.5px] print:text-[7.5px] leading-relaxed text-[#1E3A8A]">
              <div className="font-extrabold text-[#1D4ED8] uppercase mb-1">
                METHOD 2: ALL OTHER BANKING APPS / MOBILE WALLETS
              </div>
              <div className="text-[#334155] mb-1">
                (EasyPaisa, JazzCash, HBL, Bank Alfalah, UBL, etc.)
              </div>
              <div className="space-y-0.5 text-[#0F172A]">
                <div>1. Open App → Bill Payment → 1Bill → Invoice/Challan</div>
                <div>
                  2. Enter PSID:{' '}
                  <strong className="font-mono font-extrabold text-[#DB2777] break-all">
                    {oneLinkPsid}
                  </strong>
                </div>
              </div>
            </div>

            {/* Method 3 */}
            <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-lg p-3 lg:p-2.5 print:p-2.5 text-[10px] lg:text-[7.5px] print:text-[7.5px] leading-relaxed text-[#1E293B]">
              <div className="font-extrabold text-[#1E3A8A] uppercase mb-1">
                METHOD 3: OVER-THE-COUNTER (OTHER THAN ASKARI BANK)
              </div>
              <div>
                Visit any other bank branch and pay 1Bill Invoice using PSID:{' '}
                <strong className="font-mono text-black break-all">{oneLinkPsid}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

