import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { submitFeedback } from '../api';

export default function FeedbackPage() {
  const [params] = useSearchParams();
  const tokenId = parseInt(params.get('token') || '1');
  const department = params.get('dept') || '';
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const ratingLabels = ['', 'Poor 😞', 'Fair 😐', 'Good 🙂', 'Very Good 😊', 'Excellent 🤩'];

  const quickComments = [
    'Fast and efficient',
    'Staff was helpful',
    'Too much waiting',
    'Process was smooth',
    'Need better signage',
    'Staff was rude'
  ];

  const quickSuggestions = [
    'Add more counters',
    'Extend working hours',
    'Better seating area',
    'Digital document submission',
    'Faster processing',
    'Online appointment system'
  ];

  const handleSubmit = async () => {
    if (!rating) { setError('Please select a star rating!'); return; }
    setLoading(true);
    setError('');
    try {
      await submitFeedback({
        token_id: tokenId,
        rating, comment, suggestion,
        department
      });
      setSubmitted(true);
    } catch (e) {
      setError('Failed to submit. Please try again.');
    }
    setLoading(false);
  };

  if (submitted) return (
    <div className="page">
      <div className="card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '4rem', margin: '10px 0' }}>🙏</div>
        <h2>Thank You!</h2>
        <p className="card-sub">
          Your feedback helps improve D.Y. Patil office services
        </p>
        <div className="msg msg-g">Feedback submitted successfully ✅</div>
        <button className="btn btn-primary" onClick={() => {
          localStorage.removeItem('token_data');
          navigate('/');
        }}>
          ← Back to Home
        </button>
      </div>
    </div>
  );

  return (
    <div className="page">
      <div className="card">
        <h2>⭐ Rate Your Experience</h2>
        <p className="card-sub">
          D.Y. Patil Campus Office · Token #{tokenId}
          {department && ` · ${department}`}
        </p>

        {/* Star Rating */}
        <div style={{
          textAlign: 'center', marginBottom: '6px',
          fontSize: '0.8rem', color: 'var(--text-muted)'
        }}>
          Tap a star to rate
        </div>
        <div className="stars">
          {[1, 2, 3, 4, 5].map(s => (
            <span key={s} className="star"
              style={{ color: s <= (hover || rating) ? '#fbbf24' : '#1e1e3f' }}
              onClick={() => setRating(s)}
              onMouseEnter={() => setHover(s)}
              onMouseLeave={() => setHover(0)}>
              ★
            </span>
          ))}
        </div>
        {rating > 0 && (
          <div style={{
            textAlign: 'center', color: '#fbbf24',
            fontSize: '0.88rem', fontWeight: '700', marginBottom: '16px'
          }}>
            {ratingLabels[rating]}
          </div>
        )}

        {/* Quick Comment Tags */}
        <label>Quick Feedback (tap to select)</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
          {quickComments.map(c => (
            <span key={c}
              className="dept-service-tag"
              style={{
                cursor: 'pointer', padding: '6px 12px',
                background: comment === c ? 'rgba(124,58,237,0.2)' : undefined,
                borderColor: comment === c ? 'var(--purple-500)' : undefined
              }}
              onClick={() => setComment(comment === c ? '' : c)}>
              {c}
            </span>
          ))}
        </div>

        <label>Or write your own</label>
        <textarea rows={2} placeholder="How was your experience?"
          value={comment} onChange={e => setComment(e.target.value)} />

        {/* Quick Suggestions */}
        <label>Suggestions (tap to select)</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
          {quickSuggestions.map(s => (
            <span key={s}
              className="dept-service-tag"
              style={{
                cursor: 'pointer', padding: '6px 12px',
                background: suggestion === s ? 'rgba(16,185,129,0.2)' : undefined,
                color: suggestion === s ? 'var(--green-400)' : undefined
              }}
              onClick={() => setSuggestion(suggestion === s ? '' : s)}>
              💡 {s}
            </span>
          ))}
        </div>

        <label>Or write your own suggestion</label>
        <textarea rows={2} placeholder="Any suggestions?"
          value={suggestion} onChange={e => setSuggestion(e.target.value)} />

        {error && <div className="msg msg-r">{error}</div>}

        <button className="btn btn-primary" onClick={handleSubmit}
          disabled={loading}>
          {loading ? '🔄 Submitting...' : '✅ Submit Feedback'}
        </button>

        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          ← Skip
        </button>
      </div>
    </div>
  );
}