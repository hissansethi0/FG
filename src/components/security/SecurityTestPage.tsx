import React, { useState } from 'react';
import { runSecurityTestSuite, TestResult } from '../../lib/security';
import {
  ShieldCheck, Play, CheckCircle2, XCircle, AlertTriangle, Lock, RefreshCw, Terminal
} from 'lucide-react';

export const SecurityTestPage: React.FC = () => {
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const handleRunTests = () => {
    setIsRunning(true);
    setTimeout(() => {
      const results = runSecurityTestSuite();
      setTestResults(results);
      setIsRunning(false);
    }, 600);
  };

  const passedCount = testResults.filter((r) => r.passed).length;
  const totalCount = testResults.length;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      {/* Header */}
      <div className="bg-[#0B2E22] text-white rounded-2xl p-6 sm:p-8 shadow-lg border border-[#174A38] space-y-4">
        <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-bold uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4" /> Real-Time RBAC Security &amp; Authorization Suite
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Security Scenario Test Bench
            </h1>
            <p className="text-xs text-emerald-100/80 mt-1">
              Verifies zero trust server authorization, role isolation, and privilege escalation guards.
            </p>
          </div>

          <button
            onClick={handleRunTests}
            disabled={isRunning}
            className="px-5 py-3 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-bold text-xs rounded-lg shadow-sm transition-colors flex items-center gap-2 cursor-pointer"
          >
            {isRunning ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Executing Security Tests...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-[#072B1B]" />
                Run All 6 Security Tests
              </>
            )}
          </button>
        </div>
      </div>

      {/* Summary Scorecard */}
      {totalCount > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase">Test Suite Status</span>
            <div className="text-2xl font-black text-slate-900">
              {passedCount} / {totalCount} Security Tests Passed
            </div>
          </div>

          <div className={`px-4 py-2 rounded-xl text-xs font-bold ${
            passedCount === totalCount ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
          }`}>
            {passedCount === totalCount ? 'SYSTEM FULLY SECURE' : 'SECURITY DEFECTS FOUND'}
          </div>
        </div>
      )}

      {/* Test Results Cards Grid */}
      <div className="space-y-4">
        {testResults.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4 shadow-sm">
            <ShieldCheck className="w-12 h-12 text-slate-400 mx-auto" />
            <h3 className="font-bold text-slate-900 text-base">Ready to Run RBAC Security Verification</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Click the "Run All 6 Security Tests" button above to evaluate role restrictions, payload tampering, and unauthorized data access.
            </p>
          </div>
        ) : (
          testResults.map((res) => (
            <div
              key={res.scenarioId}
              className={`bg-white border rounded-2xl p-5 shadow-sm space-y-3 transition-all ${
                res.passed ? 'border-emerald-200 hover:border-emerald-300' : 'border-rose-200 bg-rose-50/30'
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <span className="font-mono text-[11px] font-bold text-slate-400 uppercase">
                    Scenario #{res.scenarioId}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">{res.title}</h3>
                </div>

                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  res.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  {res.passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  {res.passed ? 'PASSED (BLOCKED)' : 'FAILED (SECURITY BREACH)'}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{res.description}</p>

              {/* Execution Details Terminal */}
              <div className="bg-slate-950 text-slate-200 p-3.5 rounded-xl text-[11px] font-mono space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 border-b border-slate-800 pb-1.5 mb-1.5">
                  <Terminal className="w-3.5 h-3.5" /> Security Guard Log Output:
                </div>
                <div className="text-amber-400 font-semibold">{res.resultMessage}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
