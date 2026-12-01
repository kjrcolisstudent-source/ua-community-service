import React, { useRef, useState, useEffect } from 'react';
import { Pen, RotateCcw, Check, Sparkles } from 'lucide-react';

export function SignaturePad({ 
  label = 'Digital Signature', 
  title = 'Authorized Signatory', 
  defaultName = '', 
  name, 
  onNameChange, 
  value, 
  onChange 
}) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Scale for high-DPI displays
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.strokeStyle = '#0B2545';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // If an existing signature dataURL was provided, render it onto canvas
    if (value && value.startsWith('data:image/')) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, rect.width, rect.height);
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
        setHasSignature(true);
      };
      img.src = value;
    } else {
      ctx.clearRect(0, 0, rect.width, rect.height);
      setHasSignature(false);
    }
  }, [value]);

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const startDrawing = (e) => {
    e.preventDefault();
    const { x, y } = getCoordinates(e);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const { x, y } = getCoordinates(e);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      onChange(dataUrl);
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    setHasSignature(false);
    onChange('');
  };

  // Generate an elegant SVG-like signature preset if needed
  const handleGenerateScriptSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    ctx.font = 'italic 24px "Brush Script MT", "Caveat", "Segoe Script", cursive';
    ctx.fillStyle = '#0B2545';
    ctx.fillText(name || defaultName || 'Signatory', 25, 45);

    // Decorative underline loop
    ctx.beginPath();
    ctx.moveTo(20, 52);
    ctx.bezierCurveTo(80, 58, 140, 48, 200, 54);
    ctx.strokeStyle = '#0B2545';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    setHasSignature(true);
    onChange(canvas.toDataURL('image/png'));
  };

  return (
    <div className="bg-slate-50/80 rounded-2xl border border-slate-200 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Pen className="w-3.5 h-3.5 text-ua-blue" />
            <span>{label}</span>
          </span>
          <p className="text-[11px] text-slate-500">{title}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleGenerateScriptSignature}
            className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition flex items-center gap-1"
            title="Auto-draw cursive signature"
          >
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>Auto-Sign</span>
          </button>
          
          {hasSignature && (
            <button
              type="button"
              onClick={handleClear}
              className="text-[11px] font-semibold text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-2 py-1 rounded-lg transition flex items-center gap-1"
              title="Clear signature"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Name Input */}
      <div>
        <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
          Printed Full Name & Title
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder={defaultName}
          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-ua-navy transition"
        />
      </div>

      {/* Drawing Canvas */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="w-full h-24 bg-white border-2 border-dashed border-slate-300 rounded-xl cursor-crosshair touch-none shadow-inner"
        />
        {!hasSignature && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-300 text-xs italic">
            Draw digital signature here with mouse or stylus
          </div>
        )}
      </div>

      {hasSignature && (
        <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
          <Check className="w-3.5 h-3.5 text-emerald-600" />
          <span>Signature Captured & Ready for Certificate Embed</span>
        </div>
      )}
    </div>
  );
}
