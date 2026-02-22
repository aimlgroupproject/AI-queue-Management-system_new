const BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const getAuthHeader = () => {
  const token = localStorage.getItem('admin_token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

const handle = async (res) => {
  if (res.status === 401) {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_info');
    if (window.location.pathname.startsWith('/admin')) {
      window.location.href = '/admin/login';
    }
    throw new Error('Session expired. Please login again.');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Request failed');
  }
  return res.json();
};

// ═══ STUDENT ═══
export const getStudent = (enrollmentNo) =>
  fetch(`${BASE}/student/${enrollmentNo}`).then(handle);

export const getServices = () =>
  fetch(`${BASE}/services/`).then(handle);

export const getDepartments = () =>
  fetch(`${BASE}/departments/`).then(handle);

export const getDeptForService = (service) =>
  fetch(`${BASE}/department/for-service/${encodeURIComponent(service)}`).then(handle);

export const getAnnouncements = () =>
  fetch(`${BASE}/announcements/`).then(handle);

// ═══ QUEUE ═══
export const getLiveQueue = () =>
    fetch(BASE + '/queue/live/').then(handle);

export const joinQueue = (enrollmentNo, service) =>
  fetch(`${BASE}/join-queue/?enrollment_no=${enrollmentNo}&service=${encodeURIComponent(service)}`, {
    method: 'POST'
  }).then(r => r.json());

export const getQueue = () =>
  fetch(`${BASE}/queue/`, {
    headers: getAuthHeader()
  }).then(handle);

export const getTokenStatus = (token) =>
  fetch(`${BASE}/queue/status/${token}`).then(handle);

// ═══ VISITOR ═══
export const visitorJoin = (data) =>
  fetch(`${BASE}/visitor/join/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then(handle);

// ═══ ADMIN AUTH ═══
export const adminLogin = (username, password) =>
  fetch(`${BASE}/admin/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  }).then(handle);

export const verifyAdmin = () =>
  fetch(`${BASE}/admin/verify/`, {
    headers: getAuthHeader()
  }).then(handle);

// ═══ ADMIN ACTIONS ═══
export const callNext = () =>
  fetch(`${BASE}/call-next/`, {
    method: 'POST',
    headers: getAuthHeader()
  }).then(handle);

export const skipToken = (id) =>
  fetch(`${BASE}/skip-token/${id}`, {
    method: 'POST',
    headers: getAuthHeader()
  }).then(handle);

export const markNoShow = (id) =>
  fetch(`${BASE}/mark-no-show/${id}`, {
    method: 'POST',
    headers: getAuthHeader()
  }).then(handle);

export const clearQueue = () =>
  fetch(`${BASE}/clear-queue/`, {
    method: 'DELETE',
    headers: getAuthHeader()
  }).then(handle);

export const getStats = () =>
  fetch(`${BASE}/admin/stats/`, {
    headers: getAuthHeader()
  }).then(handle);

// ═══ ANALYTICS ═══
export const getPeakHours = (days = 7) =>
  fetch(`${BASE}/analytics/peak-hours/?days=${days}`).then(handle);

export const getBestTime = () =>
  fetch(`${BASE}/analytics/best-time/`).then(handle);

export const getDailyTrend = (days = 30) =>
  fetch(`${BASE}/analytics/daily-trend/?days=${days}`).then(handle);

export const getServiceBreakdown = () =>
  fetch(`${BASE}/analytics/service-breakdown/`).then(handle);

// ═══ FEEDBACK ═══
export const submitFeedback = (data) =>
  fetch(`${BASE}/feedback/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then(handle);

export const getAllFeedback = () =>
  fetch(`${BASE}/admin/feedback/`, {
    headers: getAuthHeader()
  }).then(handle);

// ═══ DAILY LOGS ═══
export const getDailyLogs = (days = 30) =>
  fetch(`${BASE}/admin/daily-logs/?days=${days}`, {
    headers: getAuthHeader()
  }).then(handle);

export const forceGenerateReport = () =>
  fetch(`${BASE}/admin/generate-report/`, {
    method: 'POST',
    headers: getAuthHeader()
  }).then(handle);

// ═══ ANNOUNCEMENTS (Admin) ═══
export const createAnnouncement = (data) =>
  fetch(`${BASE}/admin/announcements/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader()
    },
    body: JSON.stringify(data),
  }).then(handle);

export const deleteAnnouncement = (id) =>
  fetch(`${BASE}/admin/announcements/${id}`, {
    method: 'DELETE',
    headers: getAuthHeader()
  }).then(handle);