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

See the [testnet endpoints](/reference/tools/#testnet-endpoints) and [devnet endpoints](/reference/tools/#devnet-endpoints) tables in Tools for EVM JSON-RPC (HTTP and WebSocket), CometBFT RPC, REST / LCD, gRPC, and the availability of an Explorer and faucet for each network. Connection schemes and ports are maintained there.

Testnet EVM transactions currently support zero gas fees. See [Testnet network parameters](#testnet-network-parameters) for fee settings, block limits and verification commands.

## Testnet network parameters

The public testnet chain ID is `91273001`. Use the commands below to query its current settings; connection details are listed under [Endpoints](#endpoints).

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

- Target `timeout_commit`: **TBD**.
- Observed mean block interval: **approximately 1.4 seconds**. Actual intervals vary with network conditions.
- `max_bytes`: `104857600` bytes (100 MiB).
- `max_gas`: `10000000000` gas units per block.

#### Check consensus limits

```shell
COMET_RPC=http://testnet.shinzo.network:26657
curl -fsS "$COMET_RPC/consensus_params" |
  jq '.result | {block_height, block: .consensus_params.block}'
```

Keep the returned height with any recorded limits. `max_gas = -1` means unlimited, not zero. For the deployed timeout, operators must inspect `[consensus].timeout_commit` in their node's `config/config.toml` and any startup overrides; it is not returned by this endpoint.

#### Measure block time

Query two recent block heights and divide their timestamp difference by their height difference. This example selects a 100-block interval from the current chain tip and requires `curl` and `jq`:

```shell
COMET_RPC=http://testnet.shinzo.network:26657
LATEST=$(curl -fsS "$COMET_RPC/status" | jq -er '.result.sync_info.latest_block_height')
EARLIER=$((LATEST - 100))
for HEIGHT in "$EARLIER" "$LATEST"; do
  curl -fsS "$COMET_RPC/block?height=$HEIGHT" |
    jq '.result.block.header | {height, time}'
done
```

Divide the elapsed seconds between the returned timestamps by 100 to get the mean block interval. Choose a smaller interval if the node has pruned the earlier block or the chain has fewer than 101 blocks.

## Local ShinzoHub nodes

From the [ShinzoHub repository](https://github.com/shinzonetwork/shinzohub), start a local node with a 500 ms commit timeout target. Use a disposable node home because `CLEAN=true` deletes its contents.

```shell
CHAIN_ID=91273003 HOME_DIR="$HOME/.shinzohub-parameters-test" \
  BLOCK_TIME=500ms CLEAN=true bash scripts/test_node.sh
```

In another terminal, check the configured timeout, genesis limits and running node’s block limits.

```shell
NODE_HOME="$HOME/.shinzohub-parameters-test"
grep '^timeout_commit = ' "$NODE_HOME/config/config.toml"
jq '.consensus.params.block' "$NODE_HOME/config/genesis.json"
curl -fsS http://localhost:26657/consensus_params |
  jq '.result | {block_height, block: .consensus_params.block}'
```

Check that `timeout_commit` is `500ms`. If the initial value differs from `5s`, the scripts can leave it unchanged. To [measure block time](#measure-block-time), use `http://localhost:26657` as `COMET_RPC`.

Both `scripts/test_node.sh` and `scripts/ica/start_shinzohub_node.sh` can leave `max_gas` at `-1` (unlimited) instead of the intended `10000000000`. [ShinzoHub issue #117](https://github.com/shinzonetwork/shinzohub/issues/117) tracks the genesis configuration bug.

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
