import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { 
  ShieldCheck, 
  Lock, 
  KeyRound, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  Search, 
  FileText,
  Activity,
  Server
} from 'lucide-react';

export function SecurityCenter() {
  const [securityInfo, setSecurityInfo] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [sec, logs] = await Promise.all([
        api.getSecurityInfo(),
        api.getAuditLogs({
          category: categoryFilter,
          severity: severityFilter
        })
      ]);
      setSecurityInfo(sec);
      setAuditLogs(logs);
    } catch (err) {
      console.error('Failed to load security center:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [categoryFilter, severityFilter]);

  const filteredLogs = auditLogs.filter(log => 
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.user_email && log.user_email.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (log.details && log.details.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Lock className="w-6 h-6 text-ua-blue" />
            <h1 className="text-xl font-bold text-slate-900">Security & Cryptography Operations Center</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            AES-256-GCM cipher suite telemetry, Galois tag integrity checks, and real-time security audit trails.
          </p>
        </div>

        <button
          onClick={loadData}
          className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* Cryptographic Architecture Telemetry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Card 1: AES-256-GCM Suite */}
        <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-ua-blue text-white rounded-2xl p-6 shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-emerald-400/20 text-emerald-300 rounded-xl">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded border border-emerald-400/30">
              HARDWARE ACCELERATED
            </span>
          </div>

          <div>
            <h3 className="font-mono font-black text-lg text-white">AES-256-GCM</h3>
            <p className="text-xs text-blue-200 mt-1">
              Galois/Counter Mode authenticated encryption protecting student contact numbers and QR payloads.
            </p>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-1.5 text-[11px] text-blue-100">
            <div className="flex justify-between">
              <span className="text-blue-300">Key Length:</span>
              <span className="font-mono font-bold text-white">256 bits (32 bytes)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-300">Fresh Nonce:</span>
              <span className="font-mono font-bold text-white">96 bits (12 bytes)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-300">Auth Tag:</span>
              <span className="font-mono font-bold text-white">128 bits (16 bytes)</span>
            </div>
          </div>
        </div>

        {/* Card 2: QR Token Lifecycle Telemetry */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Activity className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-400 uppercase">Token Telemetry</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center py-2">
            <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-100">
              <div className="text-xl font-black text-emerald-700">
                {securityInfo?.tokenTelemetry?.activeTokens || 0}
              </div>
              <div className="text-[10px] text-emerald-800 font-semibold uppercase">Active</div>
            </div>

            <div className="p-2 bg-blue-50 rounded-xl border border-blue-100">
              <div className="text-xl font-black text-blue-700">
                {securityInfo?.tokenTelemetry?.usedTokens || 0}
              </div>
              <div className="text-[10px] text-blue-800 font-semibold uppercase">Used</div>
            </div>

            <div className="p-2 bg-slate-100 rounded-xl border border-slate-200">
              <div className="text-xl font-black text-slate-600">
                {securityInfo?.tokenTelemetry?.revokedTokens || 0}
              </div>
              <div className="text-[10px] text-slate-500 font-semibold uppercase">Revoked</div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 italic">
            Tokens auto-rotate every 24 hours or immediately upon attendance check-in scan.
          </div>
        </div>

        {/* Card 3: Key Security & Session Integrity */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <KeyRound className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              ACTIVE
            </span>
          </div>

          <div>
            <h4 className="font-bold text-sm text-slate-900">Cryptographic Key Storage</h4>
            <p className="text-xs text-slate-500 mt-1">
              Encryption keys are strictly isolated in Node.js server memory and never broadcast to client devices.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Authentication:</span>
              <strong className="text-slate-800">HMAC-SHA256 JWT</strong>
            </div>
            <div className="flex justify-between">
              <span>Database Engine:</span>
              <strong className="text-slate-800">SQLite (WAL Transaction Safe)</strong>
            </div>
          </div>
        </div>

      </div>

      {/* Security Audit Logs Viewer */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        
        {/* Controls */}
        <div className="p-4 sm:p-5 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="relative sm:col-span-6">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search audit trail by event action, email, or details..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
            >
              <option value="">All Categories</option>
              <option value="AUTH">AUTH (Logins & Sessions)</option>
              <option value="SECURITY">SECURITY (Tamper Alerts)</option>
              <option value="ATTENDANCE">ATTENDANCE (QR Scans)</option>
              <option value="APPLICATION">APPLICATION (Workflows)</option>
              <option value="ADMIN">ADMIN (Privileged Ops)</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
            >
              <option value="">All Severities</option>
              <option value="INFO">INFO (Normal Operations)</option>
              <option value="WARNING">WARNING (Suspicious / Failed)</option>
              <option value="CRITICAL">CRITICAL (Security Exceptions)</option>
            </select>
          </div>
        </div>

        {/* Audit Log Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Event Action</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Details / Payload</th>
                <th className="py-3 px-4 text-right">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                    {log.created_at}
                  </td>

                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded font-extrabold text-[10px] ${
                      log.severity === 'CRITICAL'
                        ? 'bg-red-100 text-red-900 border border-red-300'
                        : log.severity === 'WARNING'
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}>
                      {log.severity}
                    </span>
                  </td>

                  <td className="py-3 px-4 font-bold text-slate-900">
                    {log.action}
                  </td>

                  <td className="py-3 px-4 text-slate-600 font-sans">
                    <div>{log.user_email || 'anonymous'}</div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">{log.user_role}</div>
                  </td>

                  <td className="py-3 px-4 text-slate-600 max-w-xs truncate font-sans text-xs">
                    {log.details}
                  </td>

                  <td className="py-3 px-4 text-right text-slate-400 font-mono">
                    {log.ip_address}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
}
