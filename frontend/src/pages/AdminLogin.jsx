import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminLogin } from '../api';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password');
      return;
    }
    setLoading(true);
    setError('');
    try {
      console.log("Attempting login:", username.trim().toLowerCase());
      const result = await adminLogin(username.trim().toLowerCase(), password);
      console.log("Login success:", result);
      localStorage.setItem('admin_token', result.token);
      localStorage.setItem('admin_info', JSON.stringify({
        username: result.username,
        full_name: result.full_name,
        role: result.role,
        department: result.department
      }));
      navigate('/admin');
    } catch (e) {
      console.log("Login failed:", e);
      setError(e.message || 'Invalid username or password');
    }
    setLoading(false);
  };

  return (
    <div className="page">
      <div className="brand-header">
        <div className="brand-logo">🔐</div>
        <div className="brand-title">Admin Panel</div>
        <div className="brand-subtitle">
          SmartQueue · Authorized Personnel Only
        </div>
      </div>

      <div className="card">
        <h2>Admin Login</h2>
        <p className="card-sub">Enter your admin credentials</p>

        <label>Username</label>
        <input placeholder="admin"
          value={username}
          onChange={e => setUsername(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLogin(e)}
          autoFocus />

        <label>Password</label>
        <div style={{ position: 'relative' }}>
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleLogin(e)}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: 'absolute', right: '12px', top: '12px',
              background: 'none', border: 'none',
              color: 'var(--text-muted)', cursor: 'pointer',
              fontSize: '1rem'
            }}>
            {showPassword ? '🙈' : '👁'}
          </button>
        </div>

        {error && <div className="msg msg-r">{error}</div>}

        <button type="button" className="btn btn-primary" onClick={handleLogin}
          disabled={loading}>
          {loading ? '🔄 Logging in...' : '🔓 Login'}
        </button>

        <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>
          ← Back to Student Portal
        </button>
      </div>
    </div>
  );
}