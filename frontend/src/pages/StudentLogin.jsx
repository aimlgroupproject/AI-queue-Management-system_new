import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStudent, getAnnouncements, getBestTime, getLiveQueue } from '../api';

export default function StudentLogin() {
    const [enrollment, setEnrollment] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [announcements, setAnnouncements] = useState([]);
    const [bestTime, setBestTime] = useState(null);
    const [liveQueue, setLiveQueue] = useState(null);
    var navigate = useNavigate();

    useEffect(function() {
        getAnnouncements().then(setAnnouncements).catch(function() {});
        getBestTime().then(setBestTime).catch(function() {});
        getLiveQueue().then(setLiveQueue).catch(function() {});
        var interval = setInterval(function() {
            getLiveQueue().then(setLiveQueue).catch(function() {});
        }, 12000);
        return function() { clearInterval(interval); };
    }, []);

    var handleLogin = async function() {
        if (!enrollment.trim()) { setError('Enter your enrollment number'); return; }
        setLoading(true);
        setError('');
        try {
            var student = await getStudent(enrollment.trim().toUpperCase());
            localStorage.setItem('student', JSON.stringify(student));
            localStorage.setItem('enrollment', enrollment.trim().toUpperCase());
            navigate('/join');
        } catch (e) {
            setError(e.message || 'Student not found');
        }
        setLoading(false);
    };

    var hour = new Date().getHours();
    var greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

    return (
        <div style={styles.page}>
            <div style={styles.glow}></div>
            <div style={styles.glow2}></div>

            <div style={styles.nav}>
                <div style={styles.navLeft}>
                    <div style={styles.logoBox}>⚡</div>
                    <div>
                        <div style={styles.logoText}>SmartQueue</div>
                        <div style={styles.logoSub}>D.Y. Patil College</div>
                    </div>
                </div>
                <div style={styles.navRight}>
                    <button style={styles.navBtn} onClick={function() { navigate('/departments'); }}>
                        🏢 Campus
                    </button>
                    <button style={styles.navBtn} onClick={function() { navigate('/admin/login'); }}>
                        🔐
                    </button>
                </div>
            </div>

            <div style={styles.hero}>
                <div style={styles.heroEmoji}>👋</div>
                <h1 style={styles.heroTitle}>{greeting}</h1>
                <p style={styles.heroSub}>Skip the physical queue. Join digitally.</p>
            </div>

            {announcements.slice(0, 2).map(function(a) {
                return (
                    <div key={a.id} style={{
                        ...styles.notice,
                        borderColor: a.priority === 'high' ? 'rgba(239,68,68,0.2)' : 'rgba(99,102,241,0.15)',
                        background: a.priority === 'high'
                            ? 'linear-gradient(135deg, rgba(239,68,68,0.04), rgba(249,115,22,0.02))'
                            : 'linear-gradient(135deg, rgba(99,102,241,0.04), rgba(59,130,246,0.02))'
                    }}>
                        <div style={{
                            ...styles.noticeBadge,
                            background: a.priority === 'high' ? 'rgba(239,68,68,0.1)' : 'rgba(99,102,241,0.1)',
                            color: a.priority === 'high' ? '#f87171' : '#818cf8'
                        }}>
                            {a.priority === 'high' ? '⚠ IMPORTANT' : '📌 NOTICE'}
                        </div>
                        <div style={styles.noticeTitle}>{a.title}</div>
                        <div style={styles.noticeMsg}>{a.message}</div>
                    </div>
                );
            })}

            {bestTime && bestTime.suggestion && (
                <div style={styles.insightCard}>
                    <div style={styles.insightTop}>
                        <div style={styles.insightIcon}>🧠</div>
                        <span style={styles.insightLabel}>AI RECOMMENDATION</span>
                    </div>
                    <div style={styles.insightText}>{bestTime.suggestion}</div>
                    <div style={styles.chipRow}>
                        {bestTime.best_hours && bestTime.best_hours.map(function(h, i) {
                            return <span key={i} style={styles.chipGreen}>✓ {h}</span>;
                        })}
                        {bestTime.avoid_hours && bestTime.avoid_hours.slice(0, 2).map(function(h, i) {
                            return <span key={i} style={styles.chipRed}>✗ {h}</span>;
                        })}
                    </div>
                    {bestTime.current_load && bestTime.current_load !== 'unknown' && (
                        <div style={{
                            ...styles.crowdRow,
                            color: bestTime.current_load === 'low' ? '#34d399' :
                                bestTime.current_load === 'medium' ? '#fbbf24' : '#f87171'
                        }}>
                            <span style={{
                                ...styles.crowdDot,
                                background: bestTime.current_load === 'low' ? '#10b981' :
                                    bestTime.current_load === 'medium' ? '#f59e0b' : '#ef4444'
                            }}></span>
                            {bestTime.current_load === 'low' && 'Low crowd right now — great time!'}
                            {bestTime.current_load === 'medium' && 'Moderate crowd — some wait expected'}
                            {bestTime.current_load === 'high' && 'Busy now — consider coming later'}
                        </div>
                    )}
                </div>
            )}

            {liveQueue && (
                <div style={styles.liveCard}>
                    <div style={styles.liveTop}>
                        <div style={styles.liveTopLeft}>
                            <span style={styles.liveDot}></span>
                            <span style={styles.liveLabel}>LIVE QUEUE</span>
                        </div>
                        <span style={styles.liveCount}>{liveQueue.total_waiting} waiting</span>
                    </div>

                    {liveQueue.now_serving && (
                        <div style={styles.nowServing}>
                            <span style={styles.nowLabel}>NOW SERVING</span>
                            <span style={styles.nowToken}>#{liveQueue.now_serving}</span>
                        </div>
                    )}

                    {liveQueue.queue.slice(0, 4).map(function(q) {
                        return (
                            <div key={q.token} style={styles.queueRow}>
                                <div>
                                    <div style={styles.queueToken}>Token #{q.token}</div>
                                    <div style={styles.queueService}>{q.service}</div>
                                </div>
                                <div style={styles.queueEta}>~{q.eta_minutes}m</div>
                            </div>
                        );
                    })}

                    {liveQueue.total_waiting === 0 && (
                        <div style={styles.emptyQueue}>
                            ✨ No queue right now — walk straight in!
                        </div>
                    )}

                    {liveQueue.total_waiting > 4 && (
                        <div style={styles.moreText}>+{liveQueue.total_waiting - 4} more waiting</div>
                    )}

                    <div style={styles.todayDone}>
                        {liveQueue.completed_today} students served today
                    </div>
                </div>
            )}

            <div style={styles.loginCard}>
                <div style={styles.loginCardGlow}></div>
                <div style={styles.cardLabel}>ENROLLMENT NUMBER</div>
                <input
                    style={styles.input}
                    placeholder="e.g. DY2021001"
                    value={enrollment}
                    onChange={function(e) { setEnrollment(e.target.value); }}
                    onKeyDown={function(e) { if (e.key === 'Enter') handleLogin(); }}
                    autoFocus
                />
                {error && <div style={styles.errorBox}>{error}</div>}
                <button style={styles.primaryBtn} onClick={handleLogin} disabled={loading}>
                    {loading ? 'Verifying...' : 'Join Queue →'}
                </button>
            </div>

            <button style={styles.visitorBtn} onClick={function() { navigate('/visitor'); }}>
                <span style={styles.visitorIcon}>🆕</span>
                <div>
                    <div style={styles.visitorTitle}>New to campus?</div>
                    <div style={styles.visitorSub}>Join queue without enrollment number</div>
                </div>
                <span style={styles.visitorArrow}>→</span>
            </button>

            <div style={styles.footer}>
                SmartQueue v2.0 · AI-Powered Queue Management
                <br />D.Y. Patil College of Engineering, Pune
            </div>
        </div>
    );
}

