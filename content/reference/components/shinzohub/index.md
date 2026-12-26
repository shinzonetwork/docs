+++
title = "ShinzoHub"
description = "The ShinzoHub coordination chain: its Cosmos SDK modules and precompiles, the SHNZ token, and the chain IDs for each environment."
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

### Running a ShinzoHub node

On ShinzoHub's `develop` branch, the Cosmos chain ID must be a nonzero unsigned decimal integer and is also used as the EVM chain ID. For example, a testnet node uses `--chain-id 91273001`. A name such as `shinzo-testnet-1` is invalid and prevents the node from starting. When no explicit chain ID is supplied, the node reads it from `config/genesis.json` under its home directory.

If you set a nonzero `evm-chain-id` in `app.toml`, it must match that numeric chain ID. For testnet, use `91273001`, or remove the setting so the node derives it. A conflicting value prevents startup.

This requirement applies to operators running the ShinzoHub chain itself. See the implementation on `develop`: [chain ID parsing](https://github.com/shinzonetwork/shinzohub/blob/develop/app/chainid.go) and [node configuration validation](https://github.com/shinzonetwork/shinzohub/blob/develop/cmd/shinzohubd/chainid.go). These validation files are not present on `main`; check the branch or release you are running before applying this guidance.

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

ShinzoHub extends the standard Cosmos SDK module set with custom modules including the following on `develop`:

| Module | Path | Purpose |
| --- | --- | --- |
| admin | `x/admin/` | Network administration, governance |
| sourcehub | `x/sourcehub/` | ICA controller, sends messages to SourceHub |
| host | `x/host/` | Host registration data |
| indexer | `x/indexer/` | Indexer assertions, payouts, and revocations |
| settlement | `x/settlement/` | Epoch accounting and balance claims |
| view | `x/view/` | View metadata after registration |

These run alongside the standard Cosmos SDK modules (auth, bank, staking, mint, distribution, slashing, gov, etc.) and the EVM/ERC20 modules.

Some older docs reference "Access Module" and "Registry Module." These do not exist. The registries are EVM precompiles, and access control lives on SourceHub.

## Transaction types referenced

These are the custom Cosmos SDK `Msg` RPCs on ShinzoHub’s `develop` branch. Check your release before sending a transaction. For example, the [SourceHub service on main](https://github.com/shinzonetwork/shinzohub/blob/main/proto/shinzonetwork/sourcehub/v1/tx.proto) omits `DeleteStreamAccess`.

Use the package and request type to construct the Cosmos type URL. For example, the RPC `shinzonetwork.indexer.v1.Msg/AddIndexerAssertion` takes `/shinzonetwork.indexer.v1.MsgIndexerAssertion`.

### SourceHub transactions

[`shinzonetwork.sourcehub.v1`](https://github.com/shinzonetwork/shinzohub/blob/develop/proto/shinzonetwork/sourcehub/v1/tx.proto) RPCs are **admin-only**. The `signer` must be a ShinzoHub admin.

| RPC | Request type | Request fields | Purpose |
| --- | --- | --- | --- |
| `RegisterSourcehubICA` | `MsgRegisterSourcehubICA` | `signer` (string), `controller_connection_id` (string), `host_connection_id` (string) | Register ShinzoHub’s interchain account (ICA) on SourceHub using both IBC connection IDs. |
| `RegisterShinzoPolicy` | `MsgRegisterShinzoPolicy` | `signer` (string) | Register Shinzo’s access control policy on SourceHub. |
| `RegisterShinzoObjects` | `MsgRegisterShinzoObjects` | `signer` (string), `resources` (repeated string) | Register the listed primitive objects under the policy. |
| `RequestStreamAccess` | `MsgRequestStreamAccess` | `signer` (string), `resource` (Resource), `stream_id` (string), `did` (string), `expiration` (uint64) | Add the DID as a subscriber to the stream. |
| `DeleteStreamAccess` | `MsgDeleteStreamAccess` | `signer` (string), `resource` (Resource), `stream_id` (string), `did` (string) | Remove the DID from the stream’s subscribers. |

For both access RPCs, `resource` selects `RESOURCE_PRIMITIVE` (0) or `RESOURCE_VIEW` (1). The [request handler](https://github.com/shinzonetwork/shinzohub/blob/develop/x/sourcehub/keeper/msg_server_request_stream_access.go) ignores `expiration`. Use `DeleteStreamAccess` to revoke access.

### Indexer transactions

[`shinzonetwork.indexer.v1`](https://github.com/shinzonetwork/shinzohub/blob/develop/proto/shinzonetwork/indexer/v1/tx.proto) RPCs are **admin-only**. The `signer` must be a ShinzoHub admin.

| RPC | Request type | Request fields | Purpose |
| --- | --- | --- | --- |
| `AddIndexerAssertion` | `MsgIndexerAssertion` | `signer` (string), `source_chain` (string), `source_chain_id` (uint64), `validator_pubkey` (bytes), `assertion_authority` (bytes), `nonce` (uint64), `chain_specific` (bytes), `operator_address` (string), `payout_address` (string) | Create or update the validator’s indexer assertion. |
| `SetPayout` | `MsgSetPayout` | `signer` (string), `source_chain_id` (uint64), `validator_pubkey` (bytes), `payout_address` (string), `nonce` (uint64) | Change the indexer’s payout address. |
| `RevokeIndexer` | `MsgRevokeIndexer` | `signer` (string), `source_chain_id` (uint64), `validator_pubkey` (bytes), `nonce` (uint64) | Revoke the indexer identified by source chain ID and validator public key. |

### Settlement transactions

[`shinzonetwork.settlement.v1`](https://github.com/shinzonetwork/shinzohub/blob/develop/proto/shinzonetwork/settlement/v1/tx.proto) uses the signer shown for each RPC. The [settlement handler](https://github.com/shinzonetwork/shinzohub/blob/develop/x/settlement/keeper/msg_server.go) does not require admin privileges.

| RPC | Request type | Request fields | Caller | Purpose |
| --- | --- | --- | --- | --- |
| `Claim` | `MsgClaim` | `claimer` (string), `amount` (string) | Balance owner (`claimer`) | Transfer a positive integer amount from the signer’s pending settlement balance to their wallet. |
| `AccountSettle` | `MsgAccountSettle` | `submitter` (string), `epoch` (uint64), `payments` (repeated SettlePayment), `debits` (repeated SettleDebit), `pools` (repeated PoolUpdate) | Any account signing as `submitter` | Queue host and indexer credits and query balance debits for the current epoch. Update pool statistics immediately. |

Each entry in `MsgAccountSettle` has the following fields.

- `SettlePayment` contains `did` (string), `amount` (string).
- `SettleDebit` contains `address` (string), `amount` (string).
- `PoolUpdate` contains `pool_address` (string), `price` (string), `utilization` (uint64), `rewards` (string), `number_of_queries` (uint64).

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

1. On the current testnet, the assertion is submitted to ShinzoHub as a `MsgIndexerAssertion` message signed by an admin key. No outpost contract or relayer is involved.
1. ShinzoHub's indexer module stores the assertion.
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
1. EVM relayer subscribes to `PaymentCreated`, builds `MsgRequestStreamAccess`, and broadcasts the admin-signed transaction to ShinzoHub.
1. ShinzoHub handler builds `MsgDirectPolicyCmd` with `SetRelationshipCmd`, sends via ICA. Grants user's DID read access on SourceHub.
1. ShinzoHub emits `AccessRequestSuccess` event.

## Endpoints

See the [testnet endpoints](/reference/tools/#testnet-endpoints) and [devnet endpoints](/reference/tools/#devnet-endpoints) tables in Tools for EVM JSON-RPC (HTTP and WebSocket), CometBFT RPC, REST / LCD, gRPC, and the availability of an Explorer and faucet for each network. Connection schemes and ports are maintained there.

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
