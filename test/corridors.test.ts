import { describe, expect, it } from "vitest";
import {
  CHAIN_PROFILES, CORRIDORS, DIRECTIONS, corridorGasLimit, corridorList, corridorProfile, corridorWindows, getCorridor, isCorridorId, parseCorridorId, recommendWindows,
} from "../src/index.js";
import type { CorridorId } from "../src/index.js";

const ids: CorridorId[] = ["elysium", "hyperevm"];

describe("corridors", () => {
  it("lists Elysium first and HyperEVM second", () => {
    expect(corridorList().map((c) => c.id)).toEqual(["elysium", "hyperevm"]);
    expect(corridorList().map((c) => c.order)).toEqual([1, 2]);
  });
  it("every corridor is a direct HYPE<>XMR pair with both directions", () => {
    for (const id of ids) {
      const c = getCorridor(id);
      expect(c.pair).toBe("HYPE<>XMR");
      expect(c.routing).toBe("direct");
      expect([...c.directions]).toEqual([...DIRECTIONS]);
    }
  });
  it("each corridor uses exactly one existing chain profile", () => {
    for (const id of ids) expect(CHAIN_PROFILES[CORRIDORS[id].profile]).toBeDefined();
    expect(corridorProfile("hyperevm").dataFeeCountsAgainstGasLimit).toBe(false);
    expect(corridorProfile("elysium").dataFeeCountsAgainstGasLimit).toBe(true);
  });
  it("window recommendations are valid for every corridor", () => {
    for (const id of ids) {
      const w = corridorWindows(id);
      expect(w.report.valid).toBe(true);
      expect(w.t1Sec).toBeGreaterThan(w.t0Sec);
      expect(w.latestSafeClaimSec).toBeLessThan(w.t1Sec);
    }
  });
  it("matches the plain window calculator for the same profile", () => {
    expect(corridorWindows("elysium")).toEqual(recommendWindows({ profile: CHAIN_PROFILES["elysium-l2"] }));
  });
  it("passes overrides through to the calculator", () => {
    const a = corridorWindows("hyperevm", { detectionPollSec: 30 });
    const b = corridorWindows("hyperevm", { detectionPollSec: 90 });
    expect(b.t0Sec).toBeGreaterThan(a.t0Sec);
  });
  it("rejects bad overrides", () => {
    expect(() => corridorWindows("elysium", { congestionFactor: 0.5 })).toThrow(RangeError);
  });
  it("isCorridorId accepts only the three corridor ids", () => {
    for (const id of ids) expect(isCorridorId(id)).toBe(true);
    for (const bad of ["Elysium", "arbitrum", "", "toString", "__proto__", 3, null, undefined]) expect(isCorridorId(bad)).toBe(false);
  });
  it("parseCorridorId returns a known id and names the valid ids on failure", () => {
    expect(parseCorridorId("elysium")).toBe("elysium");
    expect(() => parseCorridorId("optimism")).toThrow(RangeError);
    expect(() => parseCorridorId("optimism")).toThrow(/elysium, hyperevm/);
  });
  it("lookups reject an unknown id instead of returning undefined", () => {
    expect(() => getCorridor("constructor" as CorridorId)).toThrow(RangeError);
    expect(() => corridorProfile("nope" as CorridorId)).toThrow(RangeError);
    expect(() => corridorWindows("nope" as CorridorId)).toThrow(RangeError);
  });
  it("claim gas limit counts the data component only where the profile charges it in gas", () => {
    const hype = corridorGasLimit("hyperevm", 100_000, 1.2);
    expect(hype.input.dataPostingGas).toBe(0);
    expect(hype.recommendedGasLimit).toBe(120_000);
    for (const id of ["elysium"] as const) {
      const r = corridorGasLimit(id, 100_000, 1.2);
      expect(r.input.dataPostingGas).toBe(CHAIN_PROFILES["elysium-l2"].dataPostingGasHigh);
      expect(r.recommendedGasLimit).toBe(Math.ceil((100_000 + 400_000) * 1.2));
      expect(r.recommendedGasLimit).toBeGreaterThan(hype.recommendedGasLimit);
    }
  });
  it("claim gas limit accepts an explicit data component and validates inputs", () => {
    expect(corridorGasLimit("elysium", 100_000, 1, 20_000).recommendedGasLimit).toBe(120_000);
    expect(corridorGasLimit("hyperevm", 100_000, 1, 20_000).recommendedGasLimit).toBe(100_000);
    expect(() => corridorGasLimit("elysium", 0, 1)).toThrow(RangeError);
    expect(() => corridorGasLimit("elysium", 100_000, 0.5)).toThrow(RangeError);
    expect(() => corridorGasLimit("nope" as CorridorId, 100_000, 1)).toThrow(RangeError);
  });
});
