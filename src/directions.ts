import type { Direction, Party, Role, ScenarioResult } from "./types.js";

export const DIRECTIONS: readonly Direction[] = ["hype-to-xmr", "xmr-to-hype"];

export interface DirectionInfo {
  readonly direction: Direction;
  readonly userHolds: "HYPE" | "XMR";
  readonly operatorHolds: "HYPE" | "XMR";
  readonly user: Role;
  readonly operator: Role;
  /** Always the HYPE holder, in both directions. */
  readonly locksFirst: Role;
  /** Always the XMR holder, in both directions. */
  readonly locksSecond: Role;
  readonly summary: string;
}

/**
 * The HYPE holder locks first and the XMR holder locks second, whatever the
 * direction. In hype-to-xmr the user is the HYPE holder and so locks first. In
 * xmr-to-hype the operator is the HYPE holder and locks first, and the user
 * locks XMR second.
 */
export function directionInfo(direction: Direction): DirectionInfo {
  if (direction === "hype-to-xmr") {
    return {
      direction,
      userHolds: "HYPE",
      operatorHolds: "XMR",
      user: "hypeHolder",
      operator: "xmrHolder",
      locksFirst: "hypeHolder",
      locksSecond: "xmrHolder",
      summary: "User holds HYPE and locks first. Operator holds XMR and locks second.",
    };
  }
  return {
    direction,
    userHolds: "XMR",
    operatorHolds: "HYPE",
    user: "xmrHolder",
    operator: "hypeHolder",
    locksFirst: "hypeHolder",
    locksSecond: "xmrHolder",
    summary: "User holds XMR and locks second. Operator holds HYPE and locks first.",
  };
}

export function partyOf(direction: Direction, role: Role): Party {
  return directionInfo(direction).user === role ? "user" : "operator";
}

export interface LockedFunds {
  readonly role: Role;
  /** Only set when a direction is given. */
  readonly party: Party | null;
  readonly asset: "HYPE" | "XMR";
  readonly lockedAt: number;
  /** Null when the funds are still locked or unspent at the end of the trace. */
  readonly releasedAt: number | null;
  /** Release (or the last trace time) minus lockedAt. */
  readonly lockedForSec: number;
  readonly stillLocked: boolean;
}

/**
 * Who has funds locked and for how long, read from a scenario trace.
 * HYPE is released when the swap closes (claim or refund). XMR is released when
 * it is swept or recovered. A lock never released is measured to the last step.
 */
export function fundsLocked(result: ScenarioResult, direction: Direction | null = result.direction): LockedFunds[] {
  const ok = result.trace.filter((t) => t.ok);
  const end = result.trace.at(-1)?.at ?? 0;
  const partyFor = (role: Role): Party | null => (direction ? partyOf(direction, role) : null);
  const out: LockedFunds[] = [];

  const hypeLock = ok.find((t) => t.event.type === "LockHype");
  if (hypeLock) {
    const closed = result.finalState.closedAt;
    const releasedAt = closed ?? null;
    out.push({
      role: "hypeHolder",
      party: partyFor("hypeHolder"),
      asset: "HYPE",
      lockedAt: hypeLock.at,
      releasedAt,
      lockedForSec: (releasedAt ?? end) - hypeLock.at,
      stillLocked: releasedAt === null,
    });
  }

  const xmrLock = ok.find((t) => t.event.type === "LockXmr");
  if (xmrLock) {
    const spent = ok.find((t) => t.event.type === "SweepXmr" || t.event.type === "RecoverXmr");
    const releasedAt = spent?.at ?? null;
    out.push({
      role: "xmrHolder",
      party: partyFor("xmrHolder"),
      asset: "XMR",
      lockedAt: xmrLock.at,
      releasedAt,
      lockedForSec: (releasedAt ?? end) - xmrLock.at,
      stillLocked: releasedAt === null,
    });
  }
  return out;
}
