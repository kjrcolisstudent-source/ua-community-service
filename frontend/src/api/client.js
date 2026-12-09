const API_BASE = '/api';

/**
 * Enhanced fetch wrapper with automatic JWT authorization header and error handling
 */
export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('ua_auth_token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  // Handle file downloads (PDF, CSV, Images)
  const contentType = response.headers.get('content-type') || '';
  if (
    contentType.includes('application/pdf') ||
    contentType.includes('text/csv') ||
    contentType.startsWith('image/')
  ) {
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'File download request failed');
    }
    return response.blob();
  }

  // Parse JSON response
  let data = null;
  try {
    data = await response.json();
  } catch (err) {
    // Non-JSON or empty response
  }

  if (!response.ok) {
    const errorMsg = data?.error || data?.message || `Request failed with status ${response.status}`;
    if (response.status === 401 && !endpoint.includes('/login') && !endpoint.includes('/register')) {
      // Clear token on 401
      localStorage.removeItem('ua_auth_token');
      localStorage.removeItem('ua_auth_user');
      window.dispatchEvent(new Event('ua-auth-expired'));
    }
    throw new Error(errorMsg);
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  loginWithGoogle: (credential) => apiRequest('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  getGoogleConfig: () => apiRequest('/auth/google-config'),
  register: (data) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => apiRequest('/auth/me'),
  updateProfile: (profile) => apiRequest('/auth/profile', { method: 'PUT', body: JSON.stringify(profile) }),
  changePassword: (data) => apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify(data) }),
  getMasterData: () => apiRequest('/auth/master-data'),

  // Activities
  getActivities: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/activities${query ? `?${query}` : ''}`);
  },
  getActivityById: (id) => apiRequest(`/activities/${id}`),
  createActivity: (data) => apiRequest('/activities', { method: 'POST', body: JSON.stringify(data) }),
  updateActivity: (id, data) => apiRequest(`/activities/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteActivity: (id) => apiRequest(`/activities/${id}`, { method: 'DELETE' }),
  downloadDefaultParentConsentBlob: (preview = false) =>
    apiRequest(`/activities/default-parent-consent${preview ? '?preview=1' : ''}`),
  downloadActivityParentConsentBlob: (activityId, preview = false) =>
    apiRequest(`/activities/${activityId}/parent-consent${preview ? '?preview=1' : ''}`),

  // Applications
  applyForActivity: (data) => apiRequest('/applications', { method: 'POST', body: JSON.stringify(data) }),
  getMyApplications: () => apiRequest('/applications/my'),
  getActivityApplications: (activityId) => apiRequest(`/applications/activity/${activityId}`),
  reviewApplication: (id, data) => apiRequest(`/applications/${id}/review`, { method: 'PUT', body: JSON.stringify(data) }),
  assignTask: (id, task_description) => apiRequest(`/applications/${id}/assign-task`, { method: 'PUT', body: JSON.stringify({ task_description }) }),
  uploadApplicationParentConsent: (id, data) =>
    apiRequest(`/applications/${id}/parent-consent`, { method: 'PUT', body: JSON.stringify(data) }),
  downloadApplicationParentConsentBlob: (id, download = false) =>
    apiRequest(`/applications/${id}/parent-consent${download ? '?download=1' : ''}`),
  withdrawApplication: (id) => apiRequest(`/applications/${id}`, { method: 'DELETE' }),

  // Attendance & QR
  getAttendanceQR: (activityId) => apiRequest(`/attendance/qr/${activityId}`),
  scanQR: (scanData) => apiRequest('/attendance/scan', { method: 'POST', body: JSON.stringify({ scanData }) }),
  manualVerifyAttendance: (data) => apiRequest('/attendance/manual-verify', { method: 'POST', body: JSON.stringify(data) }),
  getActivityAttendance: (activityId) => apiRequest(`/attendance/activity/${activityId}`),
  getMyAttendanceHistory: () => apiRequest('/attendance/my-history'),

  // Evaluations
  submitEvaluation: (data) => apiRequest('/evaluations', { method: 'POST', body: JSON.stringify(data) }),
  getMyEvaluationSummary: () => apiRequest('/evaluations/my-summary'),
  getEvaluationRecord: (studentId, activityId) => apiRequest(`/evaluations/record/${studentId}/${activityId}`),
  getOutreachEvaluationActivities: () => apiRequest('/evaluations/outreach/activities'),
  getMyOutreachEvaluation: (activityId) => apiRequest(`/evaluations/outreach/my/${activityId}`),
  submitOutreachEvaluation: (data) => apiRequest('/evaluations/outreach', { method: 'POST', body: JSON.stringify(data) }),
  getOutreachEvaluationSummary: (activityId) => apiRequest(`/evaluations/outreach/summary/${activityId}`),
  downloadOutreachEvaluationPdfBlob: (evalId) => apiRequest(`/evaluations/outreach/${evalId}/pdf`),

  // Certificates
  issueCertificate: (data) => apiRequest('/certificates/issue', { method: 'POST', body: JSON.stringify(data) }),
  getMyCertificates: () => apiRequest('/certificates/my'),
  verifyCertificatePublic: (certId) => apiRequest(`/certificates/verify/${certId}`),
  downloadCertificateBlob: (certId) => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin?.startsWith('http')
        ? `?origin=${encodeURIComponent(window.location.origin)}`
        : '';
    return apiRequest(`/certificates/download/${certId}${origin}`);
  },
  getCertificateTemplate: (activityId) => apiRequest(`/certificates/template/${activityId}`),
  updateCertificateTemplate: (activityId, data) =>
    apiRequest(`/certificates/template/${activityId}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Admin & Reports
  getAdminMetrics: () => apiRequest('/admin/metrics'),
  getUsersList: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/admin/users${query ? `?${query}` : ''}`);
  },
  updateUserStatus: (id, status) => apiRequest(`/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  createStaffUser: (data) => apiRequest('/admin/create-staff', { method: 'POST', body: JSON.stringify(data) }),
  getAuditLogs: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/admin/audit-logs${query ? `?${query}` : ''}`);
  },
  getSecurityInfo: () => apiRequest('/admin/security-info'),
  exportCsvRecords: () => apiRequest('/admin/export/csv')
};