var styles = {
    page: {
        maxWidth: '460px',
        margin: '0 auto',
        padding: '0 18px 80px',
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden'
    },
    glow: {
        position: 'fixed',
        top: '-250px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '700px',
        height: '700px',
        background: 'radial-gradient(circle, rgba(99,102,241,0.07) 0%, transparent 65%)',
        pointerEvents: 'none',
        zIndex: 0
    },
    glow2: {
        position: 'fixed',
        bottom: '-300px',
        right: '-200px',
        width: '500px',
        height: '500px',
        background: 'radial-gradient(circle, rgba(16,185,129,0.04) 0%, transparent 65%)',
        pointerEvents: 'none',
        zIndex: 0
    },
    nav: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '18px 0',
        position: 'relative',
        zIndex: 1
    },
    navLeft: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
    },
    logoBox: {
        width: '38px',
        height: '38px',
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        borderRadius: '11px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '1.1rem',
        boxShadow: '0 4px 15px rgba(99,102,241,0.3)'
    },
    logoText: {
        fontSize: '1.05rem',
        fontWeight: '800',
        color: '#f1f5f9',
        letterSpacing: '-0.03em'
    },
    logoSub: {
        fontSize: '0.62rem',
        color: '#4b5563',
        fontWeight: '500',
        marginTop: '-1px'
    },
    navRight: {
        display: 'flex',
        gap: '6px'
    },
    navBtn: {
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: '999px',
        padding: '7px 13px',
        color: '#9ca3af',
        fontSize: '0.7rem',
        fontWeight: '600',
        cursor: 'pointer',
        fontFamily: 'inherit',
        transition: 'all 0.2s'
    },
    hero: {
        padding: '28px 0 20px',
        position: 'relative',
        zIndex: 1
    },
    heroEmoji: {
        fontSize: '2.2rem',
        marginBottom: '8px'
    },
    heroTitle: {
        fontSize: '1.8rem',
        fontWeight: '800',
        color: '#f8fafc',
        letterSpacing: '-0.04em',
        lineHeight: '1.1',
        marginBottom: '6px'
    },
    heroSub: {
        fontSize: '0.88rem',
        color: '#6b7280',
        fontWeight: '400'
    },
    notice: {
        border: '1px solid',
        borderRadius: '14px',
        padding: '14px 16px',
        marginBottom: '10px',
        position: 'relative',
        zIndex: 1
    },
    noticeBadge: {
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '0.58rem',
        fontWeight: '800',
        letterSpacing: '0.06em',
        marginBottom: '6px'
    },
    noticeTitle: {
        fontSize: '0.82rem',
        fontWeight: '700',
        color: '#e2e8f0',
        marginBottom: '2px'
    },
    noticeMsg: {
        fontSize: '0.73rem',
        color: '#9ca3af',
        lineHeight: '1.45'
    },
    insightCard: {
        background: 'linear-gradient(145deg, rgba(16,185,129,0.04), rgba(6,182,212,0.02))',
        border: '1px solid rgba(16,185,129,0.1)',
        borderRadius: '18px',
        padding: '18px 18px',
        marginBottom: '14px',
        position: 'relative',
        zIndex: 1
    },
    insightTop: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '10px'
    },
    insightIcon: {
        width: '28px',
        height: '28px',
        background: 'rgba(16,185,129,0.08)',
        borderRadius: '8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '0.85rem'
    },
    insightLabel: {
        fontSize: '0.62rem',
        fontWeight: '800',
        color: '#34d399',
        letterSpacing: '0.08em'
    },
    insightText: {
        fontSize: '0.8rem',
        color: '#94a3b8',
        lineHeight: '1.5',
        marginBottom: '10px'
    },
    chipRow: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '5px'
    },
    chipGreen: {
        fontSize: '0.66rem',
        fontWeight: '700',
        padding: '3px 11px',
        borderRadius: '999px',
        background: 'rgba(16,185,129,0.08)',
        color: '#34d399',
        border: '1px solid rgba(16,185,129,0.15)'
    },
    chipRed: {
        fontSize: '0.66rem',
        fontWeight: '700',
        padding: '3px 11px',
        borderRadius: '999px',
        background: 'rgba(239,68,68,0.06)',
        color: '#f87171',
        border: '1px solid rgba(239,68,68,0.12)'
    },
    crowdRow: {
        marginTop: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '0.75rem',
        fontWeight: '600'
    },
    crowdDot: {
        width: '7px',
        height: '7px',
        borderRadius: '50%',
        display: 'inline-block',
        animation: 'pulse 2s infinite'
    },
    liveCard: {
        background: 'linear-gradient(145deg, rgba(15,15,40,0.8), rgba(10,10,30,0.9))',
        border: '1px solid rgba(255,255,255,0.05)',
        borderRadius: '18px',
        padding: '18px',
        marginBottom: '14px',
        position: 'relative',
        zIndex: 1
    },
    liveTop: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '12px'
    },
    liveTopLeft: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
    },
    liveDot: {
        width: '7px',
        height: '7px',
        borderRadius: '50%',
        background: '#ef4444',
        display: 'inline-block',
        animation: 'pulse 1.5s infinite'
    },
    liveLabel: {
        fontSize: '0.65rem',
        fontWeight: '800',
        color: '#ef4444',
        letterSpacing: '0.08em'
    },
    liveCount: {
        fontSize: '0.7rem',
        fontWeight: '600',
        color: '#6b7280',
        background: 'rgba(255,255,255,0.04)',
        padding: '4px 12px',
        borderRadius: '999px',
        border: '1px solid rgba(255,255,255,0.05)'
    },
    nowServing: {
        background: 'rgba(16,185,129,0.06)',
        border: '1px solid rgba(16,185,129,0.12)',
        borderRadius: '12px',
        padding: '12px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '8px'
    },
    nowLabel: {
        fontSize: '0.65rem',
        fontWeight: '800',
        color: '#34d399',
        letterSpacing: '0.06em'
    },
    nowToken: {
        fontSize: '1.05rem',
        fontWeight: '800',
        color: '#34d399'
    },
    queueRow: {
        background: 'rgba(255,255,255,0.02)',
        border: '1px solid rgba(255,255,255,0.03)',
        borderRadius: '10px',
        padding: '10px 14px',
        marginBottom: '5px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    queueToken: {
        fontSize: '0.85rem',
        fontWeight: '700',
        color: '#e2e8f0'
    },
    queueService: {
        fontSize: '0.68rem',
        color: '#6b7280',
        marginTop: '1px'
    },
    queueEta: {
        fontSize: '0.75rem',
        fontWeight: '600',
        color: '#9ca3af'
    },
    emptyQueue: {
        textAlign: 'center',
        fontSize: '0.82rem',
        color: '#34d399',
        padding: '20px 0',
        fontWeight: '500'
    },
    moreText: {
        textAlign: 'center',
        fontSize: '0.7rem',
        color: '#4b5563',
        padding: '6px 0'
    },
    todayDone: {
        textAlign: 'center',
        fontSize: '0.68rem',
        color: '#4b5563',
        paddingTop: '8px',
        borderTop: '1px solid rgba(255,255,255,0.03)',
        marginTop: '8px'
    },
    loginCard: {
        background: 'linear-gradient(145deg, rgba(20,20,50,0.9), rgba(15,15,40,0.95))',
        border: '1.5px solid rgba(99,102,241,0.2)',
        borderRadius: '22px',
        padding: '28px 22px',
        marginBottom: '14px',
        position: 'relative',
        zIndex: 1,
        overflow: 'hidden',
        boxShadow: '0 0 50px rgba(99,102,241,0.06)'
    },
    loginCardGlow: {
        position: 'absolute',
        top: '-40px',
        right: '-40px',
        width: '120px',
        height: '120px',
        background: 'radial-gradient(circle, rgba(99,102,241,0.1), transparent 70%)',
        pointerEvents: 'none'
    },
    cardLabel: {
        fontSize: '0.65rem',
        fontWeight: '800',
        color: '#6b7280',
        letterSpacing: '0.12em',
        marginBottom: '10px'
    },
    input: {
        width: '100%',
        padding: '16px 18px',
        background: 'rgba(0,0,0,0.3)',
        border: '1.5px solid rgba(255,255,255,0.06)',
        borderRadius: '14px',
        color: '#f1f5f9',
        fontSize: '1.05rem',
        fontFamily: 'inherit',
        fontWeight: '700',
        outline: 'none',
        marginBottom: '14px',
        letterSpacing: '0.03em',
        transition: 'all 0.2s',
        boxSizing: 'border-box'
    },
    errorBox: {
        background: 'rgba(239,68,68,0.06)',
        border: '1px solid rgba(239,68,68,0.12)',
        borderRadius: '12px',
        padding: '12px 16px',
        color: '#f87171',
        fontSize: '0.8rem',
        fontWeight: '500',
        marginBottom: '12px',
        textAlign: 'center'
    },
    primaryBtn: {
        width: '100%',
        padding: '16px',
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        border: 'none',
        borderRadius: '14px',
        color: 'white',
        fontSize: '0.95rem',
        fontWeight: '700',
        fontFamily: 'inherit',
        cursor: 'pointer',
        boxShadow: '0 4px 25px rgba(99,102,241,0.35)',
        transition: 'all 0.2s',
        letterSpacing: '-0.01em'
    },
    visitorBtn: {
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
        padding: '16px 18px',
        background: 'linear-gradient(145deg, rgba(249,115,22,0.05), rgba(234,88,12,0.02))',
        border: '1px solid rgba(249,115,22,0.12)',
        borderRadius: '16px',
        cursor: 'pointer',
        fontFamily: 'inherit',
        marginBottom: '14px',
        position: 'relative',
        zIndex: 1,
        textAlign: 'left',
        transition: 'all 0.2s'
    },
    visitorIcon: {
        fontSize: '1.4rem',
        flexShrink: 0
    },
    visitorTitle: {
        fontSize: '0.85rem',
        fontWeight: '700',
        color: '#fb923c'
    },
    visitorSub: {
        fontSize: '0.7rem',
        color: '#9ca3af',
        marginTop: '1px'
    },
    visitorArrow: {
        marginLeft: 'auto',
        color: '#fb923c',
        fontSize: '1.1rem',
        fontWeight: '300'
    },
    footer: {
        textAlign: 'center',
        padding: '30px 0',
        color: '#374151',
        fontSize: '0.62rem',
        fontWeight: '500',
        position: 'relative',
        zIndex: 1,
        lineHeight: '1.6'
    }
};