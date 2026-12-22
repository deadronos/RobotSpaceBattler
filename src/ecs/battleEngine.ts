import type {
  ArenaId,
  MatchSnapshot,
  RobotHudSummary,
  SimSpeed,
} from "../simulation/types";
import { stepAi } from "./systems/aiSystem";
import { stepCombat } from "./systems/combatSystem";
import { stepHazards } from "./systems/hazardSystem";
import { stepMovement } from "./systems/movementSystem";
import { createBattleWorld, type BattleWorldState } from "./world";

export const FIXED_DT_MS = 1000 / 60;
const AUTO_RESTART_DELAY_MS = 5000;
const MAX_MATCH_MS = 120_000;

export class BattleEngine {
  public world: BattleWorldState;
  public speed: SimSpeed = 1;
  public autoRestart = true;
  private accumulatorMs = 0;

  constructor(arenaId: ArenaId = "reactor-core", seed = 1337) {
    this.world = createBattleWorld(arenaId, seed);
  }

  reset(
    arenaId: ArenaId = this.world.arena.id,
    seed = this.world.seed + 1,
  ): void {
    this.world = createBattleWorld(arenaId, seed);
    this.accumulatorMs = 0;
  }

  togglePause(): void {
    if (this.world.phase === "running") {
      this.world.phase = "paused";
    } else if (this.world.phase === "paused") {
      this.world.phase = "running";
    }
  }

  setSpeed(speed: SimSpeed): void {
    this.speed = speed;
  }

  setAutoRestart(enabled: boolean): void {
    this.autoRestart = enabled;
    if (!enabled) {
      this.world.restartCountdownMs = null;
    } else if (
      this.world.phase === "victory" &&
      this.world.restartCountdownMs === null
    ) {
      this.world.restartCountdownMs = AUTO_RESTART_DELAY_MS;
    }
  }

  /** Advances fixed-timestep accumulator from frame delta (ms). */
  advanceFrame(frameDeltaMs: number): number {
    const clamped = Math.min(frameDeltaMs, 100);
    this.accumulatorMs += clamped * this.speed;
    const maxSteps = Math.max(5, Math.ceil(5 * this.speed));
    let steps = 0;

    while (this.accumulatorMs >= FIXED_DT_MS && steps < maxSteps) {
      this.stepFixed(FIXED_DT_MS);
      this.accumulatorMs -= FIXED_DT_MS;
      steps += 1;
    }

    if (steps === maxSteps) {
      this.accumulatorMs = 0;
    }
    return steps;
  }

  /** Executes exactly one deterministic fixed simulation step. */
  stepFixed(dtMs = FIXED_DT_MS): void {
    const w = this.world;

    if (w.phase === "paused") return;

    if (w.phase === "victory") {
      if (this.autoRestart && w.restartCountdownMs !== null) {
        w.restartCountdownMs = Math.max(0, w.restartCountdownMs - dtMs);
        if (w.restartCountdownMs === 0) {
          this.reset(w.arena.id, w.seed + 1);
        }
      }
      return;
    }

    w.tick += 1;
    w.elapsedMs += dtMs;

    stepHazards(w, dtMs);
    stepAi(w, dtMs);
    stepMovement(w, dtMs);
    stepCombat(w, dtMs);
    this.checkMatchEnd();
  }

  private checkMatchEnd(): void {
    const w = this.world;
    let redAlive = 0;
    let blueAlive = 0;
    for (const e of w.ecs.with("robot")) {
      if (!e.robot.alive) continue;
      if (e.robot.team === "red") redAlive += 1;
      else blueAlive += 1;
    }

    if (redAlive === 0 || blueAlive === 0 || w.elapsedMs >= MAX_MATCH_MS) {
      w.phase = "victory";
      if (redAlive > blueAlive) w.winner = "red";
      else if (blueAlive > redAlive) w.winner = "blue";
      else w.winner = "draw";
      w.restartCountdownMs = this.autoRestart ? AUTO_RESTART_DELAY_MS : null;
    }
  }

  getSnapshot(): MatchSnapshot {
    const w = this.world;
    let redAlive = 0;
    let blueAlive = 0;
    let redHp = 0;
    let redMax = 0;
    let blueHp = 0;
    let blueMax = 0;
    const robots: RobotHudSummary[] = [];

    for (const e of w.ecs.with("robot")) {
      const r = e.robot;
      if (r.team === "red") {
        redMax += r.maxHp;
        if (r.alive) {
          redAlive += 1;
          redHp += r.hp;
        }
      } else {
        blueMax += r.maxHp;
        if (r.alive) {
          blueAlive += 1;
          blueHp += r.hp;
        }
      }
      robots.push({
        id: r.id,
        team: r.team,
        role: r.role,
        hp: r.hp,
        maxHp: r.maxHp,
        alive: r.alive,
        kills: r.kills,
        damageDealt: Math.round(r.damageDealt),
        healingDone: Math.round(r.healingDone),
      });
    }

    return {
      arenaId: w.arena.id,
      seed: w.seed,
      phase: w.phase,
      elapsedMs: w.elapsedMs,
      tick: w.tick,
      winner: w.winner,
      restartCountdownMs: w.restartCountdownMs,
      redAlive,
      blueAlive,
      redHpRatio: redMax > 0 ? redHp / redMax : 0,
      blueHpRatio: blueMax > 0 ? blueHp / blueMax : 0,
      robots,
    };
  }
}
