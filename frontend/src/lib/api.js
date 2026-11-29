const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Checks if a JWT token is expired by parsing its payload
 */
export function isTokenExpired(token) {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1]));
    if (!payload.exp) return false;
    // Check if expired (with a 5-second buffer)
    return payload.exp * 1000 < Date.now() + 5000;
  } catch {
    return true;
  }
}

function handleSessionExpired() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('sahara_access_token');
    localStorage.removeItem('sahara_refresh_token');
    localStorage.removeItem('sahara_user');
    window.dispatchEvent(new CustomEvent('sahara:session-expired'));
  }
}

function isPublicAuthEndpoint(endpoint) {
  return /^\/auth\/(?:volunteer|organization|admin)\/(?:login|register)(?:\?|$)/.test(endpoint);
}

/**
 * Universal fetch wrapper for API calls
 */
export async function apiRequest(endpoint, options = {}) {
  const isPublicAuth = isPublicAuthEndpoint(endpoint);
  const token = typeof window !== 'undefined' && !isPublicAuth
    ? localStorage.getItem('sahara_access_token')
    : null;

  if (token && isTokenExpired(token)) {
    handleSessionExpired();
    throw new Error('Your session has expired. Please log in again.');
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not reach the backend API at ${API_BASE_URL}: ${reason}. Check that the backend is running and allows this frontend origin.`);
  }

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    if (token) handleSessionExpired();
    throw new Error(data.message || 'Your session has expired. Please log in again.');
  }

  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

// Public API
export const PublicAPI = {
  getStats: () => apiRequest('/public/stats'),
  getCases: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/cases?${query}`);
  },
  getCaseById: (id) => apiRequest(`/cases/${id}`),
  getVolunteerById: (id) => apiRequest(`/volunteers/${id}`),
  getVolunteerProfile: (id) => apiRequest(`/volunteers/${id}`),
  getOrganizations: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/organizations?${query}`);
  },
  reportCase: (payload) => apiRequest('/reports', { method: 'POST', body: JSON.stringify(payload) }),
};

// Auth API
export const AuthAPI = {
  registerVolunteer: (payload) => apiRequest('/auth/volunteer/register', { method: 'POST', body: JSON.stringify(payload) }),
  loginVolunteer: (payload) => apiRequest('/auth/volunteer/login', { method: 'POST', body: JSON.stringify(payload) }),
  registerOrganization: (payload) => apiRequest('/auth/organization/register', { method: 'POST', body: JSON.stringify(payload) }),
  loginOrganization: (payload) => apiRequest('/auth/organization/login', { method: 'POST', body: JSON.stringify(payload) }),
  loginAdmin: (payload) => apiRequest('/auth/admin/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => apiRequest('/auth/me'),
};

// Volunteer API
export const VolunteerAPI = {
  getMyCases: () => apiRequest('/volunteer/my-cases'),
  getMyCase: (id) => apiRequest(`/volunteer/cases/${id}`),
  createCase: (payload) => apiRequest('/volunteer/cases', { method: 'POST', body: JSON.stringify(payload) }),
  updateCase: (id, payload) => apiRequest(`/volunteer/cases/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCase: (id) => apiRequest(`/volunteer/cases/${id}`, { method: 'DELETE' }),
  updateProfile: (payload) => apiRequest('/volunteer/profile', { method: 'PUT', body: JSON.stringify(payload) }),
};

// Admin API
export const AdminAPI = {
  getStats: () => apiRequest('/admin/stats'),
  getCases: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/admin/cases?${query}`);
  },
  getCaseById: (id) => apiRequest(`/admin/cases/${id}`),
  getPrivateCaseData: (id) => apiRequest(`/admin/cases/${id}/private`),
  updateCaseStatus: (id, payload) => apiRequest(`/admin/cases/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getOrganizations: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/admin/organizations?${query}`);
  },
  getVolunteers: () => apiRequest('/admin/volunteers'),
  updateVolunteerVerification: (id, isVerified) => apiRequest(`/admin/volunteers/${id}/verification`, {
    method: 'PATCH',
    body: JSON.stringify({ isVerified }),
  }),
  updateOrganizationStatus: (id, payload) => apiRequest(`/admin/organizations/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getReports: (status = 'ALL') => apiRequest(`/admin/reports?${new URLSearchParams({ status })}`),
  resolveReport: (id, resolutionNote) => apiRequest(`/admin/reports/${id}/resolve`, { method: 'PATCH', body: JSON.stringify({ resolutionNote }) }),
  getAuditLogs: () => apiRequest('/admin/audit-logs'),
};

export const OrganizationAPI = {
  getProfile: () => apiRequest('/organization/profile'),
  updateProfile: (payload) => apiRequest('/organization/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getCases: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/organization/cases?${query}`);
  },
  getSavedCases: () => apiRequest('/organization/saved-cases'),
  getSavedStatus: (id) => apiRequest(`/organization/cases/${id}/saved`),
  setSavedStatus: (id, saved) => apiRequest(`/organization/cases/${id}/saved`, { method: 'PUT', body: JSON.stringify({ saved }) }),
};

// Upload Single File API
export async function uploadMedia(file) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('sahara_access_token') : null;

  if (token && isTokenExpired(token)) {
    handleSessionExpired();
    throw new Error('Your session has expired. Please log in again.');
  }

  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE_URL}/uploads/media`, {
    method: 'POST',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    handleSessionExpired();
    throw new Error(data.message || 'Your session has expired. Please log in again.');
  }

  if (!res.ok) {
    throw new Error(data.message || 'Media upload failed');
  }
  return data.media; // { url, public_id, resource_type, format }
}

// Bulk Upload Files API
export async function uploadMultipleMedia(files = [], onProgress) {
  const uploadedResults = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (onProgress) {
      onProgress(i + 1, files.length, file.name);
    }
    const uploaded = await uploadMedia(file);
    uploadedResults.push({
      url: uploaded.secure_url || uploaded.url || null,
      publicId: uploaded.public_id || uploaded.publicId || null,
      resourceType: uploaded.resource_type || uploaded.resourceType || (file.type.startsWith('video') ? 'video' : 'image'),
      format: uploaded.format || null,
      displayOrder: i,
    });
  }
  return uploadedResults;
}
