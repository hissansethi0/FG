import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Banknote,
  Calendar,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  Filter,
  Plus,
  Printer,
  Receipt,
  Search,
  Settings2,
  Trash2,
  Users,
  Wallet,
  X,
  AlertTriangle,
  CheckSquare,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { OriginalFeeChallan } from '../common/OriginalFeeChallan';
import { ALL_CLASS_SECTIONS, DEFAULT_FEE_STRUCTURES } from '../../lib/initialData';
import {
  FeeChallan,
  FeeChallanStatus,
  FeeHeadItem,
  FeePayment,
  FeePaymentMethod,
  FeeStructure,
  Student,
} from '../../types';

interface FeeManagementProps {
  onBack?: () => void;
}

const formatPKR = (amount: number): string => {
  const safe = Math.round(Number(amount) || 0);
  return `PKR ${safe.toLocaleString('en-PK')}`;
};

const getCurrentMonthValue = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

const computeDefaultDueDate = (billingMonth: string, dueDay: number): string => {
  const [yStr, mStr] = billingMonth.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = Number(mStr) || new Date().getMonth() + 1;
  const clampedDay = Math.min(28, Math.max(1, Math.round(dueDay || 10)));
  return `${y}-${String(m).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
};

const getStatusBadgeClasses = (status: FeeChallanStatus): string => {
  switch (status) {
    case 'Paid':
      return 'bg-emerald-50 text-[#0A5C36] border-emerald-200';
    case 'Partial':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'Overdue':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Waived':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
};

export const FeeManagement: React.FC<FeeManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>(DEFAULT_FEE_STRUCTURES);
  const [challans, setChallans] = useState<FeeChallan[]>([]);
  const [payments, setPayments] = useState<FeePayment[]>([]);

  const [activeSubTab, setActiveSubTab] = useState<'challans' | 'payments' | 'structures'>('challans');

  // Filters
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FeeChallanStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [paymentSearchQuery, setPaymentSearchQuery] = useState<string>('');

  // Notifications
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Generate Challan Modal State
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [generateMode, setGenerateMode] = useState<'bulk' | 'single'>('bulk');
  const [genSelectedClasses, setGenSelectedClasses] = useState<string[]>([]);
  const [genBulkPricingMode, setGenBulkPricingMode] = useState<'custom' | 'schedule'>('custom');
  const [genCustomFeeAmount, setGenCustomFeeAmount] = useState<string>('');
  const [genCustomFeeTitle, setGenCustomFeeTitle] = useState<string>('Monthly Tuition Fee');
  const [genStudentId, setGenStudentId] = useState<string>('');
  const [genBillingMonth, setGenBillingMonth] = useState<string>(getCurrentMonthValue());
  const [genDueDate, setGenDueDate] = useState<string>(computeDefaultDueDate(getCurrentMonthValue(), 10));
  const [genConcession, setGenConcession] = useState<number>(0);
  const [genSingleLateFine, setGenSingleLateFine] = useState<number>(0);
  const [genSingleHeads, setGenSingleHeads] = useState<FeeHeadItem[]>([
    { title: 'Monthly Tuition Fee', amount: 0 },
  ]);
  const [genExtraHeadTitle, setGenExtraHeadTitle] = useState<string>('');
  const [genExtraHeadAmount, setGenExtraHeadAmount] = useState<number>(0);
  const [genRemarks, setGenRemarks] = useState<string>('');

  // Clear Previous Fee History Modal State
  const [isClearHistoryOpen, setIsClearHistoryOpen] = useState(false);
  const [resetSchedulesOnClear, setResetSchedulesOnClear] = useState(true);

  // Collect Payment Modal State
  const [collectingChallan, setCollectingChallan] = useState<FeeChallan | null>(null);
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<FeePaymentMethod>('Cash');
  const [payDate, setPayDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [payLateFineAdd, setPayLateFineAdd] = useState<number>(0);
  const [payRefNumber, setPayRefNumber] = useState<string>('');
  const [payRemarks, setPayRemarks] = useState<string>('');

  // Edit / Waive Challan Modal State
  const [editingChallan, setEditingChallan] = useState<FeeChallan | null>(null);
  const [editStatus, setEditStatus] = useState<FeeChallanStatus>('Unpaid');
  const [editConcession, setEditConcession] = useState<number>(0);
  const [editLateFine, setEditLateFine] = useState<number>(0);
  const [editDueDate, setEditDueDate] = useState<string>('');
  const [editRemarks, setEditRemarks] = useState<string>('');

  // Confirm Delete Challan
  const [deletingChallan, setDeletingChallan] = useState<FeeChallan | null>(null);

  // Printable Challan / Receipt Modal
  const [printableDoc, setPrintableDoc] = useState<
    | { kind: 'challan'; challan: FeeChallan; relatedPayments: FeePayment[] }
    | { kind: 'receipt'; payment: FeePayment; challan?: FeeChallan }
    | null
  >(null);

  // Fee Structure Editor State (Multi-Class Checkbox Assignment + Single Schedule)
  const [structAssignMode, setStructAssignMode] = useState<'multi' | 'single'>('multi');
  const [structCheckedClasses, setStructCheckedClasses] = useState<string[]>([]);
  const [selectedStructureId, setSelectedStructureId] = useState<string>('wing-middle');
  const [structLabel, setStructLabel] = useState<string>('');
  const [structDueDay, setStructDueDay] = useState<number>(10);
  const [structLateFine, setStructLateFine] = useState<number>(0);
  const [structHeads, setStructHeads] = useState<FeeHeadItem[]>([
    { title: 'Monthly Tuition Fee', amount: 0 },
  ]);
  const [newOverrideClass, setNewOverrideClass] = useState<string>('9-C');

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const sync = () => {
      setStudents(store.getStudents(user));
      setStructures(store.getFeeStructures());
      setChallans(store.getFeeChallans(user));
      setPayments(store.getFeePayments(user));
    };
    sync();
    void store.syncAllPublicFeeChallans(user);
    return store.subscribe(sync);
  }, [user]);

  // Keep single-student fee heads synced when student changes (avoid loading legacy 2500/3200 unedited defaults)
  useEffect(() => {
    if (generateMode !== 'single') return;
    const activeStudents = students.filter((s) => s.status === 'active');
    const target = activeStudents.find((s) => s.studentId === genStudentId) || activeStudents[0];
    if (target) {
      if (!genStudentId) setGenStudentId(target.studentId);
      const st = store.getFeeStructureForClass(target.classSection);
      const stTotal = st.heads.reduce((sum, h) => sum + (Number(h.amount) || 0), 0);
      const isLegacyDefault =
        (st.id === 'wing-middle' && stTotal === 2500) ||
        (st.id === 'wing-senior' && stTotal === 3200);
      if (stTotal > 0 && !isLegacyDefault) {
        setGenSingleHeads(st.heads.map((h) => ({ ...h })));
      } else {
        setGenSingleHeads([{ title: 'Monthly Tuition Fee', amount: 0 }]);
      }
      setGenDueDate(computeDefaultDueDate(genBillingMonth, st.dueDayOfMonth));
    }
  }, [generateMode, genStudentId, students, genBillingMonth]);

  // Keep structure editor hydrated
  useEffect(() => {
    if (structAssignMode !== 'single') return;
    const found =
      structures.find((s) => s.id === selectedStructureId) ||
      DEFAULT_FEE_STRUCTURES.find((s) => s.id === selectedStructureId) ||
      structures[0];
    if (found) {
      setStructLabel(found.label);
      setStructDueDay(found.dueDayOfMonth);
      setStructLateFine(found.lateFinePerChallan);
      setStructHeads(found.heads.map((h) => ({ ...h })));
    }
  }, [selectedStructureId, structures, structAssignMode]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  };

  // Summary KPIs
  const kpi = useMemo(() => {
    const activeChallans = challans.filter((c) => c.status !== 'Waived');
    const totalBilled = activeChallans.reduce((s, c) => s + c.netPayable, 0);
    const totalCollected = activeChallans.reduce((s, c) => s + c.paidAmount, 0);
    const totalPending = activeChallans.reduce((s, c) => s + c.balanceDue, 0);
    const paidCount = activeChallans.filter((c) => c.status === 'Paid').length;
    const unpaidOrOverdueCount = activeChallans.filter(
      (c) => c.status === 'Unpaid' || c.status === 'Overdue' || c.status === 'Partial'
    ).length;
    const overdueCount = activeChallans.filter((c) => c.status === 'Overdue').length;
    const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;
    return {
      totalBilled,
      totalCollected,
      totalPending,
      paidCount,
      activeCount: activeChallans.length,
      unpaidOrOverdueCount,
      overdueCount,
      collectionRate,
    };
  }, [challans]);

  const filteredChallans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return challans.filter((c) => {
      if (monthFilter && c.billingMonth !== monthFilter) return false;
      if (classFilter !== 'ALL' && c.classSection !== classFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (q) {
        const hay = `${c.studentName} ${c.studentId} ${c.challanNumber} ${c.guardianName} ${c.classSection}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [challans, monthFilter, classFilter, statusFilter, searchQuery]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (monthFilter && p.billingMonth !== monthFilter) return false;
      if (classFilter !== 'ALL' && p.classSection !== classFilter) return false;
      if (q) {
        const hay = `${p.receiptNumber} ${p.challanNumber} ${p.studentName} ${p.studentId} ${p.paymentMethod} ${p.referenceNumber || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payments, monthFilter, classFilter, paymentSearchQuery]);

  if (!user || user.role !== 'ADMIN') return null;

  const activeStudents = students.filter((s) => s.status === 'active');

  const toggleGenClass = (classId: string) => {
    setGenSelectedClasses((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const toggleStructClass = (classId: string) => {
    setStructCheckedClasses((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const openGenerateModal = (mode: 'bulk' | 'single') => {
    const month = getCurrentMonthValue();
    setGenerateMode(mode);
    setGenBillingMonth(month);
    setGenBulkPricingMode('custom');
    setGenCustomFeeAmount('');
    setGenCustomFeeTitle('Monthly Tuition Fee');
    setGenConcession(0);
    setGenSingleLateFine(0);
    setGenExtraHeadTitle('');
    setGenExtraHeadAmount(0);
    setGenRemarks('');
    if (activeStudents.length > 0) {
      const first = activeStudents[0];
      setGenStudentId(first.studentId);
      const st = store.getFeeStructureForClass(first.classSection);
      const stTotal = st.heads.reduce((sum, h) => sum + (Number(h.amount) || 0), 0);
      const isLegacyDefault =
        (st.id === 'wing-middle' && stTotal === 2500) ||
        (st.id === 'wing-senior' && stTotal === 3200);
      setGenSingleHeads(
        stTotal > 0 && !isLegacyDefault
          ? st.heads.map((h) => ({ ...h }))
          : [{ title: 'Monthly Tuition Fee', amount: 0 }]
      );
      setGenDueDate(computeDefaultDueDate(month, st.dueDayOfMonth));
    } else {
      setGenSingleHeads([{ title: 'Monthly Tuition Fee', amount: 0 }]);
      setGenDueDate(computeDefaultDueDate(month, 10));
    }
    setIsGenerateOpen(true);
  };

  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (generateMode === 'bulk') {
        if (genSelectedClasses.length === 0) {
          throw new Error('Please check at least one class using the checkboxes.');
        }
        const parsedCustomAmount = Math.round(Number(genCustomFeeAmount) || 0);
        if (genBulkPricingMode === 'custom' && parsedCustomAmount <= 0) {
          throw new Error('Please enter how much they pay (amount must be greater than PKR 0).');
        }
        const res = await store.bulkGenerateClassFeeChallans(user, {
          classSections: genSelectedClasses,
          billingMonth: genBillingMonth,
          dueDate: genDueDate,
          customFeeAmount: genBulkPricingMode === 'custom' ? parsedCustomAmount : undefined,
          customFeeTitle: genBulkPricingMode === 'custom' ? genCustomFeeTitle.trim() || 'Monthly Tuition Fee' : undefined,
          concessionPercent: genConcession,
          extraHead:
            genExtraHeadTitle.trim() && genExtraHeadAmount > 0
              ? { title: genExtraHeadTitle.trim(), amount: genExtraHeadAmount }
              : undefined,
          remarks: genRemarks.trim() || undefined,
        });
        setIsGenerateOpen(false);
        showToast(
          'success',
          `Generated ${res.created} fee challan(s) across ${genSelectedClasses.length} class(es) for ${genBillingMonth}${
            res.skipped > 0 ? ` (${res.skipped} already billed & skipped)` : ''
          }.`
        );
      } else {
        if (!genStudentId) throw new Error('Please select a student.');
        const created = await store.generateFeeChallan(user, {
          studentId: genStudentId,
          billingMonth: genBillingMonth,
          dueDate: genDueDate,
          feeHeads: genSingleHeads,
          concessionPercent: genConcession,
          lateFine: genSingleLateFine,
          remarks: genRemarks.trim() || undefined,
        });
        setIsGenerateOpen(false);
        showToast('success', `Generated challan ${created.challanNumber} (${formatPKR(created.netPayable)}).`);
      }
    } catch (err: unknown) {
      showToast('error', formatErrorMessage(err, 'Failed to generate fee challan(s).'));
    } finally {
      setBusy(false);
    }
  };

  const handleClearFeeHistory = async () => {
    setBusy(true);
    try {
      const res = await store.clearFeeHistory(user, {
        resetSchedules: resetSchedulesOnClear,
      });
      setIsClearHistoryOpen(false);
      showToast(
        'success',
        `Cleared ${res.challansCleared} challan(s) and ${res.paymentsCleared} payment receipt(s) from fee history.`
      );
    } catch (err: unknown) {
      showToast('error', formatErrorMessage(err, 'Failed to clear fee history.'));
    } finally {
      setBusy(false);
    }
  };

  const openCollectPayment = (challan: FeeChallan) => {
    setCollectingChallan(challan);
    setPayAmount(String(challan.balanceDue));
    setPayMethod('Cash');
    setPayDate(new Date().toISOString().split('T')[0]);
    setPayLateFineAdd(0);
    setPayRefNumber('');
    setPayRemarks('');
  };

  const handleCollectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectingChallan) return;
    const numericPayAmount = Math.round(Number(payAmount) || 0);
    if (numericPayAmount <= 0) {
      showToast('error', 'Please enter how much they are paying (PKR).');
      return;
    }
    setBusy(true);
    try {
      const { challan: updatedChallan, payment } = await store.recordFeePayment(user, {
        challanId: collectingChallan.id,
        amountPaid: numericPayAmount,
        paymentMethod: payMethod,
        paymentDate: payDate,
        lateFineAddition: payLateFineAdd,
        referenceNumber: payRefNumber.trim() || undefined,
        remarks: payRemarks.trim() || undefined,
      });
      setCollectingChallan(null);
      setPrintableDoc({ kind: 'receipt', payment, challan: updatedChallan });
      showToast('success', `Payment ${payment.receiptNumber} recorded (${formatPKR(payment.amountPaid)}).`);
    } catch (err: unknown) {
      showToast('error', formatErrorMessage(err, 'Unable to record fee payment.'));
    } finally {
      setBusy(false);
    }
  };

  const openEditChallan = (challan: FeeChallan) => {
    setEditingChallan(challan);
    setEditStatus(challan.status);
    setEditConcession(challan.concessionPercent);
    setEditLateFine(challan.lateFine);
    setEditDueDate(challan.dueDate);
    setEditRemarks(challan.remarks || '');
  };

  const handleSaveEditChallan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChallan) return;
    setBusy(true);
    try {
      const updated = await store.updateFeeChallanDetails(user, editingChallan.id, {
        status: editStatus,
        concessionPercent: editConcession,
        lateFine: editLateFine,
        dueDate: editDueDate,
        remarks: editRemarks.trim(),
      });
      setEditingChallan(null);
      showToast('success', `Updated challan ${updated.challanNumber} (${updated.status}).`);
    } catch (err: unknown) {
      showToast('error', formatErrorMessage(err, 'Failed to update challan.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteChallan = async () => {
    if (!deletingChallan) return;
    setBusy(true);
    try {
      await store.deleteFeeChallan(user, deletingChallan.id);
      showToast('success', `Deleted challan ${deletingChallan.challanNumber}.`);
      setDeletingChallan(null);
    } catch (err: unknown) {
      showToast('error', formatErrorMessage(err, 'Failed to delete challan.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (structAssignMode === 'multi') {
        if (structCheckedClasses.length === 0) {
          throw new Error('Please check at least one class using the checkboxes.');
        }
        await store.saveFeeStructureForClasses(user, structCheckedClasses, {
          heads: structHeads,
          dueDayOfMonth: structDueDay,
          lateFinePerChallan: structLateFine,
        });
        showToast(
          'success',
          `Assigned ${formatPKR(structTotal)} monthly fee to ${structCheckedClasses.length} class(es): ${structCheckedClasses.join(', ')}.`
        );
      } else {
        const current = structures.find((s) => s.id === selectedStructureId);
        const wing =
          selectedStructureId === 'wing-middle'
            ? 'middle'
            : selectedStructureId === 'wing-senior'
            ? 'senior'
            : current?.wing || 'custom';
        await store.saveFeeStructure(user, {
          id: selectedStructureId,
          label: structLabel,
          wing,
          heads: structHeads,
          dueDayOfMonth: structDueDay,
          lateFinePerChallan: structLateFine,
        });
        showToast('success', `Saved fee structure "${structLabel}".`);
      }
    } catch (err: unknown) {
      showToast('error', formatErrorMessage(err, 'Failed to save fee structure.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCustomOverride = async () => {
    if (!newOverrideClass) return;
    setBusy(true);
    try {
      const base = store.getFeeStructureForClass(newOverrideClass);
      await store.saveFeeStructure(user, {
        id: newOverrideClass,
        label: `Class ${newOverrideClass} Custom Fee Schedule`,
        wing: 'custom',
        heads: base.heads.map((h) => ({ ...h })),
        dueDayOfMonth: base.dueDayOfMonth,
        lateFinePerChallan: base.lateFinePerChallan,
      });
      setSelectedStructureId(newOverrideClass);
      showToast('success', `Created custom fee structure for Class ${newOverrideClass}.`);
    } catch (err: unknown) {
      showToast('error', formatErrorMessage(err, 'Failed to create class fee override.'));
    } finally {
      setBusy(false);
    }
  };

  const triggerFeePrint = () => {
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

  // Preview total inside Generate Modal
  const singleGross = genSingleHeads.reduce((s, h) => s + (Number(h.amount) || 0), 0);
  const singleNet = Math.max(
    0,
    singleGross - Math.round((singleGross * (Number(genConcession) || 0)) / 100) + (Number(genSingleLateFine) || 0)
  );
  const bulkCustomBase = Math.max(0, Math.round(Number(genCustomFeeAmount) || 0));
  const bulkCustomGross =
    bulkCustomBase + (genExtraHeadTitle.trim() && genExtraHeadAmount > 0 ? Math.round(Number(genExtraHeadAmount) || 0) : 0);
  const bulkCustomNet = Math.max(
    0,
    bulkCustomGross - Math.round((bulkCustomGross * (Number(genConcession) || 0)) / 100)
  );
  const selectedBulkStudentCount = activeStudents.filter((s) =>
    genSelectedClasses.includes(s.classSection)
  ).length;
  const structTotal = structHeads.reduce((s, h) => s + (Number(h.amount) || 0), 0);

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header Banner */}
      <div className="bg-[#0B2E22] text-white rounded-2xl p-6 border border-[#174A38] shadow-lg flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="space-y-1">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="text-xs font-bold text-[#D4AF37] hover:underline inline-flex items-center gap-1 mb-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Admin Dashboard
            </button>
          )}
          <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-bold uppercase tracking-wider">
            <Wallet className="w-4 h-4" /> FGEI Fee Collection &amp; Challan Registry
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            Students Fee &amp; Challan System
          </h1>
          <p className="text-xs text-emerald-100">
            Configure class fee heads, issue single or bulk monthly challans, collect payments, and print official vouchers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => openGenerateModal('bulk')}
            className="min-h-[42px] px-4 py-2 bg-[#D4AF37] hover:bg-[#C29B27] active:scale-[0.98] text-[#072B1B] font-extrabold text-xs rounded-lg shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" /> Generate Challans
          </button>
          <button
            type="button"
            onClick={() => openGenerateModal('single')}
            className="min-h-[42px] px-4 py-2 bg-[rgba(255,255,255,0.10)] hover:bg-[rgba(255,255,255,0.20)] active:scale-[0.98] text-white border border-[rgba(255,255,255,0.22)] font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#D4AF37]" /> Single Student
          </button>
          <button
            type="button"
            onClick={() => setIsClearHistoryOpen(true)}
            className="min-h-[42px] px-3.5 py-2 bg-[rgba(225,29,72,0.20)] hover:bg-[rgba(225,29,72,0.34)] active:scale-[0.98] text-rose-100 border border-[rgba(251,113,133,0.45)] font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
            title="Clear all previous fee challans and payment receipts"
          >
            <Trash2 className="w-4 h-4 text-rose-200" /> Clear Fee History
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`px-4 py-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 shadow-xs ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#0A5C36] shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer p-1">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-5 shadow-xs space-y-1.5"
        >
          <div className="flex justify-between items-center text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Total Billed</span>
            <FileSpreadsheet className="w-4 h-4 text-[#0A5C36] shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-black text-slate-900 font-mono tabular-nums">
            {formatPKR(kpi.totalBilled)}
          </div>
          <p className="text-[11px] text-slate-500 font-medium tabular-nums">
            {kpi.activeCount} Active Challan{kpi.activeCount === 1 ? '' : 's'}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.04 }}
          className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-5 shadow-xs space-y-1.5"
        >
          <div className="flex justify-between items-center text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Collected Revenue</span>
            <Banknote className="w-4 h-4 text-[#0A5C36] shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-black text-[#0A5C36] font-mono tabular-nums">
            {formatPKR(kpi.totalCollected)}
          </div>
          <p className="text-[11px] text-emerald-700 font-semibold tabular-nums">
            {kpi.paidCount} Fully Paid • {payments.length} Receipt{payments.length === 1 ? '' : 's'}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.08 }}
          className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-5 shadow-xs space-y-1.5"
        >
          <div className="flex justify-between items-center text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Pending Receivable</span>
            <Wallet className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-black text-amber-700 font-mono tabular-nums">
            {formatPKR(kpi.totalPending)}
          </div>
          <p className="text-[11px] text-slate-600 font-medium tabular-nums">
            {kpi.unpaidOrOverdueCount} Unpaid / Partial • {kpi.overdueCount} Overdue
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.12 }}
          className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-5 shadow-xs space-y-2"
        >
          <div className="flex justify-between items-center text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Collection Rate</span>
            <CheckCircle2 className="w-4 h-4 text-[#0A5C36] shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-black text-slate-900 font-mono tabular-nums">
            {kpi.collectionRate}%
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
            <div
              className="h-full bg-[#0A5C36] transition-all duration-500"
              style={{ width: `${kpi.collectionRate}%` }}
            />
          </div>
        </motion.div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-200 bg-white px-2 rounded-t-xl overflow-x-auto scrollbar-none gap-2">
        {[
          { id: 'challans', label: `Fee Challans (${challans.length})`, icon: FileSpreadsheet },
          { id: 'payments', label: `Payment Receipts (${payments.length})`, icon: Receipt },
          { id: 'structures', label: 'Class Fee Structures', icon: Settings2 },
        ].map((tab) => {
          const IconComp = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id as 'challans' | 'payments' | 'structures')}
              className={`flex items-center gap-2 px-4 py-3.5 font-bold text-xs border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-[#0A5C36] text-[#0A5C36] font-extrabold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <IconComp className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CHALLANS LEDGER */}
      {activeSubTab === 'challans' && (
        <motion.div
          key="tab-challans"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          {/* Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student name, ID (e.g. 950123), or Challan No..."
                className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0A5C36] shrink-0" />
              <input
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                aria-label="Filter by billing month"
                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
              />
              {monthFilter && (
                <button
                  type="button"
                  onClick={() => setMonthFilter('')}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-900 px-2 cursor-pointer"
                  title="Show all months"
                >
                  All
                </button>
              )}
            </div>

            <div className="md:col-span-2">
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
              >
                <option value="ALL">All Classes</option>
                {ALL_CLASS_SECTIONS.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    Class {sec.id}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-[#0A5C36] shrink-0 hidden xl:block" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | FeeChallanStatus)}
                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
              >
                <option value="ALL">All Statuses</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Partial">Partial</option>
                <option value="Paid">Paid</option>
                <option value="Overdue">Overdue</option>
                <option value="Waived">Waived</option>
              </select>
            </div>
          </div>

          {filteredChallans.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3 shadow-xs">
              <FileSpreadsheet className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">No Fee Challans Match Filters</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Generate monthly fee challans for any class section (6-A to 10-B, including 9-C) or an individual student to begin fee collection.
              </p>
              <button
                type="button"
                onClick={() => openGenerateModal('bulk')}
                className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Generate Monthly Challans
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider font-bold">
                      <tr>
                        <th className="p-3.5">Challan No.</th>
                        <th className="p-3.5">Student &amp; Class</th>
                        <th className="p-3.5">Billing Month</th>
                        <th className="p-3.5">Due Date</th>
                        <th className="p-3.5 text-right">Net Payable</th>
                        <th className="p-3.5 text-right">Paid</th>
                        <th className="p-3.5 text-right">Balance Due</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredChallans.map((ch) => (
                        <tr key={ch.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-[#0A5C36] whitespace-nowrap">
                            {ch.challanNumber}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-slate-900">{ch.studentName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              ID: {ch.studentId} • Class {ch.classSection} (Roll #{ch.rollNumber})
                            </div>
                          </td>
                          <td className="p-3.5 font-semibold text-slate-700 whitespace-nowrap">
                            {ch.billingLabel}
                          </td>
                          <td className="p-3.5 font-mono text-slate-600 whitespace-nowrap">
                            {ch.dueDate}
                          </td>
                          <td className="p-3.5 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatPKR(ch.netPayable)}
                          </td>
                          <td className="p-3.5 text-right font-mono font-bold text-[#0A5C36] tabular-nums whitespace-nowrap">
                            {formatPKR(ch.paidAmount)}
                          </td>
                          <td className="p-3.5 text-right font-mono font-extrabold text-amber-800 tabular-nums whitespace-nowrap">
                            {formatPKR(ch.balanceDue)}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-md border text-[10px] font-extrabold uppercase ${getStatusBadgeClasses(
                                ch.status
                              )}`}
                            >
                              {ch.status}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <div className="flex justify-end items-center gap-1.5">
                              {ch.balanceDue > 0 && ch.status !== 'Waived' && (
                                <button
                                  type="button"
                                  onClick={() => openCollectPayment(ch)}
                                  className="px-2.5 py-1.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-[11px] rounded-lg cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Banknote className="w-3.5 h-3.5" /> Collect
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setPrintableDoc({
                                    kind: 'challan',
                                    challan: ch,
                                    relatedPayments: payments.filter((p) => p.challanId === ch.id),
                                  })
                                }
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] rounded-lg cursor-pointer inline-flex items-center gap-1"
                                title="View & Print Challan"
                              >
                                <Printer className="w-3.5 h-3.5" /> Print
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditChallan(ch)}
                                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                                title="Adjust Fine / Concession / Waive"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingChallan(ch)}
                                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg cursor-pointer"
                                title="Delete Challan"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile / Tablet Card View */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredChallans.map((ch) => (
                  <div
                    key={ch.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3"
                  >
                    <div className="flex justify-between items-start gap-2 border-b border-slate-100 pb-2.5">
                      <div>
                        <span className="font-mono text-xs font-extrabold text-[#0A5C36] block">
                          {ch.challanNumber}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900">{ch.studentName}</h3>
                        <p className="text-[11px] text-slate-500 font-mono">
                          ID: {ch.studentId} • Class {ch.classSection}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase ${getStatusBadgeClasses(
                          ch.status
                        )}`}
                      >
                        {ch.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Month</span>
                        <span className="font-semibold text-slate-800">{ch.billingLabel}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Due Date</span>
                        <span className="font-mono text-slate-700">{ch.dueDate}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Net Payable</span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {formatPKR(ch.netPayable)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Balance Due</span>
                        <span className="font-mono font-extrabold text-amber-800 tabular-nums">
                          {formatPKR(ch.balanceDue)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      {ch.balanceDue > 0 && ch.status !== 'Waived' && (
                        <button
                          type="button"
                          onClick={() => openCollectPayment(ch)}
                          className="flex-1 min-h-[40px] px-3 py-2 bg-[#0A5C36] hover:bg-[#074227] active:scale-[0.98] text-white font-bold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Banknote className="w-4 h-4" /> Collect Fee
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setPrintableDoc({
                            kind: 'challan',
                            challan: ch,
                            relatedPayments: payments.filter((p) => p.challanId === ch.id),
                          })
                        }
                        className="min-h-[40px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-4 h-4" /> Challan
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditChallan(ch)}
                        className="min-h-[40px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg inline-flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingChallan(ch)}
                        className="min-h-[40px] px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-lg inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>
      )}

      {/* TAB 2: PAYMENT RECEIPTS */}
      {activeSubTab === 'payments' && (
        <motion.div
          key="tab-payments"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                value={paymentSearchQuery}
                onChange={(e) => setPaymentSearchQuery(e.target.value)}
                placeholder="Search by Receipt No., Challan No., Student Name, ID, or Reference..."
                className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
              />
            </div>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
            >
              <option value="ALL">All Classes</option>
              {ALL_CLASS_SECTIONS.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  Class {sec.id}
                </option>
              ))}
            </select>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2 shadow-xs">
              <Receipt className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">No Fee Payment Receipts Logged</h3>
              <p className="text-xs text-slate-500">
                Recorded fee payments from the Fee Challans tab will appear here with printable official receipts.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden lg:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider font-bold">
                      <tr>
                        <th className="p-3.5">Receipt No.</th>
                        <th className="p-3.5">Payment Date</th>
                        <th className="p-3.5">Student &amp; Class</th>
                        <th className="p-3.5">Challan / Month</th>
                        <th className="p-3.5">Method &amp; Ref</th>
                        <th className="p-3.5 text-right">Amount Paid</th>
                        <th className="p-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredPayments.map((pay) => (
                        <tr key={pay.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-[#0A5C36] whitespace-nowrap">
                            {pay.receiptNumber}
                          </td>
                          <td className="p-3.5 font-mono text-slate-700 whitespace-nowrap">
                            {pay.paymentDate}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-slate-900">{pay.studentName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              ID: {pay.studentId} • Class {pay.classSection}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <div className="font-mono font-semibold text-slate-800">{pay.challanNumber}</div>
                            <div className="text-[11px] text-slate-500">{pay.billingLabel}</div>
                          </td>
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 bg-emerald-50 text-[#0A5C36] border border-emerald-200 rounded text-[10px] font-bold">
                              {pay.paymentMethod}
                            </span>
                            {pay.referenceNumber && (
                              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                Ref: {pay.referenceNumber}
                              </div>
                            )}
                          </td>
                          <td className="p-3.5 text-right font-mono font-extrabold text-[#0A5C36] tabular-nums whitespace-nowrap">
                            {formatPKR(pay.amountPaid)}
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setPrintableDoc({
                                  kind: 'receipt',
                                  payment: pay,
                                  challan: challans.find((c) => c.id === pay.challanId),
                                })
                              }
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" /> Print Paid Slip
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Payment Cards */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredPayments.map((pay) => (
                  <div key={pay.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                      <div>
                        <span className="font-mono text-xs font-extrabold text-[#0A5C36] block">
                          {pay.receiptNumber}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900">{pay.studentName}</h3>
                        <p className="text-[11px] text-slate-500 font-mono">
                          Class {pay.classSection} • {pay.paymentDate}
                        </p>
                      </div>
                      <span className="font-mono font-black text-sm text-[#0A5C36] tabular-nums">
                        {formatPKR(pay.amountPaid)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[11px] text-slate-600">
                      <span>{pay.billingLabel}</span>
                      <span className="px-2 py-0.5 bg-emerald-50 text-[#0A5C36] border border-emerald-200 rounded font-bold">
                        {pay.paymentMethod}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPrintableDoc({
                          kind: 'receipt',
                          payment: pay,
                          challan: challans.find((c) => c.id === pay.challanId),
                        })
                      }
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" /> Print Paid Slip
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>
      )}

      {/* TAB 3: CLASS FEE STRUCTURES */}
      {activeSubTab === 'structures' && (
        <motion.div
          key="tab-structures"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Selector Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Saved Class Fee Schedules
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setStructAssignMode('multi');
                    setStructHeads([{ title: 'Monthly Tuition Fee', amount: 0 }]);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    structAssignMode === 'multi'
                      ? 'bg-[#0A5C36] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Multi-Class ✅
                </button>
              </div>
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {structures.map((st) => {
                  const total = st.heads.reduce((s, h) => s + h.amount, 0);
                  const active = structAssignMode === 'single' && selectedStructureId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setStructAssignMode('single');
                        setSelectedStructureId(st.id);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-50 border-[#0A5C36] text-[#0A5C36]'
                          : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-white'
                      }`}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-bold text-xs">{st.label}</span>
                        <span className="font-mono font-extrabold text-xs tabular-nums">
                          {total > 0 ? formatPKR(total) : 'Not Set'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {st.heads.length} Fee Head{st.heads.length === 1 ? '' : 's'} • Due Day {st.dueDayOfMonth}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2">
                <label className="block text-[11px] font-bold text-slate-600 uppercase">
                  Create Single Class Override
                </label>
                <div className="flex gap-2">
                  <select
                    value={newOverrideClass}
                    onChange={(e) => setNewOverrideClass(e.target.value)}
                    className="flex-1 min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  >
                    {ALL_CLASS_SECTIONS.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        Class {sec.id}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setStructAssignMode('single');
                      void handleCreateCustomOverride();
                    }}
                    className="min-h-[40px] px-3.5 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-xl cursor-pointer shrink-0"
                  >
                    + Override
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Structure Editor Form */}
          <div className="lg:col-span-8">
            <form
              onSubmit={handleSaveStructure}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5"
            >
              {/* Mode Switcher */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setStructAssignMode('multi')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    structAssignMode === 'multi'
                      ? 'bg-[#0A5C36] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" /> Assign Same Fee to Multiple Classes
                </button>
                <button
                  type="button"
                  onClick={() => setStructAssignMode('single')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    structAssignMode === 'single'
                      ? 'bg-[#0A5C36] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Settings2 className="w-3.5 h-3.5" /> Edit Selected Schedule
                </button>
              </div>

              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    {structAssignMode === 'multi'
                      ? 'Select Classes with Checkboxes (Same Fee)'
                      : `Edit Fee Breakdown (${selectedStructureId})`}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {structAssignMode === 'multi'
                      ? 'Check 2, 3, or more classes that share the same monthly fee and enter the exact fee amount.'
                      : 'Used when generating challans using saved class fee schedules.'}
                  </p>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl text-right">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                    Monthly Total
                  </span>
                  <span className="font-mono font-black text-base text-[#0A5C36] tabular-nums">
                    {formatPKR(structTotal)}
                  </span>
                </div>
              </div>

              {structAssignMode === 'multi' ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      Checked Classes ({structCheckedClasses.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setStructCheckedClasses(ALL_CLASS_SECTIONS.map((s) => s.id))}
                        className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStructCheckedClasses(
                            ALL_CLASS_SECTIONS.filter((s) => ['6', '7', '8'].includes(s.id.split('-')[0])).map((s) => s.id)
                          )
                        }
                        className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        Middle (6–8)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStructCheckedClasses(
                            ALL_CLASS_SECTIONS.filter((s) => ['9', '10'].includes(s.id.split('-')[0])).map((s) => s.id)
                          )
                        }
                        className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        Senior (9–10)
                      </button>
                      <button
                        type="button"
                        onClick={() => setStructCheckedClasses([])}
                        className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-rose-50 rounded-lg text-[11px] font-bold text-rose-700 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ALL_CLASS_SECTIONS.map((sec) => {
                      const checked = structCheckedClasses.includes(sec.id);
                      const count = activeStudents.filter((s) => s.classSection === sec.id).length;
                      return (
                        <label
                          key={sec.id}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-all select-none ${
                            checked
                              ? 'bg-emerald-50 border-[#0A5C36] text-[#0A5C36] shadow-xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStructClass(sec.id)}
                            className="w-4 h-4 accent-[#0A5C36] rounded cursor-pointer"
                          />
                          <div className="min-w-0">
                            <div className="leading-tight">Class {sec.id}</div>
                            <div className="text-[10px] font-normal text-slate-500">
                              {count} std{count === 1 ? '' : 's'}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Schedule Name</label>
                    <input
                      type="text"
                      required
                      value={structLabel}
                      onChange={(e) => setStructLabel(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Monthly Due Day (1–28)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={28}
                      required
                      value={structDueDay}
                      onChange={(e) => setStructDueDay(Number(e.target.value) || 10)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Default Late Fine (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={structLateFine === 0 ? '' : structLateFine}
                      onChange={(e) => setStructLateFine(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                    />
                  </div>
                </div>
              )}

              {structAssignMode === 'multi' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Monthly Due Day (1–28)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={28}
                      required
                      value={structDueDay}
                      onChange={(e) => setStructDueDay(Number(e.target.value) || 10)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Default Late Fine (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={structLateFine === 0 ? '' : structLateFine}
                      onChange={(e) => setStructLateFine(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Fee Amount Breakdown
                  </label>
                  <button
                    type="button"
                    onClick={() => setStructHeads([...structHeads, { title: '', amount: 0 }])}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg cursor-pointer inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Fee Head
                  </button>
                </div>

                <div className="space-y-2.5">
                  {structHeads.map((head, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                      <input
                        type="text"
                        required
                        placeholder="Fee Head Title (e.g. Monthly Tuition Fee)"
                        value={head.title}
                        onChange={(e) => {
                          const next = [...structHeads];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setStructHeads(next);
                        }}
                        className="flex-1 min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                      />
                      <div className="flex items-center gap-2">
                        <div className="relative w-40">
                          <span className="text-[10px] font-bold text-slate-400 absolute left-3 top-3">PKR</span>
                          <input
                            type="number"
                            min={0}
                            required
                            placeholder="Enter fee"
                            value={head.amount === 0 ? '' : head.amount}
                            onChange={(e) => {
                              const next = [...structHeads];
                              next[idx] = {
                                ...next[idx],
                                amount: Math.max(0, Number(e.target.value) || 0),
                              };
                              setStructHeads(next);
                            }}
                            className="w-full min-h-[40px] pl-10 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 text-right focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                          />
                        </div>
                        {structHeads.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setStructHeads(structHeads.filter((_, i) => i !== idx))}
                            className="min-h-[40px] px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl cursor-pointer"
                            title="Remove Fee Head"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-200">
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[42px] px-6 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer"
                >
                  {busy
                    ? 'Saving...'
                    : structAssignMode === 'multi'
                    ? `Apply Fee to ${structCheckedClasses.length} Checked Class(es)`
                    : 'Save Fee Structure'}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      )}

      {/* MODAL 1: GENERATE FEE CHALLANS */}
      <AnimatePresence>
        {isGenerateOpen && (
          <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18 }}
              className="bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-2xl w-full p-4 sm:p-6 space-y-4 shadow-2xl my-auto"
            >
              <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Generate Monthly Fee Challans
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Check classes that share the same fee and enter how much students pay.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGenerateOpen(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mode Toggle */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setGenerateMode('bulk')}
                  className={`min-h-[38px] rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    generateMode === 'bulk'
                      ? 'bg-[#0A5C36] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> Multiple Classes (Checkboxes)
                </button>
                <button
                  type="button"
                  onClick={() => setGenerateMode('single')}
                  className={`min-h-[38px] rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    generateMode === 'single'
                      ? 'bg-[#0A5C36] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Single Student
                </button>
              </div>

              <form onSubmit={handleGenerateSubmit} className="space-y-4">
                {generateMode === 'bulk' ? (
                  <div className="space-y-3">
                    {/* Multi-Class Checkbox Picker */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-800">
                          Select Classes with Checkboxes ✅
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setGenSelectedClasses(ALL_CLASS_SECTIONS.map((s) => s.id))}
                            className="px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-[10px] font-bold text-slate-700 cursor-pointer"
                          >
                            All
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setGenSelectedClasses(
                                ALL_CLASS_SECTIONS.filter((s) => ['6', '7', '8'].includes(s.id.split('-')[0])).map((s) => s.id)
                              )
                            }
                            className="px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-[10px] font-bold text-slate-700 cursor-pointer"
                          >
                            6–8
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setGenSelectedClasses(
                                ALL_CLASS_SECTIONS.filter((s) => ['9', '10'].includes(s.id.split('-')[0])).map((s) => s.id)
                              )
                            }
                            className="px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-[10px] font-bold text-slate-700 cursor-pointer"
                          >
                            9–10
                          </button>
                          <button
                            type="button"
                            onClick={() => setGenSelectedClasses([])}
                            className="px-2 py-1 bg-white border border-slate-300 hover:bg-rose-50 rounded-lg text-[10px] font-bold text-rose-700 cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-0.5">
                        {ALL_CLASS_SECTIONS.map((sec) => {
                          const checked = genSelectedClasses.includes(sec.id);
                          const count = activeStudents.filter((s) => s.classSection === sec.id).length;
                          return (
                            <label
                              key={sec.id}
                              className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all select-none ${
                                checked
                                  ? 'bg-emerald-50 border-[#0A5C36] text-[#0A5C36] shadow-xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleGenClass(sec.id)}
                                className="w-4 h-4 accent-[#0A5C36] rounded cursor-pointer"
                              />
                              <span className="truncate">
                                {sec.id} <span className="text-[10px] font-normal text-slate-500">({count})</span>
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      <div className="text-[11px] font-bold text-[#0A5C36] flex items-center justify-between pt-1 border-t border-slate-200">
                        <span>
                          {genSelectedClasses.length === 0
                            ? 'Check 1, 2, or more classes above'
                            : `${genSelectedClasses.length} class(es) selected: ${genSelectedClasses.join(', ')}`}
                        </span>
                        <span className="font-mono">{selectedBulkStudentCount} student(s)</span>
                      </div>
                    </div>

                    {/* Fee Amount Mode & Direct Amount Input */}
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#064E3B]">
                          How much do they pay?
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setGenBulkPricingMode('custom')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                              genBulkPricingMode === 'custom'
                                ? 'bg-[#0A5C36] text-white'
                                : 'bg-white border border-emerald-300 text-[#0A5C36]'
                            }`}
                          >
                            Enter Amount (PKR)
                          </button>
                          <button
                            type="button"
                            onClick={() => setGenBulkPricingMode('schedule')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                              genBulkPricingMode === 'schedule'
                                ? 'bg-[#0A5C36] text-white'
                                : 'bg-white border border-emerald-300 text-[#0A5C36]'
                            }`}
                          >
                            Use Saved Schedules
                          </button>
                        </div>
                      </div>

                      {genBulkPricingMode === 'custom' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-[#064E3B] mb-1">
                              Monthly Fee Amount (PKR) *
                            </label>
                            <div className="relative">
                              <span className="text-[10px] font-bold text-slate-400 absolute left-3 top-3">
                                PKR
                              </span>
                              <input
                                type="number"
                                min={1}
                                required
                                placeholder="Enter fee e.g. 755"
                                value={genCustomFeeAmount}
                                onChange={(e) => setGenCustomFeeAmount(e.target.value)}
                                className="w-full min-h-[42px] pl-10 pr-3 py-2 bg-white border border-emerald-300 rounded-xl text-sm font-mono font-extrabold text-[#0A5C36] focus:outline-none focus:border-[#0A5C36]"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#064E3B] mb-1">
                              Fee Description
                            </label>
                            <input
                              type="text"
                              placeholder="Monthly Tuition Fee"
                              value={genCustomFeeTitle}
                              onChange={(e) => setGenCustomFeeTitle(e.target.value)}
                              className="w-full min-h-[42px] px-3 py-2 bg-white border border-emerald-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#0A5C36]"
                            />
                          </div>
                          <div className="sm:col-span-2 flex justify-between items-center text-[11px] font-bold text-[#064E3B] pt-1">
                            <span>Applied to every student in all checked classes</span>
                            <span className="font-mono text-xs">
                              Net Per Student: {formatPKR(bulkCustomNet)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#064E3B] font-medium">
                          Each checked class will use its saved schedule from the &ldquo;Class Fee Structures&rdquo; tab.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Select Student
                    </label>
                    <select
                      required
                      value={genStudentId}
                      onChange={(e) => setGenStudentId(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                    >
                      {activeStudents.length === 0 ? (
                        <option value="">No active students found</option>
                      ) : (
                        activeStudents.map((st) => (
                          <option key={st.studentId} value={st.studentId}>
                            {st.name} (ID: {st.studentId} • Class {st.classSection})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Billing Month</label>
                    <input
                      type="month"
                      required
                      value={genBillingMonth}
                      onChange={(e) => {
                        setGenBillingMonth(e.target.value);
                        setGenDueDate(computeDefaultDueDate(e.target.value, 10));
                      }}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Due Date</label>
                    <input
                      type="date"
                      required
                      value={genDueDate}
                      onChange={(e) => setGenDueDate(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Concession (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      placeholder="0"
                      value={genConcession === 0 ? '' : genConcession}
                      onChange={(e) => setGenConcession(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>

                {generateMode === 'bulk' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Optional Extra Charge Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Board Exam Fee / Annual Fund"
                        value={genExtraHeadTitle}
                        onChange={(e) => setGenExtraHeadTitle(e.target.value)}
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Extra Charge Amount (PKR)
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={genExtraHeadAmount === 0 ? '' : genExtraHeadAmount}
                        onChange={(e) => setGenExtraHeadAmount(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-2.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold text-slate-700 uppercase">
                        Enter Fee Amount (PKR)
                      </span>
                      <span className="font-mono font-black text-xs text-[#0A5C36] tabular-nums">
                        Net Preview: {formatPKR(singleNet)}
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {genSingleHeads.map((h, i) => (
                        <div key={i} className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Fee title"
                            value={h.title}
                            onChange={(e) => {
                              const next = [...genSingleHeads];
                              next[i] = { ...next[i], title: e.target.value };
                              setGenSingleHeads(next);
                            }}
                            className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            min={0}
                            placeholder="Enter fee"
                            value={h.amount === 0 ? '' : h.amount}
                            onChange={(e) => {
                              const next = [...genSingleHeads];
                              next[i] = { ...next[i], amount: Math.max(0, Number(e.target.value) || 0) };
                              setGenSingleHeads(next);
                            }}
                            className="w-32 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-right"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <label className="text-[11px] font-bold text-slate-700">Late Fine / Arrears (PKR)</label>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={genSingleLateFine === 0 ? '' : genSingleLateFine}
                        onChange={(e) => setGenSingleLateFine(Math.max(0, Number(e.target.value) || 0))}
                        className="w-32 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-right"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Challan Note / Remarks (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Pay by 10th to avoid late fine"
                    value={genRemarks}
                    onChange={(e) => setGenRemarks(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsGenerateOpen(false)}
                    className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg cursor-pointer"
                  >
                    {busy
                      ? 'Generating...'
                      : generateMode === 'bulk'
                      ? `Generate Challans (${selectedBulkStudentCount} Students)`
                      : 'Generate Challan'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: COLLECT PAYMENT */}
      <AnimatePresence>
        {collectingChallan && (
          <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18 }}
              className="bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-md w-full p-4 sm:p-6 space-y-4 shadow-2xl my-auto"
            >
              <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Collect Student Fee Payment
                  </h3>
                  <p className="text-[11px] font-mono text-[#0A5C36] font-bold">
                    {collectingChallan.challanNumber} • {collectingChallan.studentName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCollectingChallan(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Billing Month</span>
                  <span className="font-bold text-slate-800">{collectingChallan.billingLabel}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Class &amp; ID</span>
                  <span className="font-mono font-bold text-slate-800">
                    {collectingChallan.classSection} • {collectingChallan.studentId}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Net Payable</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatPKR(collectingChallan.netPayable)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Current Balance Due</span>
                  <span className="font-mono font-black text-amber-800 tabular-nums">
                    {formatPKR(collectingChallan.balanceDue)}
                  </span>
                </div>
              </div>

              <form onSubmit={handleCollectSubmit} className="space-y-3.5">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold text-slate-700">How much are they paying? (PKR)</label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPayAmount(String(collectingChallan.balanceDue + payLateFineAdd))}
                        className="text-[11px] font-bold text-[#0A5C36] hover:underline cursor-pointer"
                      >
                        Full Balance
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayAmount('')}
                        className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={collectingChallan.balanceDue + payLateFineAdd}
                    required
                    placeholder="Enter amount paid e.g. 755"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono font-extrabold text-[#0A5C36] focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                  <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
                    <span>Remaining balance after payment:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {formatPKR(
                        Math.max(
                          0,
                          collectingChallan.balanceDue + payLateFineAdd - Math.max(0, Math.round(Number(payAmount) || 0))
                        )
                      )}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as FeePaymentMethod)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Bank Challan">Bank Challan</option>
                      <option value="Online Transfer">Online Transfer</option>
                      <option value="JazzCash / EasyPaisa">JazzCash / EasyPaisa</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Payment Date</label>
                    <input
                      type="date"
                      required
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Add Late Fine (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={payLateFineAdd}
                      onChange={(e) => setPayLateFineAdd(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ref / Bank Scroll No.
                    </label>
                    <input
                      type="text"
                      placeholder="Optional"
                      value={payRefNumber}
                      onChange={(e) => setPayRefNumber(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Remarks (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Received from father at Accounts Office"
                    value={payRemarks}
                    onChange={(e) => setPayRemarks(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setCollectingChallan(null)}
                    className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {busy ? 'Recording...' : 'Confirm Payment & Receipt'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: EDIT / WAIVE CHALLAN */}
      <AnimatePresence>
        {editingChallan && (
          <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18 }}
              className="bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-md w-full p-4 sm:p-6 space-y-4 shadow-2xl my-auto"
            >
              <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">Adjust / Waive Challan</h3>
                  <p className="text-[11px] font-mono text-[#0A5C36] font-bold">
                    {editingChallan.challanNumber} • {editingChallan.studentName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingChallan(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditChallan} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Challan Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as FeeChallanStatus)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                    >
                      <option value="Unpaid">Unpaid</option>
                      <option value="Overdue">Overdue</option>
                      <option value="Partial">Partial</option>
                      <option value="Paid">Paid</option>
                      <option value="Waived">Waived (Fee Exempt)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Due Date</label>
                    <input
                      type="date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Concession (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={editConcession}
                      onChange={(e) => setEditConcession(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Late Fine (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      value={editLateFine}
                      onChange={(e) => setEditLateFine(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Admin Remarks</label>
                  <input
                    type="text"
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    placeholder="e.g. Merit concession approved by Principal"
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setEditingChallan(null)}
                    className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg cursor-pointer"
                  >
                    {busy ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 4: CONFIRM DELETE CHALLAN */}
      <AnimatePresence>
        {deletingChallan && (
          <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="my-auto bg-white border border-rose-200 text-slate-900 rounded-2xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-bold text-sm text-slate-900">Delete Fee Challan?</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Remove challan <span className="font-mono font-bold">{deletingChallan.challanNumber}</span> for{' '}
                    <span className="font-bold">{deletingChallan.studentName}</span> and its linked payment records?
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDeletingChallan(null)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeleteChallan}
                  className="min-h-[40px] px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                >
                  {busy ? 'Deleting...' : 'Delete Challan'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 5: PRINTABLE FEE CHALLAN / PAYMENT RECEIPT */}
      <AnimatePresence>
        {printableDoc && (
          <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto print-modal-host">
            <motion.div
              id="printable-fee-document"
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.18 }}
              className="bg-white border border-slate-200 text-slate-900 rounded-2xl w-full max-w-6xl p-3.5 sm:p-6 space-y-4 shadow-2xl my-auto"
            >
              {/* Modal Close Header */}
              <div className="flex justify-between items-center border-b border-slate-200 pb-3 no-print">
                <h3 className="font-display font-bold text-base text-slate-900">
                  {printableDoc.kind === 'receipt' || printableDoc.challan.status === 'Paid'
                    ? 'Official School Fee Paid Slip (4-Copy Format)'
                    : 'Official School Fee Challan Voucher (4-Copy Format)'}
                </h3>
                <button
                  type="button"
                  onClick={() => setPrintableDoc(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {printableDoc.kind === 'challan' ? (
                <OriginalFeeChallan
                  challan={printableDoc.challan}
                  payment={printableDoc.relatedPayments[0]}
                />
              ) : (
                (() => {
                  const p = printableDoc.payment;
                  const studentRec = store.getStudentByUniqueId(p.studentId);
                  const fallbackChallan: FeeChallan = printableDoc.challan || {
                    id: p.challanId,
                    challanNumber: p.challanNumber,
                    studentId: p.studentId,
                    studentName: p.studentName,
                    guardianName: studentRec?.guardianName || 'Parent / Guardian',
                    classSection: p.classSection,
                    rollNumber: studentRec?.rollNumber || '01',
                    academicSession: studentRec?.academicSession || '2026-27',
                    billingMonth: p.billingMonth,
                    billingLabel: p.billingLabel,
                    feeHeads: [{ title: 'Fee Payment', amount: p.amountPaid }],
                    grossAmount: p.amountPaid,
                    concessionPercent: 0,
                    discountAmount: 0,
                    lateFine: 0,
                    netPayable: p.amountPaid,
                    paidAmount: p.amountPaid,
                    balanceDue: 0,
                    dueDate: p.paymentDate,
                    status: 'Paid',
                    lastPaymentDate: p.paymentDate,
                    lastReceiptNumber: p.receiptNumber,
                    lastPaymentMethod: p.paymentMethod,
                    lastPaymentReference: p.referenceNumber,
                    generatedBy: p.collectedBy,
                    generatedAt: p.createdAt,
                  };
                  return <OriginalFeeChallan challan={fallbackChallan} payment={p} />;
                })()
              )}

              <div className="flex justify-end gap-2 no-print">
                <button
                  type="button"
                  onClick={() => setPrintableDoc(null)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={triggerFeePrint}
                  className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Print / Save PDF
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 6: CLEAR PREVIOUS FEE HISTORY */}
      <AnimatePresence>
        {isClearHistoryOpen && (
          <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.16 }}
              className="bg-white border border-rose-200 text-slate-900 rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl my-auto"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Clear Previous Fee History?
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    This will permanently delete all <span className="font-bold">{challans.length}</span> fee challan(s) and{' '}
                    <span className="font-bold">{payments.length}</span> payment receipt(s) from the database. Student, exam, and attendance records will not be affected.
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={resetSchedulesOnClear}
                  onChange={(e) => setResetSchedulesOnClear(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[#0A5C36] rounded cursor-pointer"
                />
                <span>
                  <span className="font-bold text-slate-900 block">
                    Also reset old class fee schedules
                  </span>
                  Clears any legacy default schedules (e.g. 2,500 / 3,200) so every class starts clean.
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsClearHistoryOpen(false)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleClearFeeHistory}
                  className="min-h-[40px] px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg cursor-pointer"
                >
                  {busy ? 'Clearing...' : 'Yes, Clear Fee History'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
