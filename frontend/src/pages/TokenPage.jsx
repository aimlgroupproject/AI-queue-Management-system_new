import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { getTokenStatus, getLiveQueue } from '../api';

export default function TokenPage() {
    const [tokenData, setTokenData] = useState(null);
    const [liveStatus, setLiveStatus] = useState(null);
    const [liveQueue, setLiveQueue] = useState(null);
    var navigate = useNavigate();
    var visitorName = localStorage.getItem('visitor_name');

    useEffect(function() {
        var data = localStorage.getItem('token_data');
        if (!data) { navigate('/'); return; }
        var parsed = JSON.parse(data);
        setTokenData(parsed);

        getTokenStatus(parsed.token).then(setLiveStatus).catch(function() {});
        getLiveQueue().then(setLiveQueue).catch(function() {});

        var poll = setInterval(function() {
            getTokenStatus(parsed.token).then(setLiveStatus).catch(function() {});
            getLiveQueue().then(setLiveQueue).catch(function() {});
        }, 10000);
        return function() { clearInterval(poll); };
    }, [navigate]);

    if (!tokenData) return (
        <div style={s.page}>
            <div style={s.loadWrap}>
                <div style={s.spinner}></div>
                <div style={{ color: '#6b7280', fontSize: '0.82rem' }}>Loading token...</div>
            </div>
        </div>
    );

    var isCompleted = liveStatus && liveStatus.status === 'completed';
    var waitingAhead = liveStatus ? liveStatus.waiting_ahead : tokenData.position - 1;
    var eta = liveStatus ? liveStatus.eta_minutes : tokenData.eta_minutes;
    var dept = liveStatus ? liveStatus.department : tokenData.department;
    var displayName = tokenData.student_name || visitorName || 'Guest';
    var myToken = tokenData.token;

    return (
        <div style={s.page}>
            <div style={s.glow}></div>

            <div style={s.nav}>
                <div style={s.navLeft}>
                    <div style={s.logoBox}>⚡</div>
                    <div>
                        <div style={s.logoText}>{displayName}</div>
                        <div style={s.logoSub}>{tokenData.service}</div>
                    </div>
                </div>
                {tokenData.queue_type === 'visitor' && (
                    <span style={s.vBadge}>VISITOR</span>
                )}
            </div>

            <div style={s.tokenHero}>
                <div style={s.tokenGlow}></div>
                <div style={s.tokenEyebrow}>YOUR TOKEN</div>
                <div style={s.tokenNum}>{tokenData.token}</div>
                <div style={s.tokenService}>{tokenData.service}</div>
                <div style={s.pillRow}>
                    {isCompleted ? (
                        <span style={s.pillDone}>✅ Your turn — Go to counter now</span>
                    ) : (
                        <>
                            <span style={s.pillEta}>⏱ ~{eta} min</span>
                            <span style={s.pillPos}>#{waitingAhead + 1} in line</span>
                        </>
                    )}
                </div>
            </div>

            <div style={s.qrWrap}>
                <QRCodeSVG
                    value={'DYPatil|T:' + tokenData.token + '|' + tokenData.service}
                    size={120}
                    bgColor="#050510"
                    fgColor="#818cf8"
                    level="H"
                />
                <div style={s.qrText}>Show QR at counter</div>
            </div>

            {dept && (
                <div style={s.locCard}>
                    <div style={s.locIcon}>{dept.emoji || '📍'}</div>
                    <div>
                        <div style={s.locTitle}>Where to go</div>
                        <div style={s.locName}>{dept.name}</div>
                        <div style={s.locAddr}>{dept.location}</div>
                    </div>
                </div>
            )}

            {liveQueue && !isCompleted && (
                <div style={s.liveCard}>
                    <div style={s.liveTop}>
                        <div style={s.liveLeft}>
                            <span style={s.liveDot}></span>
                            <span style={s.liveLabel}>LIVE QUEUE</span>
                        </div>
                        <span style={s.liveCount}>{liveQueue.total_waiting} waiting</span>
                    </div>

                    {liveQueue.now_serving && (
                        <div style={s.nowServing}>
                            <span style={s.nowLabel}>NOW SERVING</span>
                            <span style={s.nowToken}>#{liveQueue.now_serving}</span>
                        </div>
                    )}

                    {liveQueue.queue.slice(0, 6).map(function(q) {
                        var isMe = q.token === myToken;
                        return (
                            <div key={q.token} style={{
                                ...s.qRow,
                                borderColor: isMe ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.03)',
                                background: isMe ? 'rgba(99,102,241,0.04)' : 'rgba(255,255,255,0.015)'
                            }}>
                                <div>
                                    <span style={s.qToken}>#{q.token}</span>
                                    {isMe && <span style={s.youBadge}>YOU</span>}
                                    <div style={s.qService}>{q.service}</div>
                                </div>
                                <span style={s.qEta}>~{q.eta_minutes}m</span>
                            </div>
                        );
                    })}
                </div>
            )}

            {!isCompleted && (
                <div style={s.infoAlert}>
                    📱 Auto-refreshes every 10 seconds. SMS when your turn is next.
                </div>
            )}

            {isCompleted && (
                <>
                    <div style={s.successAlert}>🎉 Service complete! Rate your experience below.</div>
                    <button style={s.primaryBtn} onClick={function() {
                        navigate('/feedback?token=' + tokenData.queue_id + '&dept=' + tokenData.service);
                    }}>
                        ⭐ Rate Experience
                    </button>
                </>
            )}

            <button style={s.secBtn} onClick={function() {
                localStorage.removeItem('token_data');
                navigate('/');
            }}>
                ← Back to Home
            </button>
        </div>
    );
}

