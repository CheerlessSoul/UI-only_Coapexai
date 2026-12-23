"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, CheckCircle2, Loader2, RefreshCw, Upload, X, AlertCircle } from "lucide-react";

function compressImageToDataUrl(source, maxWidth = 480, quality = 0.72) {
  const srcW = source.videoWidth || source.naturalWidth || source.width || 640;
  const srcH = source.videoHeight || source.naturalHeight || source.height || 480;
  const scale = Math.min(1, maxWidth / Math.max(srcW, 1));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (source.videoWidth) {
    // Mirror live selfie horizontally so it matches preview
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", quality);
}

export default function SelfieAttendanceModal({ open, onClose, onConfirm, submitting = false, empName = "Admin" }) {
  const [mounted, setMounted] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [starting, setStarting] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const startCamera = async () => {
    stopCamera();
    setCameraError("");
    setStarting(true);
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error("Live camera is not supported in this browser. Use the Upload / Take Photo button below.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      setCameraError(
        err?.message?.includes("not supported")
          ? err.message
          : "Camera permission denied or unavailable. Please allow camera access or use Take Photo below."
      );
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setCapturedUrl("");
      setCameraError("");
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    startCamera();
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleCapture = () => {
    if (!videoRef.current || videoRef.current.readyState < 2) {
      setCameraError("Camera is still loading. Please wait a second and try again.");
      return;
    }
    const dataUrl = compressImageToDataUrl(videoRef.current, 480, 0.72);
    setCapturedUrl(dataUrl);
    stopCamera();
  };

  const handleRetake = () => {
    setCapturedUrl("");
    startCamera();
  };

  const handleFileFallback = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const dataUrl = compressImageToDataUrl(img, 480, 0.72);
        setCapturedUrl(dataUrl);
        setCameraError("");
        stopCamera();
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Take attendance selfie"
    >
      <div
        className="fixed inset-0 bg-[#071430]/60 backdrop-blur-sm"
        onClick={() => !submitting && onClose()}
      />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#DCE8FF] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#DCE8FF] bg-gradient-to-r from-white to-[#EEF4FF] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0156FF] text-white">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#071430] font-heading leading-tight">
                Attendance Selfie Required
              </h2>
              <p className="text-[11px] text-slate-500">
                Take a live selfie to mark {empName} Present
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close selfie modal"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Camera / Captured Preview */}
        <div className="p-5 space-y-4">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#DCE8FF] bg-slate-950 flex items-center justify-center">
            {capturedUrl ? (
              <img
                src={capturedUrl}
                alt="Captured attendance selfie"
                className="h-full w-full object-cover"
              />
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover -scale-x-100"
                />
                {starting && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 text-white">
                    <Loader2 className="h-6 w-6 animate-spin text-[#0156FF]" />
                    <span className="text-xs font-medium">Starting front camera...</span>
                  </div>
                )}
              </>
            )}
          </div>

          {cameraError && !capturedUrl && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Action Buttons */}
          {!capturedUrl ? (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleCapture}
                disabled={starting || Boolean(cameraError)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0156FF] px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#0038B8] disabled:opacity-50 cursor-pointer"
              >
                <Camera className="h-4 w-4" />
                <span>Capture Selfie</span>
              </button>

              <label className="flex items-center justify-center gap-2 rounded-xl border border-[#DCE8FF] bg-[#EEF4FF] px-4 py-3 text-xs font-bold text-[#0156FF] hover:bg-[#DCE8FF] cursor-pointer">
                <Upload className="h-4 w-4" />
                <span>Take Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handleFileFallback}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleRetake}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Retake</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => onConfirm(capturedUrl)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Marking Present...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirm & Mark Present</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
