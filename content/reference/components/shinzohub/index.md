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

The custom modules behind the ShinzoHub precompiles include the following.

| Module | Path | Purpose |
| --- | --- | --- |
| admin | `x/admin/` | Network administration, governance |
| sourcehub | `x/sourcehub/` | ICA controller, sends messages to SourceHub |
| host | `x/host/` | Host registration data |
| indexer | `x/indexer/` | Indexer assertions and registrations |
| pool | `x/pool/` | View pools and membership |
| querybalance | `x/querybalance/` | Query balances |
| settlement | `x/settlement/` | Earnings and claims |
| view | `x/view/` | View metadata after registration |

These run alongside the standard Cosmos SDK modules (auth, bank, staking, mint, distribution, slashing, gov, etc.) and the EVM/ERC20 modules.

Some older docs reference "Access Module" and "Registry Module." These do not exist. The registries are EVM precompiles, and access control lives on SourceHub.

## Precompiles

ShinzoHub exposes Cosmos SDK functionality at fixed EVM addresses. Left-pad each short address with zeros to 20 bytes for JSON-RPC calls. For example, IndexerRegistry is `0x0000000000000000000000000000000000000212`.

The network columns show whether `active_static_precompiles` lists the address. Local uses the [test node](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/scripts/test_node.sh#L96) and [ICA node](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/scripts/ica/start_shinzohub_node.sh#L83) genesis scripts. Devnet and testnet reflect the network parameters on December 26, 2026. To check the current list, request `GET /cosmos/evm/vm/v1/params` from the network’s [REST endpoint](#endpoints) and read `params.active_static_precompiles`.

| Address | Precompile | Purpose | Interface | Local | Devnet | Testnet |
| --- | --- | --- | --- | --- | --- | --- |
| `0x0100` | P-256 | Verify P-256 signatures. | [Raw input](https://github.com/cosmos/evm/blob/v0.4.1/precompiles/p256/p256.go) | Yes | Yes | Yes |
| `0x0210` | ViewRegistry | Register views and look up view metadata. | [ABI](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/app/precompiles/viewregistry/abi.json) | Yes | Yes | Yes |
| `0x0211` | HostRegistry | Register hosts and look up their DIDs and endpoints. | [ABI](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/app/precompiles/hostregistry/abi.json) | Yes | Yes | Yes |
| `0x0212` | IndexerRegistry | Register asserted indexers and look up their source chains. | [ABI](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/app/precompiles/indexerregistry/abi.json) | Yes | No | Yes |
| `0x0213` | PoolRegistry | Register demand for views and manage pool membership. | [ABI](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/app/precompiles/poolregistry/abi.json) | Yes | No | Yes |
| `0x0214` | QueryBalance | Fund and check query balances. | [ABI](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/app/precompiles/querybalance/abi.json) | Yes | No | Yes |
| `0x0216` | Settlement | Check pending earnings and claim funds. | [ABI](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/app/precompiles/settlement/abi.json) | Yes | No | Yes |
| `0x0400` | Bech32 | Convert between Bech32 and EVM addresses. | [ABI](https://github.com/cosmos/evm/blob/v0.4.1/precompiles/bech32/abi.json) | Yes | Yes | Yes |
| `0x0800` | Staking | Delegate, redelegate and undelegate tokens. | [ABI](https://github.com/cosmos/evm/blob/v0.4.1/precompiles/staking/abi.json) | Yes | Yes | Yes |
| `0x0801` | Distribution | Withdraw staking rewards and validator commissions. | [ABI](https://github.com/cosmos/evm/blob/v0.4.1/precompiles/distribution/abi.json) | Yes | Yes | Yes |
| `0x0802` | ICS-20 | Transfer tokens over IBC. | [ABI](https://github.com/cosmos/evm/blob/v0.4.1/precompiles/ics20/abi.json) | Yes | Yes | Yes |
| `0x0803` | Vesting | Reserved for token vesting. | [Address only](https://github.com/cosmos/evm/blob/v0.4.1/x/vm/types/precompiles.go) | Yes | Yes | Yes |
| `0x0804` | Bank | Query token balances and supply. | [ABI](https://github.com/cosmos/evm/blob/v0.4.1/precompiles/bank/abi.json) | Yes | Yes | Yes |
| `0x0805` | Gov | Submit proposals, deposit funds and vote. | [ABI](https://github.com/cosmos/evm/blob/v0.4.1/precompiles/gov/abi.json) | Yes | Yes | Yes |
| `0x0806` | Slashing | Query signing information and unjail validators. | [ABI](https://github.com/cosmos/evm/blob/v0.4.1/precompiles/slashing/abi.json) | No | No | No |

The [ShinzoHub implementation](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/app/precompiles.go) on `develop` registers no handler for Vesting, even though the lists include `0x0803`. It registers Slashing at `0x0806`, which the two scripts and both networks omit. Check the chain’s configuration before relying on either address.

### View Registry (0x0210)

`ViewRegistry.register(bytes)` reads the SDL type name from the view bundle and derives the view address from the caller and bundle bytes. It returns the view address and name and emits `ViewCreated`.

### Host Registry (0x0211)

`HostRegistry.register` takes the node identity public key, signature, signed message, connection string and endpoint address. Its `Registered` log includes the host’s DID, connection string and endpoint address.

### Indexer Registry (0x0212)

The operator must have an [assertion](../outpost#validator-assertions) on ShinzoHub before calling `IndexerRegistry.register`. The registry verifies the node identity signature and looks up the assertion by operator address. Repeating an unchanged registration emits no new `Registered` log.

## Event names

For `eth_getLogs`, filter by the emitting precompile’s full address and the first entry in `topics` (`topic0`). HostRegistry and IndexerRegistry both emit `Registered`. The indexer event includes an extra `uint64` source chain ID, so the two filters use different hashes.

The table covers the six custom precompile ABIs at [ShinzoHub commit `dc1223c`](https://github.com/shinzonetwork/shinzohub/tree/dc1223cce82cb6b5c682601a0f36ec5246c66244/app/precompiles). Each `topic0` is the Keccak-256 hash of the exact signature shown. The nested parentheses in `PoolCreated` represent the single-field pool configuration tuple.

| Address | Event signature | `topic0` |
| --- | --- | --- |
| `0x0210` | `ViewCreated(address,address,string)` | `0xba0dabdfe58b6c148a7dd196e9ef26166974311aa7df2c74f27055777bcd322d` |
| `0x0211` | `Registered(address,bytes,string,string)` | `0xf08f749fdddc17d43ca6cb785121c34bdfdc1d673721f6986bbdd50379b6c213` |
| `0x0212` | `Registered(address,bytes,string,string,uint64)` | `0xf48b27cd6307a79362e8d2379c930c44d0e44ade8e873465ff7acc97aa85cbba` |
| `0x0213` | `DemandRegistered(address,address,uint256)` | `0xbe8fceec615392b8845aab3d82a597f8900d1ca4599c638063c94802e47c67e7` |
| `0x0213` | `PoolCreated(address,address,(uint64))` | `0x8b57a2195f267af99f9096adb1f04d4d61e781552f3dd171cab2cf4675640e52` |
| `0x0214` | `Funded(address,address,uint256)` | `0x3b5083eec1a1116c56de5d6841cff8efc6a0aec9850e836ec509d6ce024ea561` |
| `0x0216` | `Claimed(address,uint256,uint256)` | `0x987d620f307ff6b94d58743cb7a7509f24071586a77759b77c2d4e29f75a2f9a` |

For CometBFT subscriptions, use the Cosmos SDK event names instead. The registration events are [`view.view_registered`](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/x/view/types/keys.go), [`host.host_registered`](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/x/host/types/keys.go) and [`indexer.indexer_registered`](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/x/indexer/types/keys.go). The indexer module emits `indexer.indexer_asserted` for the earlier assertion step.

## The sourcehub module (x/sourcehub)

This module holds the ICA controller logic. It stores ICA connection metadata (controller/host connection IDs), builds and sends ICA packets to SourceHub, and uses a hardcoded 5-minute timeout on all `SendTx` calls.

When a precompile registration triggers an ICA call, the keeper constructs a `MsgDirectPolicyCmd` wrapping a `RegisterObjectCmd` or `SetRelationshipCmd`, packs it into a `CosmosTx` envelope, and sends it over ICA. The Hermes relayer picks up the packet asynchronously.

The ICA relay is asynchronous. The EVM transaction completes and returns a receipt before SourceHub processes the packet. If the ICA packet fails or times out, the EVM transaction has still succeeded.

Key file: `x/sourcehub/keeper/keeper.go`

## Payment and access flow

The path from user payment to access grant has four steps:

1. User calls `payment()` on the outpost contract on the source chain, sending the chain's native currency. Contract stores receipt, emits `PaymentCreated`.
1. EVM relayer subscribes to `PaymentCreated`, builds `MsgRequestStreamAccess`, broadcasts to ShinzoHub.
1. ShinzoHub sends a `SetRelationshipCmd` via ICA and emits [`sourcehub.stream_access_pending`](https://github.com/shinzonetwork/shinzohub/blob/dc1223cce82cb6b5c682601a0f36ec5246c66244/x/sourcehub/keeper/msg_server_request_stream_access.go).
1. If SourceHub accepts the command, the user’s DID gains subscriber access to the stream.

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
