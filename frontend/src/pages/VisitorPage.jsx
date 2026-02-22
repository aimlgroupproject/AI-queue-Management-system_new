import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { visitorJoin } from '../api';

export default function VisitorPage() {
  const [form, setForm] = useState({
    name: '', phone: '', email: '',
    city: '', interested_branch: '',
    purpose: 'Admission Inquiry'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const purposes = [
    'Admission Inquiry',
    'Fee Structure Query',
    'Campus Tour',
    'Scholarship Query',
    'Document Verification',
    'Course Information',
    'Other'
  ];

  const branches = [
    'Computer Engineering',
    'Information Technology',
    'Electronics & Telecom',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electrical Engineering',
    'Not Sure Yet'
  ];

  const update = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Please enter your name'); return; }
    if (!form.phone.trim()) { setError('Please enter phone number'); return; }
    if (form.phone.trim().length < 10) { setError('Enter valid phone number'); return; }

    setLoading(true);
    setError('');

    try {
      const result = await visitorJoin(form);
      localStorage.setItem('token_data', JSON.stringify(result));
      localStorage.setItem('visitor_name', form.name);
      navigate('/token');
    } catch (e) {
      setError('Failed to join queue. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="page">
      <div className="brand-header">
        <div className="brand-logo">🆕</div>
        <div className="brand-title">New Admission</div>
        <div className="brand-subtitle">
          Welcome to D.Y. Patil College · Join the queue
        </div>
      </div>

      <div className="card">
        <h2>Visitor Registration</h2>
        <p className="card-sub">
          No enrollment number needed · Just fill in your details
        </p>

        <label>Full Name *</label>
        <input placeholder="Enter your full name"
          value={form.name} onChange={e => update('name', e.target.value)} />

        <label>Phone Number *</label>
        <input placeholder="+91 9876543210" type="tel"
          value={form.phone} onChange={e => update('phone', e.target.value)} />

        <label>Email (Optional)</label>
        <input placeholder="your.email@gmail.com" type="email"
          value={form.email} onChange={e => update('email', e.target.value)} />

        <label>City</label>
        <input placeholder="e.g. Pune, Mumbai..."
          value={form.city} onChange={e => update('city', e.target.value)} />

        <label>Purpose of Visit</label>
        <select value={form.purpose}
          onChange={e => update('purpose', e.target.value)}>
          {purposes.map(p => <option key={p} value={p}>{p}</option>)}
        </select>

        <label>Interested Branch</label>
        <select value={form.interested_branch}
          onChange={e => update('interested_branch', e.target.value)}>
          <option value="">Select branch...</option>
          {branches.map(b => <option key={b} value={b}>{b}</option>)}
        </select>

        <div className="msg msg-b">
          📱 You'll receive an SMS with your token number and when your turn is near
        </div>

        {error && <div className="msg msg-r">{error}</div>}

        <button className="btn btn-primary" onClick={handleSubmit}
          disabled={loading}>
          {loading ? '🔄 Registering...' : '🎟 Get Queue Token'}
        </button>

        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          ← Back to Student Login
        </button>
      </div>
    </div>
  );
}