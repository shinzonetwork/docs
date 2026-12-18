+++
title = "ShinzoHub"
description = "The ShinzoHub coordination chain: supported EVM transaction types, Cosmos SDK modules and precompiles, the SHNZ token, and chain IDs."
+++

ShinzoHub is the coordination chain of the Shinzo network. It is a Cosmos SDK chain with an integrated EVM, running CometBFT consensus. Views, Hosts, Generators, and the economic layer all live here.

ShinzoHub does not store or serve blockchain data. It is only a coordination layer.

## Tech stack

| Component | Implementation |
| --- | --- |
| Application framework | Cosmos SDK v0.53.4 |
| EVM module | cosmos/evm v0.4.1 |
| Consensus | CometBFT |
| Native token | SHNZ |

## Chain IDs

| Environment | Chain ID | Status |
| --- | --- | --- |
| Local | 91273003 | Local development |
| Devnet | 91273002 | Running |
| Testnet | 91273001 | Live |
| Mainnet | Not assigned | In development |

## EVM compatibility

ShinzoHub uses `evmtypes.DefaultChainConfig` from cosmos/evm v0.4.1, which activates Prague from genesis. The following Ethereum transaction types are supported when submitting transactions to ShinzoHub:

- **`0x0` — Legacy:** requires an EIP-155 replay-protected signature.
- **`0x1` — Access list (EIP-2930):** includes an access list of addresses and storage keys.
- **`0x2` — Dynamic fee (EIP-1559):** specifies a maximum fee and maximum priority fee per gas.
- **`0x4` — Set code (EIP-7702):** accepts and applies valid authorizations that delegate an externally owned account (EOA) to contract code.

**`0x3` — Blob transactions (EIP-4844) are unsupported.** ShinzoHub has no blob data. The transaction path does not explicitly reject this type, so acceptance alone must not be treated as blob support. Do not submit blob transactions to ShinzoHub.

### Replay protection

Unprotected legacy transactions (signed before EIP-155, without a chain ID) are rejected by default: `AllowUnprotectedTxs` is `false` at both the JSON-RPC and chain levels. Sign legacy transactions with EIP-155 replay protection and use the target environment's [chain ID](#chain-ids). Typed transactions also carry a chain ID and must target the correct chain.

### EIP-7702 authorization risk

An EIP-7702 authorization lets the designated contract's code execute in the signing account's context, including moving that account's funds. Delegation persists until replaced or cleared; it is not limited to a single transaction. A valid authorization can be submitted by someone other than the account owner.

