import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDepartments } from '../api';

export default function DepartmentMap() {
  const [departments, setDepartments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    getDepartments()
      .then(d => setDepartments(d.departments))
      .catch(() => {
        // Fallback data
        setDepartments([
          {
            code: 'admission', name: 'Admission Office', icon: '🎓',
            location: 'Ground Floor, A-Wing, Room 102',
            floor: 'Ground Floor', building: 'A-Wing',
            services: ['Admission Inquiry', 'Fee Receipt / Refund', 'Scholarship Query']
          },
          {
            code: 'examination', name: 'Examination Cell', icon: '📝',
            location: 'First Floor, B-Wing, Room 201',
            floor: 'First Floor', building: 'B-Wing',
            services: ['Exam Related Query', 'Migration Certificate']
          },
          {
            code: 'certificate', name: 'Certificate Section', icon: '📜',
            location: 'Ground Floor, A-Wing, Room 105',
            floor: 'Ground Floor', building: 'A-Wing',
            services: ['Bonafide Certificate', 'Transfer Certificate',
              'NOC', 'Character Certificate']
          },
          {
            code: 'accounts', name: 'Accounts Office', icon: '💰',
            location: 'Ground Floor, C-Wing, Room 108',
            floor: 'Ground Floor', building: 'C-Wing',
            services: ['Fee Receipt / Refund', 'Scholarship Query']
          },
          {
            code: 'student_welfare', name: 'Student Welfare', icon: '🏠',
            location: 'Second Floor, A-Wing, Room 301',
            floor: 'Second Floor', building: 'A-Wing',
            services: ['Hostel Related', 'ID Card', 'Library Card']
          },
          {
            code: 'general', name: 'General Office', icon: '🏢',
            location: 'Ground Floor, Main Building',
            floor: 'Ground Floor', building: 'Main Building',
            services: ['Other']
          }
        ]);
      });
  }, []);

  const filtered = departments.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.services.some(s => s.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="page">
      <div className="brand-header">
        <div className="brand-logo">🏢</div>
        <div className="brand-title">Campus Directory</div>
        <div className="brand-subtitle">
          Find the right department for your needs
        </div>
      </div>

      <input
        placeholder="🔍 Search department or service..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        style={{ marginBottom: '16px' }}
      />

      {/* Quick Service Finder */}
      <div className="card" style={{ marginBottom: '16px' }}>
        <h2>🔎 What do you need?</h2>
        <p className="card-sub">Tap a service to find where to go</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {['Bonafide', 'Admission', 'Fee', 'Exam', 'ID Card',
            'Transfer', 'Hostel', 'Scholarship'].map(s => (
              <span key={s} className="dept-service-tag"
                style={{ cursor: 'pointer', padding: '6px 14px' }}
                onClick={() => setSearch(s)}>
                {s}
              </span>
            ))}
        </div>
      </div>

      {/* Department Cards */}
      {filtered.map(dept => (
        <div key={dept.code} className="dept-card"
          onClick={() => setSelected(selected === dept.code ? null : dept.code)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="dept-card-icon">{dept.icon}</div>
            <div style={{ flex: 1 }}>
              <div className="dept-card-name">{dept.name}</div>
              <div className="dept-card-location">
                📍 {dept.location}
              </div>
            </div>
            <span style={{
              color: 'var(--text-muted)',
              fontSize: '1.2rem',
              transform: selected === dept.code ? 'rotate(180deg)' : 'none',
              transition: '0.2s'
            }}>▼</span>
          </div>

          {selected === dept.code && (
            <div style={{ marginTop: '14px', paddingTop: '14px',
              borderTop: '1px solid var(--border)' }}>

              <div className="location-info">
                <span className="location-pin">📍</span>
                <div className="location-detail">
                  <h4>{dept.name}</h4>
                  <p>
                    <strong>Building:</strong> {dept.building}<br />
                    <strong>Floor:</strong> {dept.floor}<br />
                    <strong>Location:</strong> {dept.location}<br />
                    <strong>Hours:</strong> 9:00 AM - 5:00 PM (Mon-Sat)
                  </p>
                </div>
              </div>

              <div style={{ marginTop: '12px' }}>
                <div style={{
                  fontSize: '0.78rem', fontWeight: '700',
                  color: 'var(--text-muted)', marginBottom: '8px',
                  textTransform: 'uppercase', letterSpacing: '0.05em'
                }}>
                  Services Available
                </div>
                <div className="dept-services">
                  {dept.services.map(s => (
                    <span key={s} className="dept-service-tag">{s}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      <button className="btn btn-secondary" onClick={() => navigate('/')}
        style={{ marginTop: '16px' }}>
        ← Back to Home
      </button>
    </div>
  );
}