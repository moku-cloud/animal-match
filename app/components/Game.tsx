'use client';

import { useState, useCallback } from 'react';

const ANIMALS = [
  { id: 'bear',   emoji: '🐻', name: 'くま' },
  { id: 'rabbit', emoji: '🐰', name: 'うさぎ' },
  { id: 'cat',    emoji: '🐱', name: 'ねこ' },
  { id: 'dog',    emoji: '🐶', name: 'いぬ' },
  { id: 'panda',  emoji: '🐼', name: 'ぱんだ' },
  { id: 'chick',  emoji: '🐥', name: 'ひよこ' },
] as const;

type AnimalId = (typeof ANIMALS)[number]['id'];
type Animal   = (typeof ANIMALS)[number];

// Per-animal pastel color tokens
const PALETTE: Record<AnimalId, { light: string; mid: string; border: string; glow: string }> = {
  bear:   { light: '#FFF0CC', mid: '#FFD880', border: '#F5B840', glow: 'rgba(245,184,64,0.45)'  },
  rabbit: { light: '#FFE0F0', mid: '#FFC0DE', border: '#FF80BC', glow: 'rgba(255,128,188,0.45)' },
  cat:    { light: '#FFE8D8', mid: '#FFCCA8', border: '#FF9860', glow: 'rgba(255,152,96,0.45)'  },
  dog:    { light: '#FFFAD0', mid: '#FFE888', border: '#FFD040', glow: 'rgba(255,208,64,0.45)'  },
  panda:  { light: '#F0F0F8', mid: '#D8D8EC', border: '#A8A8CC', glow: 'rgba(168,168,204,0.45)' },
  chick:  { light: '#EEFAD0', mid: '#D0EE88', border: '#A8D840', glow: 'rgba(168,216,64,0.45)'  },
};

interface ShelfSlot {
  uid:    number;
  animal: Animal;
  taken:  boolean; // stays in position, shown as empty hole
}

const SLOT_COUNT  = 7;
const MATCH_COUNT = 3;
const COLS        = 6;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createShelf(): ShelfSlot[] {
  const items: Animal[] = [];
  for (const animal of ANIMALS) {
    for (let i = 0; i < 3; i++) items.push(animal);
  }
  return shuffle(items).map((animal, uid) => ({ uid, animal, taken: false }));
}

