"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useAuth } from "@/lib/authContext";
import PortalSwitcherModal from "@/components/shared/PortalSwitcherModal";
import { BookOpenCheck, Building2, ArrowRight, Lock, User, AlertCircle } from "lucide-react";

export default function TeacherPrincipalLoginPage() {
  const [selectedRole, setSelectedRole] = useState("teacher"); // "teacher" | "principal"
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { loginMentor } = useAuth();

  const isPrincipal = selectedRole === "principal";

  const handleRoleSwitch = (nextRole) => {
    setSelectedRole(nextRole);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!identifier.trim()) {
      setError(
        isPrincipal
          ? "Please enter your Principal ID or Email."
          : "Please enter your Teacher ID or Email."
      );
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    const cleanId = identifier.trim().toLowerCase();
    if (
      !cleanId.includes("@") &&
      (cleanId.startsWith("stu") ||
        /^st\d/.test(cleanId) ||
        cleanId.startsWith("kds") ||
        /^[a-z]{4}\d{5,}$/.test(cleanId))
    ) {
      setError(
        "It looks like you entered a Student ID. Click 'Not your dashboard?' below to open the Student Portal."
      );
      return;
    }

    setSubmitting(true);
    try {
      await loginMentor(identifier, password);
    } catch (err) {
      console.error(err);
      setError(err.message || "Invalid credentials. Please verify and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F6F9FF] px-4 py-8 overflow-hidden">
      <img
        src="/brand/bg-illustration.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 h-full w-full object-cover opacity-[0.04]"
      />

      {/* Brand Header */}
      <div className="relative z-10 mb-6 flex flex-col items-center text-center">
        <div className="relative mb-2 h-14 w-56">
          <Image
            src="/brand/coapexai_wordmark_electric_blue.svg"
            alt="CoApexAI"
            fill
            className="object-contain"
            priority
          />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {isPrincipal ? "CoApexAI Principal Console" : "CoApexAI Teacher Workspace"}
        </p>
      </div>

      {/* Main Authentication Card */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#DCE8FF] bg-white p-6 sm:p-7 shadow-sm">
        {/* Starting Role Selector Buttons */}
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-[#DCE8FF] bg-[#F4F8FF] p-1.5">
          <button
            type="button"
            onClick={() => handleRoleSwitch("teacher")}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
              !isPrincipal
                ? "bg-[#0156FF] text-white shadow-sm"
                : "text-slate-600 hover:bg-white/80 hover:text-[#0156FF]"
            }`}
          >
            <BookOpenCheck className="h-4 w-4 shrink-0" />
            <span>Teacher</span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleSwitch("principal")}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
              isPrincipal
                ? "bg-[#0156FF] text-white shadow-sm"
                : "text-slate-600 hover:bg-white/80 hover:text-[#0156FF]"
            }`}
          >
            <Building2 className="h-4 w-4 shrink-0" />
            <span>Principal</span>
          </button>
        </div>

        {/* Header Info */}
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0156FF] border border-[#DCE8FF]">
            {isPrincipal ? (
              <Building2 className="h-5 w-5" />
            ) : (
              <BookOpenCheck className="h-5 w-5" />
            )}
          </div>
          <h1 className="text-base font-bold text-[#071430] font-heading">
            {isPrincipal ? "Principal Sign In" : "Teacher Sign In"}
          </h1>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
            <span className="flex-1">{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              {isPrincipal ? "Principal ID or Email Address" : "Teacher ID or Email Address"}
            </label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={
                  isPrincipal
                    ? "e.g. principal@school.edu or Principal ID"
                    : "e.g. TCH-101 or teacher email"
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition-colors focus:border-[#0156FF] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0156FF]"
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition-colors focus:border-[#0156FF] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0156FF]"
                autoComplete="current-password"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0156FF] py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#0038B8] active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>{isPrincipal ? "Sign In as Principal" : "Sign In as Teacher"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>

        {/* Switch Dashboard Popup Trigger */}
        <PortalSwitcherModal currentPortal="teacher" />
      </div>

      {/* Footer Meta */}
      <div className="relative z-10 mt-6 text-center text-xs text-slate-400">
        &copy; {new Date().getFullYear()} CoApexAI Technologies. School ERP Portal.
      </div>
    </div>
  );
}
