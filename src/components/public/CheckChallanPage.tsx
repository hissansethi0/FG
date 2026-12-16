import React, { useState, useEffect } from 'react';
import { store } from '../../lib/store';
import { FeeChallan } from '../../types';
import { OriginalFeeChallan, getChallanPaymentIdentifiers } from '../common/OriginalFeeChallan';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  ArrowLeft,
  RefreshCw,
} from 'lucide-react';

interface CheckChallanPageProps {
  initialChallanNumber?: string;
  fallbackChallan?: FeeChallan | null;
  onBack?: () => void;
  onNavigateLogin?: () => void;
}

export const CheckChallanPage: React.FC<CheckChallanPageProps> = ({
  initialChallanNumber = '',
  fallbackChallan = null,
  onBack,
  onNavigateLogin,
}) => {
  const [loading, setLoading] = useState(Boolean(initialChallanNumber.trim()) && !fallbackChallan);
  const [challan, setChallan] = useState<FeeChallan | null>(fallbackChallan);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = initialChallanNumber.trim();
    if (!trimmed) {
      setLoading(false);
      setErrorMsg('Please scan the QR code printed on an official fee challan.');
      return;
    }

    if (fallbackChallan) {
      setChallan(fallbackChallan);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setErrorMsg(null);

    let cancelled = false;
    (async () => {
      try {
        const found = await store.lookupPublicFeeChallan(trimmed);
        if (cancelled) return;
        if (found) {
          setChallan(found);
        } else if (!fallbackChallan) {
          setChallan(null);
          setErrorMsg('Invalid or unverified QR code. No matching fee challan record found.');
        }
      } catch (err) {
        if (cancelled) return;
        if (!fallbackChallan) {
          setChallan(null);
          setErrorMsg(
            err instanceof Error ? err.message : 'Unable to verify fee challan status right now.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialChallanNumber, fallbackChallan]);

  const triggerSlipPrint = () => {
    document.body.classList.add('printing-fee-doc');
    document.body.classList.add('printing-challan-landscape');
    const cleanup = () => {
      document.body.classList.remove('printing-fee-doc');
      document.body.classList.remove('printing-challan-landscape');
    };
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
    setTimeout(cleanup, 2500);
  };

  const identifiers = challan
    ? getChallanPaymentIdentifiers(challan.challanNumber, challan.studentId, challan.billingMonth)
    : null;

  const isPaid = challan?.status === 'Paid';
  const isPartial = challan?.status === 'Partial';
  const isWaived = challan?.status === 'Waived';
  const isOverdue = challan?.status === 'Overdue';

  return (
    <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-4">
      {/* Loading State */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-xs">
          <RefreshCw className="w-8 h-8 text-[#0A5C36] animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-700 font-mono">
            Opening Fee Slip...
          </p>
        </div>
      )}

      {/* Error / Invalid Scan State */}
      {!loading && errorMsg && !challan && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-rose-900">
                Scan Verification Notice
              </h2>
              <p className="text-xs text-rose-800 leading-relaxed">{errorMsg}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="px-4 py-2 bg-white border border-rose-200 hover:bg-rose-100 text-rose-900 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Home
              </button>
            )}
            {onNavigateLogin && errorMsg.includes('signing into') && (
              <button
                type="button"
                onClick={onNavigateLogin}
                className="px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Sign In to Portal
              </button>
            )}
          </div>
        </div>
      )}

      {/* Direct Paid Slip / Unpaid Slip View */}
      {!loading && challan && (
        <div className="space-y-4">
          {/* Compact Top Status & Action Bar */}
          <div
            className={`rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 border shadow-xs no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isPaid
                ? 'bg-[#ECFDF5] border-[#10B981] text-[#064E3B]'
                : isPartial
                ? 'bg-sky-50 border-sky-300 text-sky-950'
                : isOverdue
                ? 'bg-rose-50 border-rose-300 text-rose-950'
                : isWaived
                ? 'bg-slate-100 border-slate-300 text-slate-900'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isPaid
                    ? 'bg-[#0A5C36] text-white'
                    : isPartial
                    ? 'bg-sky-600 text-white'
                    : isOverdue
                    ? 'bg-rose-600 text-white'
                    : isWaived
                    ? 'bg-slate-600 text-white'
                    : 'bg-amber-600 text-white'
                }`}
              >
                {isPaid ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
              </div>
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider">
                  {isPaid
                    ? 'PAID SLIP • VERIFIED'
                    : isPartial
                    ? 'PARTIAL PAID SLIP'
                    : isOverdue
                    ? 'UNPAID SLIP (OVERDUE)'
                    : isWaived
                    ? 'WAIVED SLIP'
                    : 'UNPAID SLIP • PAYMENT PENDING'}
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-900">
                  {challan.studentName} • Class {challan.classSection} •{' '}
                  <span className="font-mono">
                    Rs. {(isPaid ? challan.paidAmount || challan.netPayable : challan.balanceDue || challan.netPayable).toLocaleString('en-PK')}/-
                  </span>
                </div>
                <div className="text-[11px] font-mono text-slate-600">
                  {challan.challanNumber}
                  {challan.lastReceiptNumber ? ` • Receipt: ${challan.lastReceiptNumber}` : ''}
                  {identifiers ? ` • Consumer: ${identifiers.consumerNumber}` : ''}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={triggerSlipPrint}
                className="min-h-[40px] px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Printer className="w-4 h-4" />
                {isPaid ? 'Print / Save Paid Slip' : 'Print / Save Slip'}
              </button>
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-[40px] px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs rounded-xl inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Home
                </button>
              )}
            </div>
          </div>

          {/* Printable 4-Column FGEI Paid / Unpaid Slip */}
          <div
            id="printable-fee-document"
            className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-5 shadow-sm space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 no-print">
              <span className="font-bold text-slate-800">
                {isPaid
                  ? 'Official 4-Column Paid Slip (Bank Copy, Student Copy, Institution Copy & Confirmation)'
                  : 'Official 4-Column Unpaid Fee Slip (Bank Copy, Student Copy, Institution Copy & Payment Guide)'}
              </span>
              <span className="lg:hidden font-mono text-[10px] text-[#0A5C36] font-bold">
                Stacked readable cards on small screens • Prints in 4-column format
              </span>
            </div>

            <OriginalFeeChallan challan={challan} />
          </div>
        </div>
      )}
    </div>
  );
};
