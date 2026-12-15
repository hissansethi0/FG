import React, { useState, useEffect } from 'react';
import { store } from '../../lib/store';
import { FeeChallan } from '../../types';
import { OriginalFeeChallan, getChallanPaymentIdentifiers } from '../common/OriginalFeeChallan';
import { FgeiCrestBadge } from '../common/FgeiCrestBadge';
import {
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  QrCode,
  ArrowLeft,
  ShieldCheck,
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
  const isDirectScan = Boolean(initialChallanNumber.trim());
  const [query, setQuery] = useState(initialChallanNumber);
  const [showManualSearch, setShowManualSearch] = useState(!isDirectScan);
  const [loading, setLoading] = useState(isDirectScan && !fallbackChallan);
  const [challan, setChallan] = useState<FeeChallan | null>(fallbackChallan);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(isDirectScan);

  const performLookup = async (rawCode: string, localFallback: FeeChallan | null = null) => {
    const cleaned = rawCode.trim();
    if (!cleaned) return;
    if (!localFallback) {
      setLoading(true);
    }
    setErrorMsg(null);
    setSearchedOnce(true);
    try {
      const found = await store.lookupPublicFeeChallan(cleaned);
      if (found) {
        setChallan(found);
      } else if (localFallback) {
        setChallan(localFallback);
      } else {
        setChallan(null);
        setErrorMsg(
          `No fee challan record found for "${cleaned}". Verify the Challan No. (e.g. FGEI-202612-145477) or contact the School Accounts Office.`
        );
      }
    } catch (err) {
      if (localFallback) {
        setChallan(localFallback);
      } else {
        setChallan(null);
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to verify fee challan status right now.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const trimmed = initialChallanNumber.trim();
    if (trimmed) {
      setQuery(trimmed);
      setShowManualSearch(false);
      if (fallbackChallan) {
        setChallan(fallbackChallan);
        setLoading(false);
      }
      void performLookup(trimmed, fallbackChallan);
    }
  }, [initialChallanNumber, fallbackChallan]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(query, null);
  };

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
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 sm:py-8 space-y-4">
      {/* Manual Search Card (shown when opened manually or toggled from QR mode) */}
      {showManualSearch && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 no-print">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <FgeiCrestBadge className="w-11 h-11 shrink-0" />
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0A5C36]">
                  <QrCode className="w-3.5 h-3.5" /> Official Fee Challan &amp; Paid Slip Verification
                </div>
                <h1 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  Fee Payment Status &amp; Official Paid Slip
                </h1>
              </div>
            </div>

            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="self-start sm:self-auto px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Challan Number (e.g. FGEI-202612-145477)"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] px-6 py-2.5 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-60 text-white font-bold text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-xs"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Checking...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" /> Verify Status
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-xs">
          <RefreshCw className="w-8 h-8 text-[#0A5C36] animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-700 font-mono">
            Opening Fee Slip {query}...
          </p>
        </div>
      )}

      {/* Error / Not Found State */}
      {!loading && errorMsg && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-rose-900">
                Verification Notice
              </h2>
              <p className="text-xs text-rose-800 leading-relaxed">{errorMsg}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {!showManualSearch && (
              <button
                type="button"
                onClick={() => setShowManualSearch(true)}
                className="px-4 py-2 bg-white border border-rose-200 hover:bg-rose-100 text-rose-900 font-bold text-xs rounded-xl cursor-pointer"
              >
                Search Another Challan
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

      {/* Empty Initial Prompt */}
      {!loading && !errorMsg && !challan && !searchedOnce && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-xs">
          <QrCode className="w-12 h-12 text-[#0A5C36] mx-auto opacity-80" />
          <h2 className="font-display font-bold text-base text-slate-900">
            Scan QR Code or Enter Challan Number
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Scan the QR code printed on any FG Public High School (Boys) Fee Challan to directly open the Paid Slip or Unpaid Slip in your browser.
          </p>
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
              {!showManualSearch && (
                <button
                  type="button"
                  onClick={() => setShowManualSearch(true)}
                  className="min-h-[40px] px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs rounded-xl inline-flex items-center gap-1 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" /> Check Another
                </button>
              )}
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
                Swipe horizontally to view all 4 copies →
              </span>
            </div>

            <OriginalFeeChallan challan={challan} />
          </div>
        </div>
      )}
    </div>
  );
};
