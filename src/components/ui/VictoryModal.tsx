import { ARENAS } from "../../simulation/arenas";
import type { ArenaId, RobotHudSummary } from "../../simulation/types";
import { useGameStore } from "../../state/gameStore";
import { getTeamPalette } from "../../visuals/palette";

interface VictoryModalProps {
  onRematch: () => void;
  onSelectArena: (id: ArenaId) => void;
  onToggleAutoRestart: (enabled: boolean) => void;
}

function getMvp(robots: readonly RobotHudSummary[]): RobotHudSummary | null {
  let best: RobotHudSummary | null = null;
  let bestScore = -1;
  for (const r of robots) {
    const score = r.damageDealt + r.healingDone * 1.2 + r.kills * 120;
    if (score > bestScore) {
      bestScore = score;
      best = r;
    }
  }
  return best;
}

export function VictoryModal({
  onRematch,
  onSelectArena,
  onToggleAutoRestart,
}: VictoryModalProps) {
  const snapshot = useGameStore((s) => s.snapshot);
  const showStats = useGameStore((s) => s.showStats);
  const setShowStats = useGameStore((s) => s.setShowStats);
  const autoRestart = useGameStore((s) => s.autoRestart);
  const colorblind = useGameStore((s) => s.colorblind);

  if (!snapshot) return null;
  const isVictory = snapshot.phase === "victory";
  if (!isVictory && !showStats) return null;

  const palette = getTeamPalette(colorblind);
  const mvp = getMvp(snapshot.robots);
  const nextArenaIdx =
    (ARENAS.findIndex((a) => a.id === snapshot.arenaId) + 1) % ARENAS.length;
  const nextArena = ARENAS[nextArenaIdx];

  const title = isVictory
    ? snapshot.winner === "draw"
      ? "STALEMATE"
      : `${palette[snapshot.winner ?? "red"].label} VICTORY`
    : "COMBAT TELEMETRY";

  const accent =
    isVictory && snapshot.winner && snapshot.winner !== "draw"
      ? palette[snapshot.winner].glow
      : "#60a5fa";

  const countdownSec =
    snapshot.restartCountdownMs !== null
      ? Math.ceil(snapshot.restartCountdownMs / 1000)
      : null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="modal-card glass-panel">
        <div className="modal-header">
          <div>
            <h2 style={{ color: accent }}>{title}</h2>
            <p className="modal-sub">
              Seed #{snapshot.seed} · {(snapshot.elapsedMs / 1000).toFixed(1)}s
              {countdownSec !== null && isVictory
                ? ` · Next round in ${countdownSec}s`
                : ""}
            </p>
          </div>
          {!isVictory && (
            <button
              type="button"
              className="dock-btn compact"
              onClick={() => setShowStats(false)}
            >
              ✕ Close
            </button>
          )}
        </div>

        {mvp && (
          <div className="mvp-banner">
            <span className="mvp-tag">MVP</span>
            <strong>{mvp.id.toUpperCase()}</strong>
            <span>
              {mvp.kills} K · {mvp.damageDealt} DMG
              {mvp.healingDone > 0 ? ` · ${mvp.healingDone} HEAL` : ""}
            </span>
          </div>
        )}

        {/* oxlint-disable jsx-a11y/no-noninteractive-tabindex */}
        <div
          className="stats-table-wrap"
          role="region"
          aria-label="Combat telemetry table"
          tabIndex={0}
        >
          {/* oxlint-enable jsx-a11y/no-noninteractive-tabindex */}
          <table className="stats-table">
            <thead>
              <tr>
                <th>Unit</th>
                <th>Role</th>
                <th>HP</th>
                <th>Kills</th>
                <th>Damage</th>
                <th>Heal</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.robots.map((r) => (
                <tr key={r.id} className={r.alive ? "" : "unit-dead"}>
                  <td style={{ color: palette[r.team].glow }}>
                    {palette[r.team].symbol} {r.id}
                  </td>
                  <td className="cap">{r.role}</td>
                  <td>
                    {Math.round(r.hp)}/{r.maxHp}
                  </td>
                  <td>{r.kills}</td>
                  <td>{r.damageDealt}</td>
                  <td>{r.healingDone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="modal-actions">
          <label className="auto-toggle">
            <input
              type="checkbox"
              checked={autoRestart}
              onChange={(e) => onToggleAutoRestart(e.target.checked)}
            />
            Auto-restart
          </label>
          <div className="dock-group">
            <button
              type="button"
              className="dock-btn"
              onClick={() => onSelectArena(nextArena.id)}
            >
              Next Arena: {nextArena.name} →
            </button>
            <button
              type="button"
              className="dock-btn primary"
              onClick={onRematch}
            >
              ↻ Rematch
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
