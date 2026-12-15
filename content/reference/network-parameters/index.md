+++
title = "Network parameters"
description = "ShinzoHub fees, block timing, consensus limits, and local-node configuration."
+++

ShinzoHub's fee and consensus settings depend on the network. Use the [testnet parameters](/reference/network-parameters/testnet/) for the public testnet and the [mainnet parameters](/reference/network-parameters/mainnet/) for launch settings. Mainnet values remain placeholders until confirmed.

Gas prices and gas limits are different: a zero gas price makes an EVM transaction free of gas fees, but execution still consumes gas and must fit within transaction and block limits. Continue to estimate transaction gas; do not set the gas limit to zero.

The fee-market `min_gas_multiplier` sets the minimum fraction of a transaction's gas limit charged to its sender. A value of `0.5` means at least half of that limit is charged in gas units. It does not make the gas price nonzero. See the [Cosmos EVM parameter definitions](https://pkg.go.dev/github.com/cosmos/evm/x/feemarket/types).

`timeout_commit` is a node's CometBFT configuration setting, not a guaranteed block interval. Consensus rounds, execution, and network latency affect observed block times. `/consensus_params` exposes block limits, but does not expose `timeout_commit`; check the running node's configuration and any startup overrides to confirm it.

## Local ShinzoHub nodes

These instructions apply to the [ShinzoHub repository](https://github.com/shinzonetwork/shinzohub), not the Geth network in [Spinup a local devnet](/build/tutorials/spinup-a-local-devnet/).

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

Expect `timeout_commit = "500ms"`, a successful `jq` check, and the same limits from the running node. Use the [block timestamp measurement](/reference/network-parameters/testnet/#measure-block-time) with the local RPC to verify the observed interval. Approximately 0.5-second blocks are the local test target, not a guarantee under load. Repeat with the ICA script in its configured ICA development environment.

## Devnet

The devnet chain ID is `91273002`. Deployed fee settings, `timeout_commit`, and consensus block limits: **TBD — operator confirmation pending**. Script defaults describe local initialization, not verified public devnet settings. Use the testnet verification commands with the devnet's endpoints to obtain its current values.
