import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { joinQueue, getServices, getDeptForService, getBestTime } from '../api';

export default function JoinQueue() {
  const [service, setService] = useState('');
  const [services, setServices] = useState([]);
  const [deptInfo, setDeptInfo] = useState(null);
  const [bestTime, setBestTime] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const student = JSON.parse(localStorage.getItem('student') || '{}');
  const enrollment = localStorage.getItem('enrollment');

  useEffect(() => {
    if (!enrollment) { navigate('/'); return; }
    getServices().then(d => {
      setServices(d.services);
      if (d.services.length > 0) setService(d.services[0]);
    }).catch(() => {
      const fallback = ['Bonafide Certificate', 'ID Card Issue/Replacement',
        'Transfer Certificate', 'NOC', 'Fee Receipt / Refund'];
      setServices(fallback);
      setService(fallback[0]);
    });
    getBestTime().then(setBestTime).catch(() => {});
  }, [enrollment, navigate]);

  // Fetch department info when service changes
  useEffect(() => {
    if (service) {
      getDeptForService(service).then(setDeptInfo).catch(() => setDeptInfo(null));
    }
  }, [service]);

  const handleJoin = async () => {
    setLoading(true);
    setError('');
    const result = await joinQueue(enrollment, service);
    if (result.error) {
      setError(result.error);
      setLoading(false);
      return;
    }
    localStorage.setItem('token_data', JSON.stringify(result));
    navigate('/token');
  };

  return (
    <div className="page">
      <div className="card">
        <h2>👋 Welcome, {student.name || 'Student'}!</h2>
        <p className="card-sub">
          {student.branch} · {student.year} Year · {enrollment}
        </p>

        <label>Select Office Service</label>
        <select value={service} onChange={e => setService(e.target.value)}>
          {services.map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Show where to go */}
        {deptInfo && (
          <div className="location-info">
            <span className="location-pin">{deptInfo.icon || '📍'}</span>
            <div className="location-detail">
              <h4>{deptInfo.name}</h4>
              <p>{deptInfo.location}</p>
            </div>
          </div>
        )}

        {/* Best Time Suggestion */}
        {bestTime && bestTime.current_load && bestTime.current_load !== 'unknown' && (
          <div className={`msg ${bestTime.current_load === 'low' ? 'msg-g' :
            bestTime.current_load === 'medium' ? 'msg-y' : 'msg-r'}`}>
            {bestTime.current_load === 'low' && '🟢 Low crowd right now — Great time!'}
            {bestTime.current_load === 'medium' && '🟡 Moderate crowd — Expect some wait'}
            {bestTime.current_load === 'high' && '🔴 High crowd — Consider visiting at: ' +
              (bestTime.best_hours?.join(', ') || 'later')}
          </div>
        )}

        <div className="msg msg-b">
          📱 You will receive an SMS with your token number
          and another alert when your turn is near
        </div>

        {error && <div className="msg msg-r">{error}</div>}

        <button className="btn btn-primary" onClick={handleJoin}
          disabled={loading}>
          {loading ? '🔄 Joining...' : '🎟 Join Queue'}
        </button>

        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          ← Back
        </button>
      </div>
    </div>
  );
}