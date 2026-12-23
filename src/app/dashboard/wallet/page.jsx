"use client";

import React from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import {
  Coins,
  ArrowUpRight,
  CheckCircle2,
  RefreshCw
} from "lucide-react";

export default function WalletDetailPage() {
  const { student, coins, transactions, walletLoading, refreshWallet } = useStudentAuth();

  return (
    <StudentLayout>
      {/* Page Headline with Theme Accent */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              <Coins className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              CoCoins Balance
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 font-heading">
            My CoCoins Wallet
          </h1>
        </div>

        {/* Balance Card */}
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 px-6 py-4 text-white shadow-md">
            <div className="flex items-center justify-between gap-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Current Balance</p>
              <button
                onClick={() => student?.uid && refreshWallet(student.uid, student.parentKey || null)}
                disabled={walletLoading}
                title="Sync balance from server"
                className="text-slate-400 hover:text-white transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${walletLoading ? "animate-spin text-amber-400" : ""}`} />
              </button>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Coins className="h-6 w-6 text-amber-400" />
              <span className="text-3xl font-bold font-heading">{coins ?? 0}</span>
              <span className="text-xs font-semibold text-amber-400">CoCoins</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: How to Earn + Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Transaction History */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 font-heading">
                Recent Coin Activity
              </h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                {transactions?.length || 0} Records
              </span>
            </div>
            <span className="text-xs font-medium text-slate-400">Personalized Live Ledger</span>
          </div>

          {!transactions || transactions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              <Coins className="mx-auto h-8 w-8 text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600">No CoCoins earned yet.</p>
              <p className="mt-1 text-[11px]">
                Complete your daily homework tasks on the Homework page to earn CoCoins!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
              {transactions.map((t, idx) => (
                <div key={t.id || idx} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0 bg-emerald-50 text-emerald-700 border border-emerald-100">
                      <ArrowUpRight className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{t.title}</p>
                      <p className="text-[11px] text-slate-400">{t.date}</p>
                    </div>
                  </div>

                  <span className="text-xs font-bold font-mono text-emerald-700">
                    {t.amount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Earning Rule */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900 font-heading">
            How to Earn CoCoins
          </h2>

          <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/50 p-3 text-xs">
            <CheckCircle2 className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">Complete Homework (+1 CoCoin)</p>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Mark your assigned subject homework as done on the Homework page to earn CoCoins.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
            Keep collecting your CoCoins! Rewards you can get with CoCoins will be announced later.
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
