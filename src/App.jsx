import { useEffect, useRef, useState } from 'react';
import { beginLogin, handleRedirect, readListeningData } from './spotify.js';
import { renderFortuneCard } from './fortuneCard.js';

const READING_LINES = [
  'gazing into your streams...',
  'the genres are aligning...',
  'ooh. interesting choices...',
  'your aura is loading...',
];

export default function App() {
  // phase: 'idle' | 'reading' | 'revealed' | 'error'
  const [phase, setPhase] = useState('idle');
  const [line, setLine] = useState(READING_LINES[0]);
  const [fortune, setFortune] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const cardBlobRef = useRef(null);

  // Rotate the oracle's murmurs while reading
  useEffect(() => {
    if (phase !== 'reading') return;
    let i = 0;
    const t = setInterval(() => {
      i = (i + 1) % READING_LINES.length;
      setLine(READING_LINES[i]);
    }, 1800);
    return () => clearInterval(t);
  }, [phase]);

  // Handle the return trip from Spotify
  useEffect(() => {
    (async () => {
      try {
        const token = await handleRedirect();
        if (!token) return;
        setPhase('reading');
        const data = await readListeningData(token);
        setName(data.displayName);

        const res = await fetch('/api/fortune', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || 'The oracle is resting. Try again.');
        }
        const result = await res.json();

        // Pre-render the card so download/share is instant
        cardBlobRef.current = await renderFortuneCard(result, data.displayName);

        // Let the crystal ball have its moment
        setTimeout(() => {
          setFortune(result);
          setPhase('revealed');
        }, 1200);
      } catch (err) {
        setError(err.message);
        setPhase('error');
      }
    })();
  }, []);

  const downloadCard = () => {
    if (!cardBlobRef.current) return;
    const url = URL.createObjectURL(cardBlobRef.current);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pop-oracle-fortune.png';
    a.click();
    URL.revokeObjectURL(url);
  };

  const shareCard = async () => {
    if (!cardBlobRef.current) return;
    const file = new File([cardBlobRef.current], 'pop-oracle-fortune.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Pop Oracle has spoken' });
      } catch {
        /* user closed the share sheet — that's fine */
      }
    } else {
      downloadCard();
    }
  };

  const reset = () => {
    setFortune(null);
    setError('');
    setPhase('idle');
  };

  return (
    <div className="stage">
      <div className="booth">
        {/* Marquee */}
        <header className="marquee">
          <div className="marquee-heart">♥</div>
          <h1>POP ORACLE</h1>
          <p className="marquee-script">speaks</p>
          <span className="spark s1">✦</span>
          <span className="spark s2">✧</span>
          <span className="spark s3">★</span>
          <span className="spark s4">✦</span>
        </header>

        {/* Window */}
        <section className="window" aria-live="polite">
          <div className="curtain" />
          <div className="neon">ask anything ♡</div>

          {phase !== 'revealed' && (
            <div className={`ball-wrap ${phase === 'reading' ? 'is-reading' : ''}`}>
              <div className="ball">
                <span className="ball-text">
                  {phase === 'idle' && 'ur future looks iconic ♡'}
                  {phase === 'reading' && line}
                  {phase === 'error' && 'hmm...'}
                </span>
              </div>
              <div className="ball-base" />
            </div>
          )}

          {phase === 'revealed' && fortune && (
            <article className="fortune">
              <p className="fortune-eyebrow">{name}'s aura is</p>
              <h2
                className="fortune-name"
                style={{
                  background: `linear-gradient(100deg, ${fortune.auraColorA}, ${fortune.auraColorB})`,
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                {fortune.auraName}
              </h2>
              <p className="fortune-reading">{fortune.reading}</p>
              <p className="fortune-detail">
                <strong>main character moment:</strong> {fortune.mainCharacterMoment}
              </p>
              <p className="fortune-detail">
                <strong>lucky track:</strong> {fortune.luckyTrack}
              </p>
              <p className="fortune-affirmation">{fortune.affirmation}</p>
            </article>
          )}

          {phase === 'error' && (
            <div className="error-note">
              <p>{error}</p>
            </div>
          )}
        </section>

        {/* Control panel */}
        <footer className="panel">
          {phase === 'idle' && (
            <button className="tap-in" onClick={beginLogin}>
              <span className="tap-in-label">tap in</span>
              <span className="tap-in-sub">connect Spotify ♡</span>
            </button>
          )}

          {phase === 'reading' && <p className="panel-note">the oracle is reading you...</p>}

          {phase === 'revealed' && (
            <div className="panel-actions">
              <button className="btn primary" onClick={downloadCard}>
                save fortune card
              </button>
              <button className="btn" onClick={shareCard}>
                share to story
              </button>
              <button className="btn ghost" onClick={reset}>
                ask again
              </button>
            </div>
          )}

          {phase === 'error' && (
            <button className="tap-in" onClick={reset}>
              <span className="tap-in-label">try again</span>
            </button>
          )}
        </footer>
      </div>

      <p className="fineprint">good vibes only · reads your Spotify top artists & tracks · nothing is stored</p>
    </div>
  );
}
