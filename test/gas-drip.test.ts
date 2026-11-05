import { describe, expect, it } from "vitest";
import { assessClaimRoute, recommendedDripWei, relayerCounterpartyOutcome, requiredClaimFundsWei } from "../src/index.js";

describe("drip amount", () => {
  it("required funds are gas limit times max fee", () => {
    expect(requiredClaimFundsWei(100_000, 5n)).toBe(500_000n);
  });
  it("applies the buffer and rounds up", () => {
    expect(recommendedDripWei({ claimGasLimit: 100_000, maxFeePerGasWei: 5n, feeBufferBps: 15_000 })).toBe(750_000n);
    expect(recommendedDripWei({ claimGasLimit: 1, maxFeePerGasWei: 1n, feeBufferBps: 10_001 })).toBe(2n);
  });
  it("validates inputs", () => {
    expect(() => requiredClaimFundsWei(0, 1n)).toThrow(RangeError);
    expect(() => requiredClaimFundsWei(1.5, 1n)).toThrow(RangeError);
    expect(() => requiredClaimFundsWei(10, 0n)).toThrow(RangeError);
    expect(() => recommendedDripWei({ claimGasLimit: 10, maxFeePerGasWei: 1n, feeBufferBps: 9_999 })).toThrow(RangeError);
  });
});

describe("assessClaimRoute", () => {
  const required = 1_000n;
  it("self with a zero balance is blocked", () => {
    const a = assessClaimRoute("self", { userBalanceWei: 0n, dripWei: 0n, requiredWei: required });
    expect(a.verdict).toBe("blocked");
    expect(a.canClaim).toBe(false);
    expect(a.secretLeavesUser).toBe(false);
  });
  it("self with enough balance is safe", () => {
    expect(assessClaimRoute("self", { userBalanceWei: required, dripWei: 0n, requiredWei: required }).verdict).toBe("safe");
  });
  it("a drip unblocks a fresh address and the secret stays with the user", () => {
    const a = assessClaimRoute("self-with-gas-drip", { userBalanceWei: 0n, dripWei: required, requiredWei: required });
    expect(a.verdict).toBe("safe");
    expect(a.submitter).toBe("user");
    expect(a.secretLeavesUser).toBe(false);
    expect(a.counterpartyControlsTiming).toBe(false);
  });
  it("a drip that is too small is blocked", () => {
    expect(assessClaimRoute("self-with-gas-drip", { userBalanceWei: 0n, dripWei: required - 1n, requiredWei: required }).verdict).toBe("blocked");
  });
  it("a relayer that is the counterparty is unsafe even when everything is funded", () => {
    const a = assessClaimRoute("relayed-by-counterparty", { userBalanceWei: required, dripWei: required, requiredWei: required });
    expect(a.verdict).toBe("unsafe");
    expect(a.secretLeavesUser).toBe(true);
    expect(a.counterpartyControlsTiming).toBe(true);
    expect(a.submitter).toBe("counterparty");
    expect(a.reasons.join(" ")).toContain("both sides");
  });
});

describe("relayerCounterpartyOutcome", () => {
  it("submitting before T1 completes the swap, but only by the relayer's choice", () => {
    const o = relayerCounterpartyOutcome(1000, 999);
    expect(o.swapCompletes).toBe(true);
    expect(o.relayerTakesBothSides).toBe(false);
  });
  it("holding b to T1, or forever, lets the relayer take both sides", () => {
    expect(relayerCounterpartyOutcome(1000, 1000).relayerTakesBothSides).toBe(true);
    expect(relayerCounterpartyOutcome(1000, Number.POSITIVE_INFINITY).relayerTakesBothSides).toBe(true);
  });
  it("rejects NaN", () => {
    expect(() => relayerCounterpartyOutcome(Number.NaN, 1)).toThrow(RangeError);
  });
});

describe("drip rounding and bounds", () => {
  it("a buffer of exactly 1x returns the required funds with no rounding", () => {
    const base = requiredClaimFundsWei(123_457, 7n);
    expect(recommendedDripWei({ claimGasLimit: 123_457, maxFeePerGasWei: 7n, feeBufferBps: 10_000 })).toBe(base);
  });
  it("never drips less than the required funds, for any buffer from 1x", () => {
    for (const bps of [10_000, 10_001, 10_500, 12_345, 20_000, 99_999]) {
      for (const fee of [1n, 3n, 7n, 1_000_000_007n]) {
        const need = requiredClaimFundsWei(21_001, fee);
        const drip = recommendedDripWei({ claimGasLimit: 21_001, maxFeePerGasWei: fee, feeBufferBps: bps });
        expect(drip).toBeGreaterThanOrEqual(need);
      }
    }
  });
  it("rounds up by less than one wei over the exact scaled value", () => {
    const drip = recommendedDripWei({ claimGasLimit: 3, maxFeePerGasWei: 1n, feeBufferBps: 10_001 });
    // 3 * 10001 / 10000 = 3.0003, which rounds up to 4
    expect(drip).toBe(4n);
    const exact = recommendedDripWei({ claimGasLimit: 10_000, maxFeePerGasWei: 1n, feeBufferBps: 10_001 });
    expect(exact).toBe(10_001n);
  });
  it("rejects a non-integer or non-finite buffer", () => {
    for (const feeBufferBps of [10_000.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => recommendedDripWei({ claimGasLimit: 10, maxFeePerGasWei: 1n, feeBufferBps })).toThrow(RangeError);
    }
  });
  it("rejects a negative max fee", () => {
    expect(() => requiredClaimFundsWei(10, -1n)).toThrow(RangeError);
  });
});

describe("claim route details", () => {
  const required = 1_000n;
  it("a drip on top of a partial balance can unblock the claim", () => {
    const a = assessClaimRoute("self-with-gas-drip", { userBalanceWei: 400n, dripWei: 600n, requiredWei: required });
    expect(a.verdict).toBe("safe");
    expect(a.canClaim).toBe(true);
  });
  it("self ignores a drip amount, since no drip is sent on that route", () => {
    const a = assessClaimRoute("self", { userBalanceWei: 0n, dripWei: required, requiredWei: required });
    expect(a.verdict).toBe("blocked");
  });
  it("always explains the verdict with at least one reason", () => {
    for (const route of ["self", "self-with-gas-drip", "relayed-by-counterparty"] as const) {
      const a = assessClaimRoute(route, { userBalanceWei: 0n, dripWei: 0n, requiredWei: required });
      expect(a.route).toBe(route);
      expect(a.reasons.length).toBeGreaterThan(0);
    }
  });
});

describe("relayer outcome fields", () => {
  it("echoes the submit time and the T1 time it was given", () => {
    const o = relayerCounterpartyOutcome(2_000, 1_500);
    expect(o.t1At).toBe(2_000);
    expect(o.relayerSubmitAt).toBe(1_500);
  });
  it("completing the swap and taking both sides are mutually exclusive", () => {
    for (const at of [0, 999, 1_000, 1_001, Number.POSITIVE_INFINITY]) {
      const o = relayerCounterpartyOutcome(1_000, at);
      expect(o.swapCompletes).toBe(!o.relayerTakesBothSides);
    }
  });
});
