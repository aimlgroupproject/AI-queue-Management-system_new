import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import {
  getQueue, callNext, skipToken, markNoShow, clearQueue,
  getStats, getAllFeedback, verifyAdmin, getPeakHours,
  getDailyLogs, getServiceBreakdown, forceGenerateReport,
  createAnnouncement, deleteAnnouncement, getAnnouncements
} from '../api';

const COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#f59e0b',
  '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899'];

export default function AdminDashboard() {
  const [queue, setQueue] = useState([]);
  const [stats, setStats] = useState({});
  const [feedbacks, setFeedbacks] = useState([]);
  const [peakHours, setPeakHours] = useState([]);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [serviceData, setServiceData] = useState({});
  const [announcements, setAnnouncements] = useState([]);
  const [tab, setTab] = useState('overview');
  const [calling, setCalling] = useState(false);
  const [msg, setMsg] = useState('');
  const [search, setSearch] = useState('');
  const [adminInfo, setAdminInfo] = useState({});
  const [authChecked, setAuthChecked] = useState(false);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annPriority, setAnnPriority] = useState('normal');

  const navigate = useNavigate();

  // Auth check
  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) { navigate('/admin/login'); return; }

    verifyAdmin().then(() => {
      const info = JSON.parse(localStorage.getItem('admin_info') || '{}');
      setAdminInfo(info);
      setAuthChecked(true);
    }).catch(() => {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_info');
      navigate('/admin/login');
    });
  }, [navigate]);

  const fetchAll = useCallback(async () => {
    try {
      const [q, s, f, ph, dl, sb, ann] = await Promise.all([
        getQueue(), getStats(), getAllFeedback(),
        getPeakHours(), getDailyLogs(30),
        getServiceBreakdown(), getAnnouncements()
      ]);
      setQueue(q);
      setStats(s);
      setFeedbacks(f);
      setPeakHours(ph.peak_hours || []);
      setDailyLogs(dl);
      setServiceData(sb);
      setAnnouncements(ann);
    } catch (e) { console.error('Fetch error:', e); }
  }, []);

  useEffect(() => {
    if (!authChecked) return;
    fetchAll();
    const interval = setInterval(fetchAll, 15000);
    return () => clearInterval(interval);
  }, [fetchAll, authChecked]);

  const handleCallNext = async () => {
    setCalling(true); setMsg('');
    const r = await callNext();
    setMsg(r.message); fetchAll(); setCalling(false);
  };

  const handleSkip = async (id) => { await skipToken(id); fetchAll(); };
  const handleNoShow = async (id) => { await markNoShow(id); fetchAll(); };

  const handleClear = async () => {
    if (!window.confirm('Clear entire queue? Report will be saved first.')) return;
    await clearQueue(); fetchAll(); setMsg('Queue cleared ✅');
  };

  const handleForceReport = async () => {
    await forceGenerateReport();
    fetchAll();
    setMsg('Daily report generated ✅');
  };

  const handlePostAnnouncement = async () => {
    if (!annTitle.trim() || !annMessage.trim()) return;
    await createAnnouncement({
      title: annTitle, message: annMessage, priority: annPriority
    });
    setAnnTitle(''); setAnnMessage('');
    fetchAll();
    setMsg('Announcement posted ✅');
  };

  const handleDeleteAnnouncement = async (id) => {
    await deleteAnnouncement(id); fetchAll();
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_info');
    navigate('/admin/login');
  };

  const waiting = queue.filter(q => q.status === 'waiting');
  const filtered = queue.filter(q =>
    q.student_name.toLowerCase().includes(search.toLowerCase()) ||
    q.enrollment_no.toLowerCase().includes(search.toLowerCase()) ||
    String(q.token).includes(search)
  );

  if (!authChecked) return (
    <div className="page"><div className="loading">
      <div className="spinner"></div>Verifying access...
    </div></div>
  );

  // Sidebar sections
  const sections = [
    { id: 'overview', icon: '📊', label: 'Overview' },
    { id: 'queue', icon: '🎫', label: 'Live Queue' },
    { id: 'analytics', icon: '📈', label: 'Analytics' },
    { id: 'feedback', icon: '⭐', label: 'Feedback' },
    { id: 'logs', icon: '📋', label: 'Daily Logs' },
    { id: 'services', icon: '🏢', label: 'Services' },
    { id: 'announcements', icon: '📢', label: 'Announcements' },
    { id: 'visitors', icon: '🆕', label: 'Visitors' },
    { id: 'settings', icon: '⚙️', label: 'Settings' },
  ];

  // Service breakdown for pie chart
  const pieData = Object.entries(serviceData).map(([name, data]) => ({
    name: name.length > 15 ? name.substring(0, 15) + '...' : name,
    value: data.total
  }));

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <div className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <h3>🎛 SmartQueue</h3>
          <p>Admin · {adminInfo.full_name || 'Staff'}</p>
        </div>
        <ul className="sidebar-nav">
          {sections.map(s => (
            <li key={s.id}
              className={`sidebar-item ${tab === s.id ? 'active' : ''}`}
              onClick={() => setTab(s.id)}>
              <span className="sidebar-item-icon">{s.icon}</span>
              <span>{s.label}</span>
            </li>
          ))}
          <li className="sidebar-item" onClick={handleLogout}
            style={{ marginTop: '20px', color: 'var(--red-400)' }}>
            <span className="sidebar-item-icon">🚪</span>
            <span>Logout</span>
          </li>
        </ul>
      </div>

      {/* Main Content */}
      <div className="admin-content">
        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', marginBottom: '20px'
        }}>
          <div>
            <h1 style={{ color: 'var(--text-accent)', fontSize: '1.4rem' }}>
              {sections.find(s => s.id === tab)?.icon}{' '}
              {sections.find(s => s.id === tab)?.label}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
              {stats.date || new Date().toLocaleDateString()} ·
              {adminInfo.role?.toUpperCase()} · {adminInfo.department}
            </p>
          </div>
          <button className="btn btn-secondary btn-small"
            onClick={() => navigate('/')}>
            View Student Portal →
          </button>
        </div>

        {msg && <div className="msg msg-g">{msg}</div>}

        {/* ═══ OVERVIEW TAB ═══ */}
        {tab === 'overview' && (
          <>
            <div className="stats-grid">
              <div className="stat-box">
                <div className="stat-num">{stats.waiting || 0}</div>
                <div className="stat-label">In Queue</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">{stats.completed || 0}</div>
                <div className="stat-label">Completed</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">{stats.no_shows || 0}</div>
                <div className="stat-label">No Shows</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">{stats.total || 0}</div>
                <div className="stat-label">Total Today</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">⭐{stats.avg_rating || 0}</div>
                <div className="stat-label">Avg Rating</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">{stats.avg_wait_minutes || 0}m</div>
                <div className="stat-label">Avg Wait</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">{stats.visitors_today || 0}</div>
                <div className="stat-label">New Visitors</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">{stats.total_feedback || 0}</div>
                <div className="stat-label">Feedback</div>
              </div>
            </div>

            {/* Quick Actions */}
            <div style={{
              display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '16px 0'
            }}>
              <button className="btn btn-primary" style={{ flex: 2, minWidth: '200px' }}
                onClick={handleCallNext}
                disabled={calling || waiting.length === 0}>
                {calling ? '⏳ Processing...' :
                  `📢 Call Next Token (${waiting.length} waiting)`}
              </button>
              <button className="btn btn-secondary" style={{ flex: 1 }}
                onClick={fetchAll}>
                🔄 Refresh
              </button>
            </div>

            {/* Peak Hours Chart */}
            {peakHours.length > 0 && (
              <div className="chart-container">
                <div className="chart-title">📊 Today's Traffic by Hour</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={peakHours}>
                    <XAxis dataKey="label" tick={{ fill: '#4a5568', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#4a5568', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        background: '#141432', border: '1px solid #1e1e45',
                        borderRadius: '8px', color: '#e2e8f0'
                      }}
                    />
                    <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </>
        )}

        {/* ═══ QUEUE TAB ═══ */}
        {tab === 'queue' && (
          <>
            <div style={{
              display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px'
            }}>
              <button className="btn btn-primary" style={{ flex: 2, minWidth: '180px' }}
                onClick={handleCallNext}
                disabled={calling || waiting.length === 0}>
                {calling ? '⏳...' : `📢 Call Next (${waiting.length} waiting)`}
              </button>
              <button className="btn btn-secondary" style={{ flex: 1 }}
                onClick={fetchAll}>🔄</button>
              <button className="btn btn-danger" style={{ flex: 1 }}
                onClick={handleClear}>🗑 Clear</button>
            </div>

            <input placeholder="🔍 Search name, enrollment, or token..."
              value={search} onChange={e => setSearch(e.target.value)}
              style={{ marginBottom: '12px' }} />

            {filtered.length === 0 && (
              <div className="loading">No entries found</div>
            )}

            {filtered.map(q => (
              <div key={q.id} className="q-item"
                style={{
                  borderLeft: q.status === 'waiting'
                    ? '3px solid var(--purple-500)'
                    : q.status === 'completed'
                      ? '3px solid var(--green-500)'
                      : '3px solid var(--red-500)'
                }}>
                <div className="q-item-left">
                  <strong>
                    #{q.token} — {q.student_name}
                    {q.queue_type === 'visitor' && (
                      <span className="visitor-badge" style={{ marginLeft: '8px' }}>
                        VISITOR
                      </span>
                    )}
                  </strong>
                  <span>
                    {q.enrollment_no && `${q.enrollment_no} · `}
                    {q.branch && `${q.branch} · `}
                    {q.service}
                    {q.is_no_show && ' · ⚠️ NO SHOW'}
                  </span>
                  <span style={{ fontSize: '0.72rem' }}>
                    Joined: {new Date(q.created_at).toLocaleTimeString()}
                    {q.actual_wait > 0 && ` · Wait: ${q.actual_wait}min`}
                  </span>
                </div>
                <div className="q-item-right">
                  <span className={`status-${q.status}`}>
                    {q.status.toUpperCase()}
                  </span>
                  {q.status === 'waiting' && (
                    <div style={{
                      marginTop: '6px', display: 'flex',
                      gap: '4px', justifyContent: 'flex-end'
                    }}>
                      <button className="btn btn-danger btn-small"
                        onClick={() => handleSkip(q.id)}>Skip</button>
                      <button className="btn btn-orange btn-small"
                        onClick={() => handleNoShow(q.id)}>No Show</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </>
        )}

        {/* ═══ ANALYTICS TAB ═══ */}
        {tab === 'analytics' && (
          <>
            {/* Peak Hours */}
            <div className="chart-container">
              <div className="chart-title">🕐 Peak Hours (Last 7 Days)</div>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={peakHours}>
                  <XAxis dataKey="label" tick={{ fill: '#4a5568', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#4a5568', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      background: '#141432', border: '1px solid #1e1e45',
                      borderRadius: '8px', color: '#e2e8f0'
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {peakHours.map((entry, i) => (
                      <Cell key={i} fill={
                        entry.level === 'high' ? '#ef4444' :
                          entry.level === 'medium' ? '#f59e0b' : '#10b981'
                      } />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div style={{
                display: 'flex', gap: '16px', justifyContent: 'center',
                marginTop: '8px', fontSize: '0.72rem'
              }}>
                <span style={{ color: '#10b981' }}>🟢 Low</span>
                <span style={{ color: '#f59e0b' }}>🟡 Medium</span>
                <span style={{ color: '#ef4444' }}>🔴 High</span>
              </div>
            </div>

            {/* Service Distribution */}
            {pieData.length > 0 && (
              <div className="chart-container">
                <div className="chart-title">📊 Service Distribution (Today)</div>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name"
                      cx="50%" cy="50%" outerRadius={90} label>
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: '#141432', border: '1px solid #1e1e45',
                        borderRadius: '8px', color: '#e2e8f0'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Service Breakdown Table */}
            <div className="chart-container">
              <div className="chart-title">📋 Service Breakdown</div>
              <table className="log-table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Total</th>
                    <th>Waiting</th>
                    <th>Done</th>
                    <th>No Show</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(serviceData).map(([name, data]) => (
                    <tr key={name}>
                      <td style={{ color: 'var(--text-primary)' }}>{name}</td>
                      <td>{data.total}</td>
                      <td style={{ color: 'var(--yellow-400)' }}>{data.waiting}</td>
                      <td style={{ color: 'var(--green-400)' }}>{data.completed}</td>
                      <td style={{ color: 'var(--red-400)' }}>{data.no_show}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ═══ FEEDBACK TAB ═══ */}
        {tab === 'feedback' && (
          <>
            <div className="stats-grid stats-grid-3" style={{ marginBottom: '16px' }}>
              <div className="stat-box">
                <div className="stat-num">⭐{stats.avg_rating || 0}</div>
                <div className="stat-label">Avg Rating</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">{stats.total_feedback || 0}</div>
                <div className="stat-label">Total Today</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">
                  {feedbacks.filter(f => f.suggestion).length}
                </div>
                <div className="stat-label">Suggestions</div>
              </div>
            </div>

            {feedbacks.length === 0 && (
              <div className="loading">No feedback yet</div>
            )}
            {feedbacks.map(f => (
              <div key={f.id} className="fb-item">
                <div className="fb-stars">
                  {'⭐'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}
                  <span style={{
                    color: 'var(--text-muted)', fontSize: '0.72rem',
                    marginLeft: '8px'
                  }}>
                    Token #{f.token_id}
                    {f.department && ` · ${f.department}`}
                    {' · '}
                    {new Date(f.created_at).toLocaleString()}
                  </span>
                </div>
                {f.comment && <div className="fb-comment">"{f.comment}"</div>}
                {f.suggestion && (
                  <div className="fb-suggest">💡 {f.suggestion}</div>
                )}
              </div>
            ))}
          </>
        )}

        {/* ═══ DAILY LOGS TAB ═══ */}
        {tab === 'logs' && (
          <>
            <div style={{
              display: 'flex', gap: '8px', marginBottom: '16px'
            }}>
              <button className="btn btn-primary" style={{ flex: 1 }}
                onClick={handleForceReport}>
                📋 Generate Today's Report
              </button>
            </div>

            {dailyLogs.length > 0 && (
              <div className="chart-container">
                <div className="chart-title">📈 Daily Token Count (30 Days)</div>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={dailyLogs.slice().reverse()}>
                    <XAxis dataKey="date"
                      tick={{ fill: '#4a5568', fontSize: 10 }}
                      tickFormatter={d => d.split('-').slice(1).join('/')}
                    />
                    <YAxis tick={{ fill: '#4a5568', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        background: '#141432', border: '1px solid #1e1e45',
                        borderRadius: '8px', color: '#e2e8f0'
                      }}
                    />
                    <Line type="monotone" dataKey="total_tokens"
                      stroke="#7c3aed" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="chart-container">
              <div className="chart-title">📋 Daily Reports</div>
              <table className="log-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Done</th>
                    <th>No Show</th>
                    <th>Avg Wait</th>
                    <th>Peak Hr</th>
                    <th>Rating</th>
                    <th>Visitors</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyLogs.map(l => (
                    <tr key={l.id}>
                      <td style={{ color: 'var(--text-primary)' }}>
                        {new Date(l.date).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short'
                        })}
                      </td>
                      <td>{l.total_tokens}</td>
                      <td style={{ color: 'var(--green-400)' }}>
                        {l.completed}
                      </td>
                      <td style={{ color: 'var(--red-400)' }}>
                        {l.no_shows}
                      </td>
                      <td>{l.avg_wait_minutes}m</td>
                      <td>{l.peak_hour}:00 ({l.peak_hour_count})</td>
                      <td>⭐{l.avg_rating}</td>
                      <td>{l.total_visitors}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {dailyLogs.length === 0 && (
                <div className="loading">
                  No logs yet. Reports auto-generate at 5 PM daily.
                </div>
              )}
            </div>
          </>
        )}

        {/* ═══ SERVICES TAB ═══ */}
        {tab === 'services' && (
          <>
            <div className="msg msg-b" style={{ marginBottom: '16px' }}>
              These departments and locations are shown to students when they
              select a service. Update in ai_predictor.py → DEPARTMENTS dict.
            </div>
            {[
              { icon: '🎓', name: 'Admission Office', loc: 'Ground Floor, A-Wing, Room 102', services: ['Admission Inquiry', 'Fee Receipt', 'Scholarship'] },
              { icon: '📝', name: 'Examination Cell', loc: 'First Floor, B-Wing, Room 201', services: ['Exam Query', 'Migration Certificate'] },
              { icon: '📜', name: 'Certificate Section', loc: 'Ground Floor, A-Wing, Room 105', services: ['Bonafide', 'TC', 'NOC', 'Character Cert'] },
              { icon: '💰', name: 'Accounts Office', loc: 'Ground Floor, C-Wing, Room 108', services: ['Fee Receipt/Refund', 'Scholarship'] },
              { icon: '🏠', name: 'Student Welfare', loc: 'Second Floor, A-Wing, Room 301', services: ['Hostel', 'ID Card', 'Library Card'] },
              { icon: '🏢', name: 'General Office', loc: 'Ground Floor, Main Building', services: ['Other'] },
            ].map(dept => (
              <div key={dept.name} className="dept-card" style={{ cursor: 'default' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <div style={{ fontSize: '2rem' }}>{dept.icon}</div>
                  <div>
                    <div className="dept-card-name">{dept.name}</div>
                    <div className="dept-card-location">📍 {dept.loc}</div>
                    <div className="dept-services" style={{ marginTop: '8px' }}>
                      {dept.services.map(s => (
                        <span key={s} className="dept-service-tag">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ═══ ANNOUNCEMENTS TAB ═══ */}
        {tab === 'announcements' && (
          <>
            <div className="card" style={{ marginBottom: '16px' }}>
              <h2>📢 Post New Announcement</h2>
              <p className="card-sub">
                Shown on student login page
              </p>
              <label>Title</label>
              <input placeholder="Announcement title..."
                value={annTitle}
                onChange={e => setAnnTitle(e.target.value)} />
              <label>Message</label>
              <textarea placeholder="Announcement details..."
                value={annMessage}
                onChange={e => setAnnMessage(e.target.value)} />
              <label>Priority</label>
              <select value={annPriority}
                onChange={e => setAnnPriority(e.target.value)}>
                <option value="normal">Normal</option>
                <option value="high">High (Red highlight)</option>
              </select>
              <button className="btn btn-primary"
                onClick={handlePostAnnouncement}
                disabled={!annTitle.trim() || !annMessage.trim()}>
                📢 Post Announcement
              </button>
            </div>

            <h3 style={{
              color: 'var(--text-primary)', fontSize: '1rem',
              marginBottom: '12px'
            }}>
              Active Announcements
            </h3>
            {announcements.length === 0 && (
              <div className="loading">No active announcements</div>
            )}
            {announcements.map(a => (
              <div key={a.id}
                className={`announcement-banner ${a.priority === 'high' ? 'high' : ''}`}>
                <div style={{
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'flex-start'
                }}>
                  <div>
                    <div className="announcement-title">{a.title}</div>
                    <div className="announcement-msg">{a.message}</div>
                    <div style={{
                      fontSize: '0.7rem', color: 'var(--text-muted)',
                      marginTop: '6px'
                    }}>
                      {new Date(a.created_at).toLocaleString()}
                    </div>
                  </div>
                  <button className="btn btn-danger btn-small"
                    onClick={() => handleDeleteAnnouncement(a.id)}>
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ═══ VISITORS TAB ═══ */}
        {tab === 'visitors' && (
          <>
            <div className="stats-grid" style={{ marginBottom: '16px' }}>
              <div className="stat-box">
                <div className="stat-num">{stats.visitors_today || 0}</div>
                <div className="stat-label">Today's Visitors</div>
              </div>
              <div className="stat-box">
                <div className="stat-num">
                  {queue.filter(q => q.queue_type === 'visitor').length}
                </div>
                <div className="stat-label">Visitor Tokens</div>
              </div>
            </div>

            <h3 style={{
              color: 'var(--text-primary)', fontSize: '1rem',
              marginBottom: '12px'
            }}>
              Visitor Queue Entries
            </h3>
            {queue.filter(q => q.queue_type === 'visitor').length === 0 && (
              <div className="loading">No visitor entries today</div>
            )}
            {queue.filter(q => q.queue_type === 'visitor').map(q => (
              <div key={q.id} className="q-item">
                <div className="q-item-left">
                  <strong>
                    #{q.token} — {q.student_name}
                    <span className="visitor-badge" style={{ marginLeft: '8px' }}>
                      VISITOR
                    </span>
                  </strong>
                  <span>{q.service} · {q.phone}</span>
                </div>
                <div className="q-item-right">
                  <span className={`status-${q.status}`}>
                    {q.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ═══ SETTINGS TAB ═══ */}
        {tab === 'settings' && (
          <>
            <div className="card" style={{ marginBottom: '16px' }}>
              <h2>⚙️ System Settings</h2>
              <p className="card-sub">Admin: {adminInfo.full_name} ({adminInfo.role})</p>

              <div className="msg msg-b">
                Auto-report generates at 5:00 PM daily.
                Queue can be cleared manually at end of day.
              </div>

              <button className="btn btn-primary" onClick={handleForceReport}>
                📋 Generate Report Now
              </button>

              <hr className="divider" />

              <button className="btn btn-danger" onClick={handleClear}>
                🗑 Clear Today's Queue
              </button>

              <hr className="divider" />

              <div style={{
                fontSize: '0.78rem', color: 'var(--text-muted)',
                lineHeight: '1.6'
              }}>
                <strong>System Info:</strong><br />
                Version: SmartQueue v2.0<br />
                Backend: FastAPI on Render<br />
                Frontend: React on Vercel<br />
                Database: Supabase PostgreSQL<br />
                Automation: n8n on Railway<br />
                SMS: Twilio<br />
                <br />
                <strong>Admin Accounts:</strong><br />
                Super Admin can create new admin users via API.
              </div>
            </div>

            <button className="btn btn-danger" onClick={handleLogout}>
              🚪 Logout
            </button>
          </>
        )}
      </div>
    </div>
  );
}