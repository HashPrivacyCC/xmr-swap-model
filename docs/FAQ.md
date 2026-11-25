# FAQ

Short answers to questions people ask about this model. Longer explanations live in the other documents in this folder.

## Is this a swap client?

No. It is a research model. It simulates the swap state machine, the two deadlines and the claim safety rule so the numbers can be argued about in public. It holds no keys, talks to no chain and moves no funds.

## Why are there two deadlines?

`T0` is the last moment the HYPE holder can signal ready. Until it does, the swap stays in `Funded` and the HYPE holder can refund at any time. `T1` closes the claim window: after a ready signal the XMR holder must claim before `T1`, and from `T1` on the HYPE holder can refund. Both are set when the HYPE is locked. See [PARAMETERS.md](PARAMETERS.md).

## Where do the default numbers come from?

They are placeholders chosen to be plausible. None of them is a recommendation. The real values are open research, tracked in [protocol-spec issue #5](https://github.com/MurkPrivacy/protocol-spec/issues/5) and in [MIP-3](https://github.com/MurkPrivacy/mips/blob/main/mips/mip-0003.md). [WALKTHROUGH.md](WALKTHROUGH.md) shows how the defaults turn into a plan.

## Why is a claim late in the window unsafe?

A claim publishes the secret `b` on the contract chain. A claim broadcast too close to `T1` can miss the deadline and fail, yet still have published `b`. The HYPE holder could then refund the HYPE and sweep the XMR. The simulator flags claims inside the safety margin as unsafe. See [CLAIM-SAFETY.md](CLAIM-SAFETY.md).

## Can a swap start on one network and finish on another?

No. Each corridor keeps the whole swap on one network: Elysium or HyperEVM. There is no bridging step. See [CORRIDORS.md](CORRIDORS.md) and [MIP-5](https://github.com/MurkPrivacy/mips/blob/main/mips/mip-0005.md).

## Why does the layer 2 profile matter?

On a layer 2 the claim can need more gas than expected because of data posting costs, and block times differ from the layer it settles to, as Elysium differs from HyperEVM. The model keeps a separate profile so the claim window is sized for the network it runs on.

## Why does the XMR holder need gas drip at all?

The XMR holder receives HYPE at a fresh address with a zero balance, and a claim costs gas. Without a drip the user cannot send the claim. The drip only sends gas money. The user still holds `b` and submits the claim, so the operator learns nothing early. The amount is the claim gas limit times the max fee per gas, scaled by a fee buffer and rounded up. See `recommendedDripWei` in [API.md](API.md).

## Can the counterparty submit the claim for the user?

The model treats it as unsafe. A relayer that is also the counterparty holds `b` before the claim is public and decides when to submit. If it waits until `T1`, it refunds and can then take both sides. See [CLAIM-SAFETY.md](CLAIM-SAFETY.md).

## How do I propose different numbers?

Open an issue with the inputs you would change and why, or a pull request that changes the profile and the tests that depend on it. Changes to the protocol itself go through the [MIP process](https://github.com/MurkPrivacy/mips).

## What does the model leave out?

It has no Monero cryptography, no real contract and no network access. Keys and proofs are represented by labels, time is a number that the caller supplies, and chain behavior comes from plain profile data. The list of what is out of scope is in the [README](../README.md). A passing scenario shows that the rules are consistent, not that a real swap is safe.