function canClear(slots: (Animal | null)[]): boolean {
  const counts: Record<string, number> = {};
  for (const s of slots) {
    if (s) counts[s.id] = (counts[s.id] ?? 0) + 1;
  }
  return Object.values(counts).some((c) => c >= MATCH_COUNT);
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Game() {
  const [shelfSlots, setShelfSlots] = useState<ShelfSlot[]>(createShelf);
  const [slots,      setSlots]      = useState<(Animal | null)[]>(Array(SLOT_COUNT).fill(null));
  const [gameState,  setGameState]  = useState<'playing' | 'clear' | 'gameover'>('playing');
  const [score,      setScore]      = useState(0);

  const activeCount = shelfSlots.filter((s) => !s.taken).length;

  const handleTap = useCallback(
    (uid: number) => {
      if (gameState !== 'playing') return;

      const hit = shelfSlots.find((s) => s.uid === uid);
      if (!hit || hit.taken) return;

      const emptyIndex = slots.findIndex((s) => s === null);
      if (emptyIndex === -1) return;

      // Mark taken (keeps fixed position on shelf)
      const newShelf = shelfSlots.map((s) => s.uid === uid ? { ...s, taken: true } : s);

      let newSlots: (Animal | null)[] = [...slots];
      newSlots[emptyIndex] = hit.animal;

      // ── Triple-match check ──
      let didMatch = false;
      for (const animal of ANIMALS) {
        const indices = newSlots
          .map((s, i) => (s?.id === animal.id ? i : -1))
          .filter((i) => i !== -1);
        if (indices.length >= MATCH_COUNT) {
          indices.slice(0, MATCH_COUNT).forEach((i) => { newSlots[i] = null; });
          const filled = newSlots.filter(Boolean) as Animal[];
          newSlots = [...filled, ...Array(SLOT_COUNT - filled.length).fill(null)];
          didMatch = true;
        }
      }

      const newScore    = didMatch ? score + 10 : score;
      const filledCount = newSlots.filter(Boolean).length;
      const shelfEmpty  = newShelf.every((s) => s.taken);

      const next = () => { setShelfSlots(newShelf); setSlots(newSlots); setScore(newScore); };

      if (shelfEmpty && filledCount === 0)                      { next(); setGameState('clear');    return; }
      if (filledCount === SLOT_COUNT)                            { next(); setGameState('gameover'); return; }
      if (shelfEmpty && !canClear(newSlots))                    { next(); setGameState('gameover'); return; }

      next();
    },
    [shelfSlots, slots, gameState, score]
  );

  const restart = useCallback(() => {
    setShelfSlots(createShelf());
    setSlots(Array(SLOT_COUNT).fill(null));
    setGameState('playing');
    setScore(0);
  }, []);

  const filledCount   = slots.filter(Boolean).length;
  const slotsDisabled = filledCount >= SLOT_COUNT;

  // Split shelf into rows of COLS
  const rows: ShelfSlot[][] = [];
  for (let r = 0; r < shelfSlots.length; r += COLS) {
    rows.push(shelfSlots.slice(r, r + COLS));
  }

  return (
    <div
      style={{
        minHeight: '100svh',
        background: 'linear-gradient(170deg, #fde8ff 0%, #fff4fb 30%, #ede8ff 65%, #e8f0ff 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '24px 12px 36px',
      }}
    >
      {/* ── Title banner ── */}
      <div style={{
        background: 'linear-gradient(130deg, #ff8ecf, #c87cf8)',
        borderRadius: '28px',
        padding: '10px 30px',
        marginBottom: '6px',
        boxShadow: '0 6px 22px rgba(200,100,248,0.38), inset 0 1px 0 rgba(255,255,255,0.35)',
      }}>
        <h1 style={{
          margin: 0,
          color: '#fff',
          fontSize: '1.35rem',
          fontWeight: 900,
          letterSpacing: '0.06em',
          textShadow: '0 1px 5px rgba(0,0,0,0.22)',
        }}>
          🎀 どうぶつマッチ 🎀
        </h1>
      </div>

      <p style={{ color: '#b068d8', fontSize: '0.7rem', fontWeight: 600, marginBottom: '16px', letterSpacing: '0.04em' }}>
        同じどうぶつを3つ集めて消そう！
      </p>

      {/* ── Stats ── */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '18px' }}>
        {[
          { icon: '⭐', label: `スコア ${score}`,    colors: ['#fff0f8','#ffd8ee'], border: 'rgba(255,140,196,0.45)', text: '#d050a0' },
          { icon: '🪆', label: `残り ${activeCount}`, colors: ['#f4f0ff','#e4d8ff'], border: 'rgba(176,136,255,0.45)', text: '#8050c8' },
        ].map(({ icon, label, colors, border, text }) => (
          <div key={label} style={{
            background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`,
            borderRadius: '22px',
            padding: '7px 20px',
            border: `1.5px solid ${border}`,
            boxShadow: '0 3px 12px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
          }}>
            <span style={{ color: text, fontWeight: 800, fontSize: '0.82rem' }}>{icon} {label}</span>
          </div>
        ))}
      </div>

      {/* ══════════════════════════════════════
          Wooden shelf unit
      ══════════════════════════════════════ */}
      <div style={{
        width: '100%',
        maxWidth: '390px',
        marginBottom: '18px',
        borderRadius: '22px',
        overflow: 'hidden',
        border: '3px solid #7a4810',
        boxShadow: '0 12px 40px rgba(0,0,0,0.22), 0 2px 6px rgba(0,0,0,0.1)',
      }}>
        {/* Top frame */}
        <div style={{
          height: '18px',
          background: 'linear-gradient(to bottom, #c07828, #9a5a10, #7a4208)',
          boxShadow: 'inset 0 1px 0 rgba(255,200,100,0.35)',
        }} />

        {/* Back wall + item rows */}
        <div style={{
          background: `
            repeating-linear-gradient(90deg,
              transparent 0px, transparent 60px,
              rgba(160,110,40,0.07) 60px, rgba(160,110,40,0.07) 62px
            ),
            linear-gradient(175deg, #f5e2b8 0%, #e8d090 55%, #dcc070 100%)
          `,
          padding: '6px 12px 0',
        }}>
          {/* 棚ラベル */}
          <div style={{ textAlign: 'center', marginBottom: '8px' }}>
            <span style={{
              display: 'inline-block',
              background: 'linear-gradient(135deg, #a86820, #7a4808)',
              color: 'rgba(255,240,190,0.95)',
              fontSize: '0.6rem',
              fontWeight: 800,
              padding: '3px 14px',
              borderRadius: '12px',
              letterSpacing: '0.12em',
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
            }}>
              🏪 おもちゃ棚
            </span>
          </div>

          {rows.map((row, rowIdx) => (
            <div key={rowIdx}>
              {/* Item row */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                gap: '7px',
                padding: '6px 2px 8px',
              }}>
                {row.map((s) => {
                  const pal = PALETTE[s.animal.id];
                  return (
                    <button
                      key={s.uid}
                      onClick={() => handleTap(s.uid)}
                      disabled={s.taken || slotsDisabled || gameState !== 'playing'}
                      aria-label={s.taken ? undefined : s.animal.name}
                      className={!s.taken ? 'active:scale-90 hover:scale-110' : ''}
                      style={{
                        aspectRatio: '1',
                        padding: 0,
                        borderRadius: '14px',
                        border: s.taken
                          ? '2px dashed rgba(140,100,40,0.2)'
                          : `2px solid ${pal.border}`,
                        background: s.taken
                          ? 'rgba(180,140,70,0.1)'
                          : `linear-gradient(145deg, ${pal.light}, ${pal.mid})`,
                        boxShadow: s.taken
                          ? 'inset 0 2px 6px rgba(0,0,0,0.09)'
                          : `0 5px 12px ${pal.glow}, 0 2px 3px rgba(0,0,0,0.07), inset 0 1px 2px rgba(255,255,255,0.85)`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.55rem',
                        cursor: s.taken ? 'default' : 'pointer',
                        transition: 'transform 0.1s ease, box-shadow 0.15s ease',
                        lineHeight: 1,
                      }}
                    >
                      {!s.taken && s.animal.emoji}
                    </button>
                  );
                })}
              </div>

              {/* Shelf plank */}
              <div style={{
                height: '15px',
                background: 'linear-gradient(to bottom, #cb8030 0%, #a86020 45%, #865010 100%)',
                borderRadius: '4px',
                margin: '0 -4px 8px',
                position: 'relative',
                boxShadow: '0 5px 10px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,200,90,0.4), inset 0 -1px 0 rgba(0,0,0,0.15)',
              }}>
                {/* Wood grain streaks */}
                <div style={{ position: 'absolute', top: '4px', left: '8%',  right: '20%', height: '2px', background: 'rgba(255,210,100,0.18)', borderRadius: '1px' }} />
                <div style={{ position: 'absolute', top: '9px', left: '15%', right: '8%',  height: '1px', background: 'rgba(0,0,0,0.09)',      borderRadius: '1px' }} />
              </div>
            </div>
          ))}

          <div style={{ height: '4px' }} />
        </div>

        {/* Bottom rail */}
        <div style={{
          height: '18px',
          background: 'linear-gradient(to bottom, #865010, #5a3008)',
          boxShadow: 'inset 0 1px 0 rgba(255,180,60,0.2)',
        }} />
      </div>

      {/* ══════════════════════════════════════
          Slot tray
      ══════════════════════════════════════ */}
      <div style={{
        width: '100%',
        maxWidth: '390px',
        background: 'linear-gradient(145deg, #f2e8ff, #e2d4fe)',
        borderRadius: '22px',
        padding: '14px',
        border: '2px solid rgba(196,160,255,0.5)',
        boxShadow: '0 8px 28px rgba(160,100,240,0.18), inset 0 1px 0 rgba(255,255,255,0.7)',
      }}>
        <p style={{
          textAlign: 'center',
          color: '#8858c8',
          fontSize: '0.7rem',
          fontWeight: 800,
          letterSpacing: '0.06em',
          marginBottom: '10px',
        }}>
          🎯 スロット {filledCount} / {SLOT_COUNT}
        </p>

        <div style={{ display: 'flex', gap: '5px' }}>
          {slots.map((slot, i) => {
            const pal = slot ? PALETTE[slot.id] : null;
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  aspectRatio: '1',
                  borderRadius: '13px',
                  background: pal
                    ? `linear-gradient(145deg, ${pal.light}, ${pal.mid})`
                    : 'rgba(160,120,230,0.07)',
                  border: pal
                    ? `2px solid ${pal.border}`
                    : '2px dashed rgba(172,132,230,0.38)',
                  boxShadow: pal
                    ? `0 4px 10px ${pal.glow}, inset 0 1px 2px rgba(255,255,255,0.85)`
                    : 'inset 0 2px 6px rgba(0,0,0,0.07)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  transition: 'all 0.18s ease',
                }}
              >
                {slot?.emoji}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Hint ── */}
      <div style={{ marginTop: '14px', textAlign: 'center', lineHeight: 1.8 }}>
        <p style={{ color: '#b870d0', fontSize: '0.67rem', opacity: 0.85 }}>同じどうぶつが3つ揃ったら消えます</p>
        <p style={{ color: '#8888c0', fontSize: '0.67rem', opacity: 0.85 }}>スロットが{SLOT_COUNT}つ全部埋まったらゲームオーバー</p>
      </div>

      {/* ══════════════════════════════════════
          Result overlay
      ══════════════════════════════════════ */}
      {gameState !== 'playing' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(60,20,100,0.48)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
          padding: '16px',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '32px',
            padding: '40px 28px 32px',
            textAlign: 'center',
            boxShadow: '0 24px 70px rgba(0,0,0,0.22)',
            width: '100%',
            maxWidth: '300px',
          }}>
            {gameState === 'clear' ? (
              <>
                <div style={{ fontSize: '4.5rem', marginBottom: '10px' }}>🎉</div>
                <h2 style={{ margin: '0 0 8px', fontSize: '1.7rem', fontWeight: 900, color: '#a050e0' }}>クリア！</h2>
                <p style={{ margin: '0 0 4px', color: '#888', fontSize: '0.9rem' }}>
                  スコア: <strong style={{ color: '#a050e0' }}>{score}</strong>
                </p>
                <p style={{ margin: '0 0 26px', color: '#aaa', fontSize: '0.78rem' }}>すべてのお人形を消しました！</p>
              </>
            ) : (
              <>
                <div style={{ fontSize: '4.5rem', marginBottom: '10px' }}>😢</div>
                <h2 style={{ margin: '0 0 10px', fontSize: '1.7rem', fontWeight: 900, color: '#e05090' }}>ゲームオーバー</h2>
                <p style={{ margin: '0 0 26px', color: '#aaa', fontSize: '0.78rem' }}>スロットがいっぱいになりました</p>
              </>
            )}
            <button
              onClick={restart}
              style={{
                width: '100%',
                background: 'linear-gradient(130deg, #c050f0, #e05098)',
                color: '#fff',
                borderRadius: '100px',
                padding: '15px',
                fontSize: '1rem',
                fontWeight: 900,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 6px 22px rgba(196,80,200,0.42)',
                transition: 'opacity 0.15s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.88'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '1'; }}
            >
              もう一度あそぶ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
