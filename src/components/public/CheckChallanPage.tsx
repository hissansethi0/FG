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
  onBack?: () => void;
  onNavigateLogin?: () => void;
}

export const CheckChallanPage: React.FC<CheckChallanPageProps> = ({
  initialChallanNumber = '',
  onBack,
  onNavigateLogin,
}) => {
  const [query, setQuery] = useState(initialChallanNumber);
  const [loading, setLoading] = useState(Boolean(initialChallanNumber.trim()));
  const [challan, setChallan] = useState<FeeChallan | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(false);

  const performLookup = async (rawCode: string) => {
    const cleaned = rawCode.trim();
    if (!cleaned) return;
    setLoading(true);
    setErrorMsg(null);
    setSearchedOnce(true);
    try {
      const found = await store.lookupPublicFeeChallan(cleaned);
      setChallan(found);
      if (!found) {
        setErrorMsg(
          `No fee challan record found for "${cleaned}". Verify the Challan No. (e.g. FGEI-202612-145477) or contact the School Accounts Office.`
        );
      }
    } catch (err) {
      setChallan(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to verify fee challan status right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const trimmed = initialChallanNumber.trim();
    if (trimmed) {
      setQuery(trimmed);
      void performLookup(trimmed);
    }
  }, [initialChallanNumber]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(query);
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
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      {/* Header & Search Card */}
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

      {/* Loading State */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-xs">
          <RefreshCw className="w-8 h-8 text-[#0A5C36] animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-700 font-mono">
            Verifying Challan {query} in FGEI School Records...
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
          {onNavigateLogin && errorMsg.includes('signing into') && (
            <div>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Sign In to Portal
              </button>
            </div>
          )}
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
            Scan the QR code printed on any FG Public High School (Boys) Fee Challan to check live payment status and download the official Paid Slip.
          </p>
        </div>
      )}

      {/* Verified Challan Status + Full 4-Column Slip */}
      {!loading && challan && (
        <div className="space-y-5">
          {/* Status Summary Banner */}
          <div
            className={`rounded-2xl p-5 sm:p-6 border shadow-sm space-y-4 no-print ${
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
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
                  {isPaid ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <Clock className="w-6 h-6" />
                  )}
                </div>
                <div className="space-y-0.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider">
                    {isPaid
                      ? 'PAID & VERIFIED • OFFICIAL FEE PAID SLIP'
                      : isPartial
                      ? 'PARTIAL PAYMENT RECORDED'
                      : isOverdue
                      ? 'FEE CHALLAN OVERDUE • PAYMENT PENDING'
                      : isWaived
                      ? 'FEE CHALLAN WAIVED'
                      : 'UNPAID FEE CHALLAN • PAYMENT PENDING'}
                  </div>
                  <h2 className="font-display font-black text-lg sm:text-xl text-slate-900">
                    {challan.studentName} — Class {challan.classSection}
                  </h2>
                  <p className="text-xs font-mono text-slate-700">
                    Challan: <strong>{challan.challanNumber}</strong> • {challan.billingLabel}
                    {challan.lastReceiptNumber ? ` • Receipt: ${challan.lastReceiptNumber}` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={triggerSlipPrint}
                className="min-h-[42px] px-5 py-2.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm shrink-0"
              >
                <Printer className="w-4 h-4" />
                {isPaid ? 'Print / Save Paid Slip' : 'Print / Save Challan'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[rgba(15,23,42,0.12)] text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase opacity-75 block">
                  {isPaid ? 'Amount Paid' : 'Net Payable'}
                </span>
                <span className="font-mono font-black text-sm tabular-nums">
                  Rs. {(isPaid ? challan.paidAmount || challan.netPayable : challan.netPayable).toLocaleString('en-PK')}/-
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase opacity-75 block">
                  Balance Due
                </span>
                <span className="font-mono font-black text-sm tabular-nums">
                  Rs. {challan.balanceDue.toLocaleString('en-PK')}/-
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase opacity-75 block">
                  {isPaid ? 'Payment Date' : 'Due Date'}
                </span>
                <span className="font-mono font-bold text-sm">
                  {isPaid && challan.lastPaymentDate ? challan.lastPaymentDate : challan.dueDate}
                </span>
              </div>
              {identifiers && (
                <div>
                  <span className="text-[10px] font-bold uppercase opacity-75 block">
                    Consumer / PSID
                  </span>
                  <span className="font-mono font-bold text-[11px] break-all">
                    {identifiers.consumerNumber}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Printable 4-Column FGEI Slip Container */}
          <div
            id="printable-fee-document"
            className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-5 shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 no-print">
              <span className="font-bold text-slate-700">
                {isPaid
                  ? 'Official 4-Column Paid Slip (Bank Copy, Student Copy, Institution Copy & Confirmation)'
                  : 'Official 4-Column Fee Challan (Bank Copy, Student Copy, Institution Copy & Payment Guide)'}
              </span>
              <span className="md:hidden font-mono text-[10px] text-[#0A5C36] font-bold">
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
