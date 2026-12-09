import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../api/client';
import { extractCertificateIdFromQR } from '../../utils/qrParsers';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { 
  ScanLine, 
  Camera, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  RefreshCw, 
  Clock, 
  User, 
  Calendar, 
  MapPin, 
  Zap,
  Play,
  Square,
  Upload
} from 'lucide-react';

export function QRScannerPage() {
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [processing, setProcessing] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [recentScans, setRecentScans] = useState([]);
  const html5QrCodeRef = useRef(null);
  const processingRef = useRef(false);
  const lastScanRef = useRef({ text: '', time: 0 });
  const fileInputRef = useRef(null);

  // Initialize or stop camera scanner
  const startCamera = async () => {
    setCameraError('');
    setIsScanning(true);

    try {
      if (!html5QrCodeRef.current) {
        html5QrCodeRef.current = new Html5Qrcode("qr-reader", {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false
        });
      }

      const qrCodeSuccessCallback = (decodedText) => {
        handleProcessScan(decodedText, true);
      };

      const config = {
        fps: 10,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const size = Math.max(180, Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.78));
          return { width: size, height: size };
        }
      };

      try {
        await html5QrCodeRef.current.start(
          { facingMode: "environment" },
          config,
          qrCodeSuccessCallback,
          () => {}
        );
      } catch (envErr) {
        // Fallback for laptop/desktop webcams where facingMode: environment fails
        const cameras = await Html5Qrcode.getCameras();
        if (cameras && cameras.length > 0) {
          await html5QrCodeRef.current.start(
            cameras[0].id,
            config,
            qrCodeSuccessCallback,
            () => {}
          );
        } else {
          await html5QrCodeRef.current.start(
            { facingMode: "user" },
            config,
            qrCodeSuccessCallback,
            () => {}
          );
        }
      }
    } catch (err) {
      console.warn('Camera start error:', err);
      setCameraError('Camera access unavailable or permission denied. You can upload a QR image or use Manual Token Entry below.');
      setIsScanning(false);
    }
  };

  const stopCamera = async () => {
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      try {
        await html5QrCodeRef.current.stop();
      } catch (e) {
        console.error(e);
      }
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch(console.error);
      }
    };
  }, []);

  const handleProcessScan = async (codeString, fromCamera = false) => {
    if (!codeString || processingRef.current) return;

    // Prevent rapid duplicate frame reads from overwriting the verified result
    if (
      fromCamera &&
      lastScanRef.current.text === codeString &&
      Date.now() - lastScanRef.current.time < 4000
    ) {
      return;
    }

    processingRef.current = true;
    lastScanRef.current = { text: codeString, time: Date.now() };
    setProcessing(true);
    setScanResult(null);

    try {
      const certId = extractCertificateIdFromQR(codeString);
      if (certId) {
        const certInfo = await api.verifyCertificatePublic(certId);
        setScanResult({
          success: true,
          isCertificateVerification: true,
          message: `Certificate ${certInfo.certificateId} is AUTHENTIC & VERIFIED.`,
          verifiedCert: certInfo
        });
        return;
      }

      const res = await api.scanQR(codeString);
      setScanResult(res);

      if (res.success && res.verifiedData) {
        setRecentScans(prev => [res.verifiedData, ...prev.slice(0, 9)]);
      }
    } catch (err) {
      setScanResult({
        success: false,
        error: err.message || 'Verification Failed: Unrecognized or invalid QR code.'
      });
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualCode.trim()) {
      handleProcessScan(manualCode.trim(), false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      if (isScanning) {
        await stopCamera();
      }
      setCameraError('');
      const fileScanner = new Html5Qrcode("qr-file-reader", {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false
      });
      const decodedText = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      await handleProcessScan(decodedText, false);
    } catch (err) {
      setScanResult({
        success: false,
        error: 'Could not detect a valid QR code in that image. Try cropping closer to the QR code or pasting the UA-TKN code below.'
      });
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ScanLine className="w-6 h-6 text-ua-blue" />
            <h1 className="text-xl font-bold text-slate-900">QR Code Attendance Verification Suite</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time optical camera scanner with AES-256-GCM message authentication tag verification and duplicate prevention.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl border border-slate-200 transition flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Scan QR Image</span>
          </button>

          {!isScanning ? (
            <button
              onClick={startCamera}
              className="px-4 py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start Camera Scanner</span>
            </button>
          ) : (
            <button
              onClick={stopCamera}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop Camera</span>
            </button>
          )}
        </div>
      </div>

      <div id="qr-file-reader" className="hidden" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Camera Viewport & Manual Fallback */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Camera Viewport Container */}
          <div className="bg-slate-900 rounded-3xl p-4 shadow-xl text-white relative overflow-hidden min-h-[340px] flex flex-col items-center justify-center">
            
            <div id="qr-reader" className="w-full max-w-sm rounded-2xl overflow-hidden" />

            {!isScanning && (
              <div className="text-center p-6 space-y-3">
                <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mx-auto text-amber-300">
                  <Camera className="w-8 h-8" />
                </div>
                <h3 className="font-bold text-sm text-white">Camera Scanner Standby</h3>
                <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
                  Click "Start Camera Scanner" to scan volunteer attendance QR codes live using your device's camera.
                </p>
                <button
                  onClick={startCamera}
                  className="px-4 py-2 bg-ua-gold hover:bg-amber-400 text-ua-blue font-bold text-xs rounded-xl shadow transition"
                >
                  Activate Camera
                </button>
              </div>
            )}

            {cameraError && (
              <div className="mt-3 p-3 bg-red-950/80 border border-red-500/50 rounded-xl text-xs text-red-200 text-center max-w-sm">
                {cameraError}
              </div>
            )}
          </div>

          {/* Fallback Manual Code Bar */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500" />
                <span>Manual Token / Encrypted Payload Entry</span>
              </span>
            </div>

            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Paste encrypted payload JSON or raw pass token ID..."
                className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              />
              <button
                type="submit"
                disabled={processing || !manualCode.trim()}
                className="px-4 py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition disabled:opacity-50"
              >
                {processing ? 'Verifying...' : 'Verify Pass'}
              </button>
            </form>
          </div>

        </div>

        {/* Right Column: Scan Result Card & Recent Scans */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Live Result Display */}
          {processing ? (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-700">Validating Cryptographic Nonce & Registration...</p>
            </div>
          ) : scanResult ? (
            <div className={`rounded-2xl border p-5 shadow-sm space-y-4 animate-in zoom-in-95 duration-150 ${
              scanResult.success 
                ? 'bg-emerald-50/70 border-emerald-300' 
                : scanResult.isDuplicate 
                ? 'bg-amber-50/70 border-amber-300' 
                : 'bg-red-50/70 border-red-300'
            }`}>
              
              {/* Status Header */}
              <div className="flex items-start space-x-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                  scanResult.success 
                    ? 'bg-emerald-600 text-white' 
                    : scanResult.isDuplicate 
                    ? 'bg-amber-500 text-white' 
                    : 'bg-red-600 text-white'
                }`}>
                  {scanResult.success && <CheckCircle2 className="w-6 h-6" />}
                  {scanResult.isDuplicate && <AlertTriangle className="w-6 h-6" />}
                  {!scanResult.success && !scanResult.isDuplicate && <XCircle className="w-6 h-6" />}
                </div>

                <div>
                  <h3 className={`font-black text-sm uppercase tracking-wide ${
                    scanResult.success ? 'text-emerald-950' : scanResult.isDuplicate ? 'text-amber-950' : 'text-red-950'
                  }`}>
                    {scanResult.isCertificateVerification
                      ? 'Certificate Authenticity Verified'
                      : scanResult.success
                      ? 'Attendance Verified'
                      : scanResult.isDuplicate
                      ? 'Duplicate Attendance Warning'
                      : 'Verification Rejected'}
                  </h3>
                  <p className={`text-xs mt-0.5 ${
                    scanResult.success ? 'text-emerald-800' : scanResult.isDuplicate ? 'text-amber-800' : 'text-red-800'
                  }`}>
                    {scanResult.message || scanResult.error}
                  </p>
                </div>
              </div>

              {/* Verified Certificate Details Breakdown */}
              {scanResult.isCertificateVerification && scanResult.verifiedCert && (
                <div className="bg-white rounded-xl p-4 border border-emerald-200/80 divide-y divide-slate-100 text-xs shadow-sm">
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Certificate ID:</span>
                    <span className="font-mono font-bold text-blue-900">{scanResult.verifiedCert.certificateId}</span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Awarded Volunteer:</span>
                    <span className="font-bold text-slate-900">{scanResult.verifiedCert.studentName}</span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Activity:</span>
                    <span className="font-bold text-slate-900 text-right max-w-[200px]">{scanResult.verifiedCert.activityName}</span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Verified Hours:</span>
                    <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {scanResult.verifiedCert.hoursRendered} Hours
                    </span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Issued Date:</span>
                    <span className="font-mono text-slate-700 text-[11px]">{scanResult.verifiedCert.issueDate}</span>
                  </div>
                </div>
              )}

              {/* Verified Volunteer Details Breakdown */}
              {scanResult.verifiedData && (
                <div className="bg-white rounded-xl p-4 border border-emerald-200/80 divide-y divide-slate-100 text-xs shadow-sm">
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Volunteer Name:</span>
                    <span className="font-bold text-slate-900">{scanResult.verifiedData.studentName}</span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Student ID:</span>
                    <span className="font-mono font-bold text-blue-900">{scanResult.verifiedData.studentId}</span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Course & Section:</span>
                    <span className="font-semibold text-slate-700">{scanResult.verifiedData.courseSection}</span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Event Activity:</span>
                    <span className="font-bold text-slate-900 text-right max-w-[200px]">{scanResult.verifiedData.activityName}</span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Assigned Duty:</span>
                    <span className="font-semibold text-ua-navy bg-blue-50 px-2 py-0.5 rounded text-[11px]">
                      {scanResult.verifiedData.assignedTask}
                    </span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Verified Hours:</span>
                    <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      +{scanResult.verifiedData.verifiedHours} Hours
                    </span>
                  </div>
                  <div className="py-1.5 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Check-in Timestamp:</span>
                    <span className="font-mono text-slate-700 text-[11px]">{scanResult.verifiedData.checkInTime}</span>
                  </div>
                </div>
              )}

              {/* Duplicate Scan Context */}
              {scanResult.isDuplicate && scanResult.attendance && (
                <div className="bg-white rounded-xl p-4 border border-amber-200 divide-y divide-slate-100 text-xs shadow-sm">
                  <div className="py-1 flex justify-between">
                    <span className="text-slate-500">Student:</span>
                    <span className="font-bold text-slate-800">{scanResult.student?.full_name || 'Student Volunteer'}</span>
                  </div>
                  <div className="py-1 flex justify-between">
                    <span className="text-slate-500">Already Recorded At:</span>
                    <span className="font-mono text-amber-900 font-semibold">{scanResult.attendance.check_in_time}</span>
                  </div>
                  <div className="py-1 flex justify-between">
                    <span className="text-slate-500">Service Hours:</span>
                    <span className="font-bold text-emerald-700">+{scanResult.attendance.verified_hours} hrs</span>
                  </div>
                </div>
              )}

              {/* Cryptographic Badge */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span className="flex items-center gap-1 font-semibold text-emerald-800">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>AES-256-GCM Nonce Verified</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">Atomic WAL Check</span>
              </div>

            </div>
          ) : (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm text-center space-y-2 text-slate-400">
              <ScanLine className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-xs font-semibold text-slate-600">Ready to Scan Volunteer Passes</p>
              <p className="text-[11px]">Scan an approved volunteer QR pass with your camera or enter the pass payload above to record verified attendance.</p>
            </div>
          )}

          {/* Session Scan Log */}
          {recentScans.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
              <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                Scanned in this Session ({recentScans.length})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {recentScans.map((s, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{s.studentName}</div>
                      <div className="text-[10px] text-slate-400">{s.activityName?.split(':')[0]} • {s.checkInTime?.split(' ')[1]}</div>
                    </div>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] border border-emerald-200">
                      +{s.verifiedHours}h
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