var s = {
    page: { maxWidth: '460px', margin: '0 auto', padding: '0 18px 80px', minHeight: '100vh', position: 'relative' },
    glow: { position: 'fixed', top: '-200px', left: '50%', transform: 'translateX(-50%)', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 65%)', pointerEvents: 'none' },
    nav: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 0', position: 'relative', zIndex: 1 },
    navLeft: { display: 'flex', alignItems: 'center', gap: '10px' },
    logoBox: { width: '36px', height: '36px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', boxShadow: '0 4px 12px rgba(99,102,241,0.3)' },
    logoText: { fontSize: '0.95rem', fontWeight: '700', color: '#f1f5f9' },
    logoSub: { fontSize: '0.65rem', color: '#6b7280' },
    vBadge: { fontSize: '0.58rem', fontWeight: '800', padding: '3px 10px', background: 'rgba(249,115,22,0.08)', color: '#fb923c', borderRadius: '999px', border: '1px solid rgba(249,115,22,0.15)', letterSpacing: '0.06em' },
    tokenHero: { background: 'linear-gradient(150deg, #0d0a2a 0%, #0a1030 40%, #071020 100%)', border: '1.5px solid rgba(99,102,241,0.2)', borderRadius: '24px', padding: '40px 24px', textAlign: 'center', margin: '10px 0 16px', position: 'relative', overflow: 'hidden', boxShadow: '0 0 60px rgba(99,102,241,0.08)' },
    tokenGlow: { position: 'absolute', top: '-60px', left: '-60px', width: '200px', height: '200px', background: 'radial-gradient(circle, rgba(99,102,241,0.08), transparent 70%)', pointerEvents: 'none' },
    tokenEyebrow: { fontSize: '0.6rem', fontWeight: '800', color: '#4b5563', letterSpacing: '0.2em', marginBottom: '8px', position: 'relative' },
    tokenNum: { fontSize: '5rem', fontWeight: '800', background: 'linear-gradient(135deg, #c4b5fd, #93c5fd)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: '1', position: 'relative' },
    tokenService: { fontSize: '0.88rem', fontWeight: '700', color: '#60a5fa', margin: '12px 0', position: 'relative' },
    pillRow: { display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '12px', position: 'relative' },
    pillEta: { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '8px 18px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: '700', background: 'rgba(16,185,129,0.08)', color: '#34d399', border: '1px solid rgba(16,185,129,0.15)' },
    pillPos: { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '8px 18px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: '700', background: 'rgba(99,102,241,0.08)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.15)' },
    pillDone: { display: 'inline-flex', padding: '10px 22px', borderRadius: '999px', fontSize: '0.85rem', fontWeight: '700', background: 'rgba(16,185,129,0.1)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' },
    qrWrap: { textAlign: 'center', margin: '0 0 16px', padding: '20px', background: 'rgba(255,255,255,0.015)', borderRadius: '18px', border: '1px solid rgba(255,255,255,0.04)' },
    qrText: { fontSize: '0.68rem', color: '#4b5563', marginTop: '8px' },
    locCard: { display: 'flex', gap: '14px', padding: '16px', background: 'rgba(59,130,246,0.03)', border: '1px solid rgba(59,130,246,0.1)', borderRadius: '14px', marginBottom: '14px' },
    locIcon: { width: '40px', height: '40px', background: 'rgba(59,130,246,0.06)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', flexShrink: 0 },
    locTitle: { fontSize: '0.65rem', fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' },
    locName: { fontSize: '0.85rem', fontWeight: '700', color: '#e2e8f0', marginTop: '2px' },
    locAddr: { fontSize: '0.73rem', color: '#9ca3af', marginTop: '2px' },
    liveCard: { background: 'rgba(10,10,30,0.8)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '16px', padding: '16px', marginBottom: '14px' },
    liveTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' },
    liveLeft: { display: 'flex', alignItems: 'center', gap: '7px' },
    liveDot: { width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444', display: 'inline-block' },
    liveLabel: { fontSize: '0.6rem', fontWeight: '800', color: '#ef4444', letterSpacing: '0.08em' },
    liveCount: { fontSize: '0.68rem', fontWeight: '600', color: '#6b7280', background: 'rgba(255,255,255,0.03)', padding: '3px 10px', borderRadius: '999px' },
    nowServing: { background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.1)', borderRadius: '10px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' },
    nowLabel: { fontSize: '0.6rem', fontWeight: '800', color: '#34d399', letterSpacing: '0.06em' },
    nowToken: { fontSize: '1rem', fontWeight: '800', color: '#34d399' },
    qRow: { border: '1px solid', borderRadius: '10px', padding: '10px 14px', marginBottom: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    qToken: { fontSize: '0.82rem', fontWeight: '700', color: '#e2e8f0' },
    youBadge: { fontSize: '0.55rem', fontWeight: '800', padding: '1px 7px', background: 'rgba(99,102,241,0.1)', color: '#818cf8', borderRadius: '999px', border: '1px solid rgba(99,102,241,0.15)', marginLeft: '6px' },
    qService: { fontSize: '0.66rem', color: '#6b7280', marginTop: '1px' },
    qEta: { fontSize: '0.72rem', fontWeight: '600', color: '#9ca3af' },
    infoAlert: { background: 'rgba(59,130,246,0.04)', border: '1px solid rgba(59,130,246,0.1)', borderRadius: '12px', padding: '13px 16px', color: '#60a5fa', fontSize: '0.78rem', textAlign: 'center', marginBottom: '12px' },
    successAlert: { background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.12)', borderRadius: '12px', padding: '13px 16px', color: '#34d399', fontSize: '0.8rem', textAlign: 'center', marginBottom: '12px' },
    primaryBtn: { width: '100%', padding: '16px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', border: 'none', borderRadius: '14px', color: 'white', fontSize: '0.92rem', fontWeight: '700', fontFamily: 'inherit', cursor: 'pointer', boxShadow: '0 4px 20px rgba(99,102,241,0.3)', marginBottom: '8px' },
    secBtn: { width: '100%', padding: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '14px', color: '#9ca3af', fontSize: '0.85rem', fontWeight: '600', fontFamily: 'inherit', cursor: 'pointer' },
    loadWrap: { textAlign: 'center', paddingTop: '120px' },
    spinner: { width: '32px', height: '32px', border: '2.5px solid rgba(255,255,255,0.06)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.7s linear infinite', margin: '0 auto 14px' }
};