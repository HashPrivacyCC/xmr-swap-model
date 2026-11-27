# Changelog

All notable changes to this repository are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions describe the state of the model, not a deployed protocol.

## [Unreleased]

### Added

- Related repositories list in the README, linking the connections model.
- Corridors in `src/corridors.ts`: direct ETH<>XMR pairs in priority order, Robinhood Chain first, Base second and Ethereum mainnet third. Each corridor uses one chain profile, offers both directions and never routes through another chain. `corridorList`, `getCorridor`, `corridorProfile` and `corridorWindows` expose them.
- `docs/CORRIDORS.md`, the `corridors` example and the `example:corridors` npm script.
- `docs/FAQ.md`, short answers to common questions about the model, linked from the README.
- Vitest suite for corridor order, direct routing, profile assignment and window validity.
- `isCorridorId` and `parseCorridorId` to narrow runtime strings to a corridor id. `parseCorridorId` throws a `RangeError` that lists the valid ids.

- `docs/API.md`, a map of the public exports by module with the argument and error conventions.
- `corridorGasLimit`, the claim gas limit for a corridor. The data posting component counts only where the corridor profile charges it inside the gas limit. The `corridors` example prints it.
- Gas drip, claim safety property and outcome summary tests.
- `docs/GLOSSARY.md`, `docs/THREAT-NOTES.md` and `docs/WALKTHROUGH.md`.
- `npm run check`, which runs typecheck, tests and build.
- FAQ entries on the gas drip and counterparty relayed claims, and glossary entries for claim route and fee buffer.
- Tests for partial balance drips, relayer outcome fields and fixed gas limit boundaries.

- Tests for lock order across directions, claim safety zone boundaries and the order of `T0` and `T1` for every chain profile.
- FAQ entry on what the model leaves out, and glossary entry for user and operator.

### Changed

- JSDoc on the timelock calculator, gas drip and `recommendGasLimit` exports. No behavior change.
- CI now also runs the build.
- `getCorridor`, `corridorProfile` and `corridorWindows` now throw a `RangeError` for an unknown corridor id instead of failing later on an undefined value.
- Rebranded from Murk Privacy to Murk Privacy. The package is now `@murkprivacy/xmr-swap-model`.
- The ETH side of the swap is now the HYPE side on Elysium. The roles are `hypeHolder` and `xmrHolder`, the directions are `hype-to-xmr` and `xmr-to-hype`, and the examples and npm scripts follow. The state machine logic is unchanged.
- Corridors are now Elysium and HyperEVM, replacing Robinhood Chain, Base and Ethereum. The chain profiles are `elysium-l2` and `hyperevm-l1`. The numbers are the same illustrative placeholders as before.

## [0.2.0] - 2026-10-22

### Added

- Both swap directions, `eth-to-xmr` and `xmr-to-eth`, with explicit roles: the ETH holder locks first and the XMR holder locks second. Per direction scenarios for the happy path, refund, an abandoned lock, the free option stall and a missing claim, plus a report of who has funds locked and for how long.
- Claim safety: optional `claimSafetyMarginSec` in the swap terms, a claim classification (`safe`, `unsafe-margin`, `late`), simulator flags for unsafe claims and exposed secrets, and a scenario showing the leak outcome when the rule is ignored.
- Outcome summary of who ends up with what, including the case where the ETH holder ends with both sides.
- Gas drip assessment for a claim into a fresh zero balance address, and a relayed claim by the counterparty shown as unsafe.
- Layer 2 gas limit calculator (execution gas, data posting component, safety multiplier) and a fixed limit sweep showing how a fixed limit fails.
- Window calculator with Monero confirmations and variance, event detection latency and clock skew, and chain profiles `ethereum-l1` and `layer-2-rollup` as plain data with illustrative defaults.
- Examples `xmr-to-eth`, `eth-to-xmr`, `gas-drip`, `unsafe-claim` and `windows`, and matching npm scripts.
- `docs/CLAIM-SAFETY.md`, and both directions, windows, profiles and gas limits in the existing docs.
- Vitest suites for all new logic.

### Changed

- License changed from MIT to all rights reserved. The source is published for reference and review only. `package.json` now says `UNLICENSED`. Contribution guidance updated: issues and discussion welcome, code contributions not accepted for now. Version 0.1.0 was published under MIT.

## [0.1.0] - 2026-10-20

### Added

- Pure swap state machine following the Monero connection spec: None, Funded, Ready, Claimed, Refunded, plus Aborted.
- Explicit rejection of invalid transitions, wrong roles, missed deadlines and clock regressions.
- Timelock calculator for T0 and T1 with per-constraint explanations.
- Scenario runner with a fake clock and trace formatter.
- Happy path, refund and punish examples.
- Vitest suites, state machine and parameter docs, CI workflow.
