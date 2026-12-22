import { ARENAS } from "../../simulation/arenas";
import type { ArenaId } from "../../simulation/types";
import { useGameStore } from "../../state/gameStore";
import { getTeamPalette } from "../../visuals/palette";

function formatClock(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function TopHud({
  onSelectArena,
}: {
  onSelectArena: (id: ArenaId) => void;
}) {
  const arenaId = useGameStore((s) => s.arenaId);
  const snapshot = useGameStore((s) => s.snapshot);
  const series = useGameStore((s) => s.series);
  const colorblind = useGameStore((s) => s.colorblind);
  const palette = getTeamPalette(colorblind);

  const redAlive = snapshot?.redAlive ?? 8;
  const blueAlive = snapshot?.blueAlive ?? 8;
  const redPct = Math.round((snapshot?.redHpRatio ?? 1) * 100);
  const bluePct = Math.round((snapshot?.blueHpRatio ?? 1) * 100);
  const elapsed = snapshot?.elapsedMs ?? 0;

  return (
    <header className="top-hud">
      <div className="scoreboard glass-panel">
        <div className="team-side team-red">
          <div className="team-meta">
            <span className="team-badge" style={{ color: palette.red.glow }}>
              {palette.red.symbol} {palette.red.label}
            </span>
            <span className="team-count">{redAlive} units</span>
          </div>
          <div className="hp-track">
            <div
              className="hp-fill"
              style={{
                width: `${redPct}%`,
                backgroundColor: palette.red.primary,
              }}
            />
          </div>
        </div>

        <div className="match-center">
          <div className="series-line" aria-label="Series Score">
            <span style={{ color: palette.red.glow }}>{series.red}</span>
            <span className="series-sep">–</span>
            <span style={{ color: palette.blue.glow }}>{series.blue}</span>
          </div>
          <div className="match-clock">{formatClock(elapsed)}</div>
        </div>

        <div className="team-side team-blue">
          <div className="team-meta">
            <span className="team-count">{blueAlive} units</span>
            <span className="team-badge" style={{ color: palette.blue.glow }}>
              {palette.blue.label} {palette.blue.symbol}
            </span>
          </div>
          <div className="hp-track hp-track-right">
            <div
              className="hp-fill"
              style={{
                width: `${bluePct}%`,
                backgroundColor: palette.blue.primary,
              }}
            />
          </div>
        </div>
      </div>

      <nav className="arena-bar glass-panel" aria-label="Arena Selector">
        {ARENAS.map((arena) => {
          const active = arena.id === arenaId;
          return (
            <button
              key={arena.id}
              type="button"
              className={`arena-pill ${active ? "active" : ""}`}
              onClick={() => onSelectArena(arena.id)}
              title={arena.subtitle}
              aria-pressed={active}
            >
              <span
                className="arena-dot"
                style={{ backgroundColor: arena.theme.wallTrim }}
              />
              {arena.name}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
