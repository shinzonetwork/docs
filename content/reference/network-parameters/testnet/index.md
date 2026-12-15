+++
title = "Testnet network parameters"
description = "Verified ShinzoHub testnet fees, consensus block limits, and observed block timing."
+++

These values were checked against the public testnet on **15 December 2026**. They are a snapshot, not a guarantee that parameters will remain unchanged. The chain ID is `91273001`; endpoint details are in [ShinzoHub](/reference/components/shinzohub/#endpoints).

## Fees

- `no_base_fee`: `true`.
- `base_fee`: `0`.
- `min_gas_price`: `0`.
- `min_gas_multiplier`: `0.5`.
- `eth_gasPrice`: `0x0`.
- `eth_maxPriorityFeePerGas`: `0x0`.

EVM transactions can currently use zero gas fees. Integrations should accept a zero RPC fee estimate instead of replacing it with an Ethereum gas-price floor or treating it as a missing value. Estimate gas normally: zero fees do not remove execution limits. Transfers of SHNZ still require the amount being transferred, and a wallet or client that chooses a nonzero gas price can still pay fees.

`min_gas_price` above is the on-chain fee-market parameter. A node's local Cosmos transaction admission setting, `minimum-gas-prices`, is separate and must be checked by its operator. Do not infer that setting from the EVM fee RPCs.

### Check fee settings

```shell
LCD=http://testnet.shinzo.network:1317
EVM_RPC=http://testnet.shinzo.network:8545
curl -fsS "$LCD/cosmos/evm/feemarket/v1/params" | jq '.params'
curl -fsS "$EVM_RPC" -H 'Content-Type: application/json' --data \
  '[{"jsonrpc":"2.0","method":"eth_gasPrice","params":[],"id":1},{"jsonrpc":"2.0","method":"eth_maxPriorityFeePerGas","params":[],"id":2}]'
```

## Block timing and limits

- Target `timeout_commit`: **TBD — deployed validator configuration pending confirmation**.
- Observed mean block interval: **approximately 1.397 seconds**, measured over 1,000 intervals between heights `9854297` and `9855297` on 15 December 2026.
- `max_bytes`: `104857600` bytes (100 MiB).
- `max_gas`: `10000000000` gas units per block.

The limits were returned by `/consensus_params` at height `9855297`. The live `max_gas` matches the intended script value; no live correction was needed for this snapshot. This does not resolve the separate [local genesis script bug](/reference/network-parameters/#set-the-genesis-block-limits).

The earlier measurement in [docs#604](https://github.com/shinzonetwork/docs/issues/604) averaged about 1.38 seconds across 992 intervals on 2 December 2026. Neither sample establishes a fixed two-second or sub-second block-time guarantee, nor reveals the configured `timeout_commit`.

### Check consensus limits

```shell
COMET_RPC=http://testnet.shinzo.network:26657
curl -fsS "$COMET_RPC/consensus_params" |
  jq '.result | {block_height, block: .consensus_params.block}'
```

Keep the returned height with any recorded limits. `max_gas = -1` means unlimited, not zero. For the deployed timeout, operators must inspect `[consensus].timeout_commit` in their node's `config/config.toml` and any startup overrides; it is not returned by this endpoint.

### Measure block time

Query two available heights and divide their timestamp difference by their height difference. This sample reproduces the measurement above; use recent heights for a current measurement, or if these blocks have been pruned:

```shell
COMET_RPC=http://testnet.shinzo.network:26657
for HEIGHT in 9854297 9855297; do
  curl -fsS "$COMET_RPC/block?height=$HEIGHT" |
    jq '.result.block.header | {height, time}'
done
```

The timestamps were `2026-12-15T13:06:33.029990962Z` and `2026-12-15T13:29:49.590385252Z`: about 1,396.560 seconds divided by 1,000 intervals. Use a sufficiently long sample and report its heights and date; one interval can be misleading.
