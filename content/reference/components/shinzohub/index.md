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

Testnet EVM transactions currently support zero gas fees; see [Testnet network parameters](#testnet-network-parameters) for verified fees, block timing, consensus limits, and commands to check them. For testnet SHNZ to transfer or use in applications, use the [faucet](https://faucet.shinzo.network/). To browse on-chain activity, use the [Explorer](https://explorer.shinzo.network/). See [Tools](/reference/tools/) for the full list of web interfaces and endpoints.

## Testnet network parameters

These values were checked against the public testnet on **15 December 2026**. They are a snapshot, not a guarantee that parameters will remain unchanged. The chain ID is `91273001`; endpoint details are in [Endpoints](#endpoints).

### Fees

- `no_base_fee`: `true`.
- `base_fee`: `0`.
- `min_gas_price`: `0`.
- `min_gas_multiplier`: `0.5`.
- `eth_gasPrice`: `0x0`.
- `eth_maxPriorityFeePerGas`: `0x0`.

EVM transactions can currently use zero gas fees. Integrations should accept a zero RPC fee estimate instead of replacing it with an Ethereum gas-price floor or treating it as a missing value. Estimate gas normally: zero fees do not remove execution limits. Transfers of SHNZ still require the amount being transferred, and a wallet or client that chooses a nonzero gas price can still pay fees.

`min_gas_price` above is the on-chain fee-market parameter. A node's local Cosmos transaction admission setting, `minimum-gas-prices`, is separate and must be checked by its operator. Do not infer that setting from the EVM fee RPCs.

The fee-market `min_gas_multiplier` sets the minimum fraction of a transaction's gas limit charged to its sender. A value of `0.5` means at least half of that limit is charged in gas units. It does not make the gas price nonzero. See the [Cosmos EVM parameter definitions](https://pkg.go.dev/github.com/cosmos/evm/x/feemarket/types).

#### Check fee settings

```shell
LCD=http://testnet.shinzo.network:1317
EVM_RPC=http://testnet.shinzo.network:8545
curl -fsS "$LCD/cosmos/evm/feemarket/v1/params" | jq '.params'
curl -fsS "$EVM_RPC" -H 'Content-Type: application/json' --data \
  '[{"jsonrpc":"2.0","method":"eth_gasPrice","params":[],"id":1},{"jsonrpc":"2.0","method":"eth_maxPriorityFeePerGas","params":[],"id":2}]'
```

### Block timing and limits

`timeout_commit` is a node's CometBFT configuration setting, not a guaranteed block interval. Consensus rounds, execution, and network latency affect observed block times. `/consensus_params` exposes block limits, but does not expose `timeout_commit`; check the running node's configuration and any startup overrides to confirm it.

- Target `timeout_commit`: **TBD — deployed validator configuration pending confirmation**.
- Observed mean block interval: **approximately 1.397 seconds**, measured over 1,000 intervals between heights `9854297` and `9855297` on 15 December 2026.
- `max_bytes`: `104857600` bytes (100 MiB).
- `max_gas`: `10000000000` gas units per block.

The limits were returned by `/consensus_params` at height `9855297`. The live `max_gas` matches the intended script value; no live correction was needed for this snapshot. This does not resolve the separate [local genesis script bug](#set-the-genesis-block-limits).

The earlier measurement in [docs#604](https://github.com/shinzonetwork/docs/issues/604) averaged about 1.38 seconds across 992 intervals on 2 December 2026. Neither sample establishes a fixed two-second or sub-second block-time guarantee, nor reveals the configured `timeout_commit`.

#### Check consensus limits

```shell
COMET_RPC=http://testnet.shinzo.network:26657
curl -fsS "$COMET_RPC/consensus_params" |
  jq '.result | {block_height, block: .consensus_params.block}'
```

Keep the returned height with any recorded limits. `max_gas = -1` means unlimited, not zero. For the deployed timeout, operators must inspect `[consensus].timeout_commit` in their node's `config/config.toml` and any startup overrides; it is not returned by this endpoint.

#### Measure block time

Query two available heights and divide their timestamp difference by their height difference. This sample reproduces the measurement above; use recent heights for a current measurement, or if these blocks have been pruned:

```shell
COMET_RPC=http://testnet.shinzo.network:26657
for HEIGHT in 9854297 9855297; do
  curl -fsS "$COMET_RPC/block?height=$HEIGHT" |
    jq '.result.block.header | {height, time}'
done
```

The timestamps were `2026-12-15T13:06:33.029990962Z` and `2026-12-15T13:29:49.590385252Z`: about 1,396.560 seconds divided by 1,000 intervals. Use a sufficiently long sample and report its heights and date; one interval can be misleading.

## Local ShinzoHub nodes

These instructions apply to the [ShinzoHub repository](https://github.com/shinzonetwork/shinzohub).

As checked on 15 December 2026, both [`scripts/test_node.sh`](https://github.com/shinzonetwork/shinzohub/blob/main/scripts/test_node.sh) and [`scripts/ica/start_shinzohub_node.sh`](https://github.com/shinzonetwork/shinzohub/blob/main/scripts/ica/start_shinzohub_node.sh) have the configuration bugs tracked in [docs#609](https://github.com/shinzonetwork/docs/issues/609). The fixes below must be applied in that repository; this documentation does not change the scripts.

### Apply the requested block time

Both scripts match the old `timeout_commit = "5s"` default. CometBFT v0.38.19 initializes it to `1s`, so the replacement silently does nothing. Replace the timeout-editing line in each script with this GNU sed command (Linux):

```shell
sed -i -e 's/^timeout_commit = .*/timeout_commit = "'"$BLOCK_TIME"'"/' "$HOME_DIR/config/config.toml"
```

This matches the key independently of its previous value. `scripts/test_node.sh` defaults `BLOCK_TIME` to `5s`; the ICA script defaults it to `1s`. Pass `BLOCK_TIME=500ms` explicitly when testing a half-second local target.

### Set the genesis block limits

In both scripts, replace the `max_gas` update with:

```shell
update_test_genesis '.consensus["params"]["block"]["max_gas"]="10000000000"'
```

Keep the adjacent `max_bytes` update at `104857600` (100 MiB). Cosmos SDK v0.53 reads these genesis limits from `.consensus.params.block`. Writing `.consensus_params.block.max_gas` leaves the effective value unchanged, potentially at `-1` (unlimited).

These are fresh-genesis settings. Editing genesis does not update an existing chain's consensus parameters. Do not reset a public node to apply them; coordinate any live consensus-parameter change with the network operators.

### Verify a fresh local node

After correcting the scripts, run from the ShinzoHub repository using a disposable node home. `CLEAN=true` deletes that home and regenerates development keys and chain state; never point it at a production or funded node.

```shell
CHAIN_ID=91273003 HOME_DIR="$HOME/.shinzohub-parameters-test" \
  BLOCK_TIME=500ms CLEAN=true bash scripts/test_node.sh
```

In another terminal:

```shell
NODE_HOME="$HOME/.shinzohub-parameters-test"
grep '^timeout_commit = ' "$NODE_HOME/config/config.toml"
jq -e '.consensus.params.block |
  .max_gas == "10000000000" and .max_bytes == "104857600"' \
  "$NODE_HOME/config/genesis.json"
curl -fsS http://localhost:26657/consensus_params |
  jq '.result | {block_height, block: .consensus_params.block}'
```

Expect `timeout_commit = "500ms"`, a successful `jq` check, and the same limits from the running node. Use the [block timestamp measurement](#measure-block-time) with the local RPC to verify the observed interval. Approximately 0.5-second blocks are the local test target, not a guarantee under load. Repeat with the ICA script in its configured ICA development environment.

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
