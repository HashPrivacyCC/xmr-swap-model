import type { Role, ScenarioResult } from "./types.js";

export interface Holdings {
  /** Ends holding the HYPE amount of the terms. */
  readonly hype: boolean;
  /** Ends holding the XMR amount of the terms. */
  readonly xmr: boolean;
}

export interface Outcome {
  readonly final: boolean;
  readonly holdings: Readonly<Record<Role, Holdings>> | null;
  /** The HYPE holder ended with both sides. */
  readonly hypeHolderTookBoth: boolean;
  readonly summary: string;
}

/**
 * Who ends up with what once a scenario is final. This reads the end state and
 * the exposure flags, it does not move anything. When b was exposed or handed
 * to a relayer that is the counterparty, and the swap was refunded, the HYPE
 * holder has a and b and so can take the XMR as well as the refunded HYPE.
 */
export function summarizeOutcome(result: ScenarioResult): Outcome {
  const s = result.finalState;
  const none: Holdings = { hype: false, xmr: false };
  if (s.phase !== "Claimed" && s.phase !== "Refunded" && s.phase !== "Aborted") {
    return { final: false, holdings: null, hypeHolderTookBoth: false, summary: `Swap is still ${s.phase}. Funds are locked.` };
  }

  if (s.phase === "Aborted") {
    return {
      final: true,
      holdings: { hypeHolder: { hype: true, xmr: false }, xmrHolder: { hype: false, xmr: true } },
      hypeHolderTookBoth: false,
      summary: "Aborted before any lock. Each side keeps its own funds.",
    };
  }

  if (s.phase === "Claimed") {
    let hypeHolder: Holdings = none;
    let xmrHolder: Holdings = { hype: true, xmr: false };
    let text = "XMR holder took the HYPE.";
    if (s.xmr === "SweptByHypeHolder") {
      hypeHolder = { hype: false, xmr: true };
      text += " HYPE holder swept the XMR.";
    } else if (s.xmr === "Confirmed") {
      hypeHolder = { hype: false, xmr: true };
      text += " The XMR is spendable by the HYPE holder with a and b.";
    } else if (s.xmr === "NotLocked") {
      xmrHolder = { hype: true, xmr: true };
      text += " No XMR was ever locked, so the XMR holder keeps the XMR too and the HYPE holder lost the HYPE.";
    } else {
      text += " The XMR lock is not confirmed yet, so nobody can spend it for now.";
    }
    return { final: true, holdings: { hypeHolder, xmrHolder }, hypeHolderTookBoth: false, summary: text };
  }

  const relayed = result.claimRoute === "relayed-by-counterparty";
  const knows = result.bExposed || relayed;
  const recovered = s.xmr === "RecoveredByXmrHolder";
  if (knows && !recovered && s.xmr !== "NotLocked") {
    const why = relayed ? "the relayer is the counterparty and held b" : "a reverted claim exposed b";
    return {
      final: true,
      holdings: { hypeHolder: { hype: true, xmr: true }, xmrHolder: none },
      hypeHolderTookBoth: true,
      summary: `Refunded, and ${why}. The HYPE holder has a and b, so it keeps the refunded HYPE and can sweep the XMR. The XMR holder is left with nothing unless they recover first.`,
    };
  }
  return {
    final: true,
    holdings: { hypeHolder: { hype: true, xmr: false }, xmrHolder: { hype: false, xmr: true } },
    hypeHolderTookBoth: false,
    summary: recovered
      ? "Refunded. HYPE holder has the HYPE back and the XMR holder recovered the XMR."
      : s.xmr === "NotLocked"
        ? "Refunded. HYPE holder has the HYPE back. No XMR was locked, so the XMR holder still has the XMR."
        : "Refunded. HYPE holder has the HYPE back and the XMR is recoverable by the XMR holder.",
  };
}