Wallets and custodians should treat signing an authorization as granting control over the account: verify the delegate address and code, nonce, and authorization chain ID before signing. An authorization with chain ID `0` can be used across chains that support EIP-7702, even though the enclosing transaction has its own chain ID. See the [EIP-7702 specification and security considerations](https://eips.ethereum.org/EIPS/eip-7702#security-considerations).

## Token details

| Property | Value |
| --- | --- |
| Base denomination | ushinzo |
| Display denomination | SHNZ |
| Decimals | 18 |
| Bech32 prefix | shinzo |
| Coin type | 60 (Ethereum-compatible) |
| Key algorithm | eth_secp256k1 |

ShinzoHub uses coin type 60, the same as Ethereum. The BIP-44 derivation path is `m/44'/60'/0'/0/0`. A MetaMask private key produces the same underlying address on both chains. The hex address (`0x742d...`) and bech32 address (`shinzo1ws69...`) are just different encodings of the same public key.

## Custom modules

ShinzoHub extends the standard Cosmos SDK module set with five custom modules:

| Module | Path | Purpose |
| --- | --- | --- |
| admin | `x/admin/` | Network administration, governance |
| sourcehub | `x/sourcehub/` | ICA controller, sends messages to SourceHub |
| host | `x/host/` | Host registration data |
| generator | `x/generator/` | Generator assertions and registrations |
| view | `x/view/` | View metadata after registration |

These run alongside the standard Cosmos SDK modules (auth, bank, staking, mint, distribution, slashing, gov, etc.) and the EVM/ERC20 modules.

Some older docs reference "Access Module" and "Registry Module." These do not exist. The registries are EVM precompiles, and access control lives on SourceHub.

## Precompiles

ShinzoHub uses EVM precompiled contracts to connect Cosmos module logic with the Solidity layer. Precompiles sit at fixed addresses and are implemented in Go rather than compiled Solidity bytecode. They have direct access to Cosmos SDK keepers.

| Address | Precompile | Purpose |
| --- | --- | --- |
| `0x0210` | View Registry | Registers views |
| `0x0211` | Host Registry | Tracks registered hosts |
| `0x0212` | Generator Registry | Tracks registered generators |

### View Registry (0x0210)

Registration method:

| Method | Signature | Description |
| --- | --- | --- |
| `register` | `register(bytes)` | Register view from VWL wire bytes |

When `register(bytes)` is called:

1. Decodes VWL wire bytes via `viewbundle.DecodeHeader()`.
1. Extracts SDL type name via regex.
1. Computes key: `keccak256(caller, encodedValue)`.
1. Modifies SDL to include unique ID (typename becomes `typename_0xkey`).
1. Re-encodes via `viewbundle.EncodeHeader()`.
1. Calls `sourcehubKeeper.RegisterObject()` via ICA to register in SourceHub ACP.
1. Stores creator mapping in EVM state.
1. Emits `Registered(key, creator)` EVM log + Cosmos event.

Key files:
- `app/precompiles/viewregistry/methods.go`
- `app/precompiles/viewregistry/viewregistry.go`

### Host Registry (0x0211)

Receives a peer key and node identity key. On registration:

1. Verifies signatures.
1. Derives DID and PID.
1. Triggers ICA to SourceHub to add the DID to the `"host"` group.

Key files: `app/precompiles/hostregistry/methods.go`

### Generator Registry (0x0212)

Generators cannot self-register. They must complete an assertion first:

1. On the current testnet, the assertion is submitted to ShinzoHub as a `MsgGeneratorAssertion` message signed by an admin key. No outpost contract or relayer is involved.
1. ShinzoHub's Generator module stores the assertion.
1. Operator calls `register()`, registry verifies stored assertion, derives DID/PID, sends ICA to SourceHub.

The planned flow uses an outpost contract on the source chain and a relayer to deliver the assertion to ShinzoHub. See [Outpost](../outpost#validator-assertions) for the full planned design.

Key files: `app/precompiles/generatorregistry/methods.go`

## Event names

Each precompile emits both a Solidity EVM log and a Cosmos SDK event. The names differ:

| Precompile | Solidity EVM log | Cosmos SDK event |
| --- | --- | --- |
| View Registry | `ViewCreated(address,address,string)` | `"ViewRegistered"` |
| Host Registry | `Registered(address,string)` | `"HostRegistered"` |
| Generator Registry | `Registered(address,string)` | `"Registered"` |

Other events:

| Event | Emitted by |
| --- | --- |
| `GeneratorAsserted` | Generator module msg_server |
| `AccessRequestSuccess` | SourceHub module msg_server |

There is a known issue: the host client subscribes to `"Registered"` events (filter: `Registered.key EXISTS`). This catches any Generator Registry events but misses View Registry events (which emit `"ViewRegistered"`). This is why view discovery can fail on some host versions. Fixed in ShinzoHub v2.

Some older docs reference `DataPurchased`, `AccessRevoked`, and `AccessRequestPayment`. These event names do not exist in the codebase.

## The sourcehub module (x/sourcehub)

This module holds the ICA controller logic. It stores ICA connection metadata (controller/host connection IDs), builds and sends ICA packets to SourceHub, and uses a hardcoded 5-minute timeout on all `SendTx` calls.

When a precompile registration triggers an ICA call, the keeper constructs a `MsgDirectPolicyCmd` wrapping a `RegisterObjectCmd` or `SetRelationshipCmd`, packs it into a `CosmosTx` envelope, and sends it over ICA. The Hermes relayer picks up the packet asynchronously.

The ICA relay is asynchronous. The EVM transaction completes and returns a receipt before SourceHub processes the packet. If the ICA packet fails or times out, the EVM transaction has still succeeded.

Key file: `x/sourcehub/keeper/keeper.go`

## Payment and access flow

The path from user payment to access grant has four steps:

1. User calls `payment()` on the outpost contract on the source chain, sending the chain's native currency. Contract stores receipt, emits `PaymentCreated`.
1. EVM relayer subscribes to `PaymentCreated`, builds `MsgRequestStreamAccess`, broadcasts to ShinzoHub.
1. ShinzoHub handler builds `MsgDirectPolicyCmd` with `SetRelationshipCmd`, sends via ICA. Grants user's DID read access on SourceHub.
1. ShinzoHub emits `AccessRequestSuccess` event.

## Endpoints

| Service | URL (testnet) |
| --- | --- |
| EVM JSON-RPC | `http://testnet.shinzo.network:8545` |
| CometBFT RPC | `http://testnet.shinzo.network:26657` |
| REST / LCD | `http://testnet.shinzo.network:1317` |
| gRPC | port 9090 |

For testnet SHNZ to pay transaction fees, use the [faucet](https://faucet.shinzo.network/). To browse on-chain activity, use the [Explorer](https://explorer.shinzo.network/). See [Tools](/reference/tools/) for the full list of web interfaces and endpoints.

<!--
## What is not implemented yet

These appear in design docs but do not exist in any branch as of the current devnet:

- Balance monitoring (no code monitors user balances for depletion).
- Automatic access revocation (no RevokeAccess message; Expiration field exists in proto but is not enforced).
- `DataPurchased` event (outpost emits `PaymentCreated`, not `DataPurchased`).
- `GrantAccess` IBC message (actual mechanism uses ICA with ACP policy commands).
- Direct outpost integration in ShinzoHub (the relayer bridges everything).
- Hosts listening to SourceHub events (hosts listen to ShinzoHub CometBFT RPC, not SourceHub).
-->
