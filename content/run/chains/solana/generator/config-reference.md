+++
path = "run/solana/generator/config-reference"
aliases = ["run/chains/solana/mainnet/generator/config-reference"]
title = "Config Reference"
description = "Solana adapter settings and storage defaults for the Shinzo Generator."
template = "chain-page.html"
[extra]
chain = "solana"
product = "generator"
task = "config-reference"
+++

The Solana binary uses [config/config_solana.yaml](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/config/config_solana.yaml) when started with `mise run solana-start`. Environment variables override the corresponding YAML values.

## Chain selection

```yaml
chain:
  name: "Solana"
  network: "Mainnet"
  adapter: "solana"
  hub: "testnet.shinzo.network"
```

Keep `network` aligned with the source RPC endpoint. The name and network form the collection prefix `Solana__Mainnet`. The `hub` setting points to ShinzoHub testnet for registration. Keep `network: "Mainnet"` when indexing Solana Mainnet, even when registering on testnet.

## Solana RPC settings

The following keys belong under `solana`.

| YAML key | Environment variable | Behavior |
| --- | --- | --- |
| `rpc_url` | `SOLANA_RPC_URL` | Required HTTP JSON-RPC URL for your Solana node. |
| `ws_url` | `SOLANA_WS_URL` | Optional `ws://` or `wss://` endpoint for slot notifications. |
| `api_key` | `SOLANA_API_KEY` | Optional HTTP authentication header value. |
| `api_key_type` | `SOLANA_API_KEY_TYPE` | Header name. Defaults to `x-api-key` when a key is supplied. |
| `archive_rpc_url` | `SOLANA_ARCHIVE_RPC_URL` | Optional archive endpoint for backfill below the primary node’s earliest available slot. |
| `commitment` | `SOLANA_COMMITMENT` | Defaults to `confirmed`. Use `finalized` to wait for finality. Block requests reject `processed`. |
| `dial_timeout_seconds` | `SOLANA_DIAL_TIMEOUT_SECONDS` | Connection timeout in seconds. Defaults to 10. |
| `skip_verify_delay_ms` | `SOLANA_SKIP_VERIFY_DELAY_MS` | Delay between retries before treating a missing slot near the tip as skipped, default 250 ms. |

If you set `SOLANA_API_KEY`, the Generator sends the same header to the primary RPC, archive RPC, and WebSocket endpoints you configure. Only use endpoints you trust with that key.

The YAML setting `max_supported_transaction_version: 1` sets `maxSupportedTransactionVersion` in `getBlock` requests. The Generator requests block rewards by default. Set `rewards: false` to omit them.

## Starting slot and restarts

The Solana adapter uses **slot numbers** for `indexer.start_height`. A slot can pass without a block, so consecutive blocks can have nonconsecutive slot numbers.

- **First start with an empty store** — With `start_height: 0` and `start_buffer: 100`, indexing starts 100 slots behind the latest slot.
- **Historical indexing** — For an empty store, set `INDEXER_START_HEIGHT` to the first slot you want to fetch. If your node has pruned that history, also set `SOLANA_ARCHIVE_RPC_URL`.
- **Restart with stored blocks** — The [indexer](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/pkg/indexer/indexer.go) normally resumes at the next slot after the highest stored block. If the gap exceeds `start_buffer`, it skips ahead to the latest slot minus that buffer. Changing `start_height` does not rewind an existing store.

## Indexing and storage

- `indexer.concurrent_blocks: 2` allows two blocks at a time. `indexer.blocks_per_minute: 500` limits the indexing rate.
- Embedded DefraDB stores data in `./.defra-solana` and identity keys in the sibling `./keys` directory. Supply the keyring secret through `DEFRADB_KEYRING_SECRET`.
- The pruning target is 18,000 blocks. Each snapshot covers a range of 100 slots. The Generator keeps up to 540 files in `./.defra-solana/snapshots`. For bounded retention, keep `snapshot.max_snapshots × snapshot.blocks_per_file` at least as large as `pruner.max_blocks`.

## Resource limits

The default `defradb.p2p.resource_memory_mib` is 10,240 MiB. On an 8 GB machine, reduce this budget to leave room for the database, indexer, and operating system. If you set a Go memory limit, keep the P2P budget below `GOMEMLIMIT` and the Go limit below the container limit.

Check `ulimit -n` before startup. The configured `defradb.p2p.resource_file_descriptors` (8,192 by default) must fit within that limit.

## Ports and schema access

| Default address or port | Purpose |
| --- | --- |
| `localhost:9181` | Local DefraDB API. Keep this endpoint private. |
| TCP `9171` | P2P connections. Peers need to reach the address you advertise. |
| TCP `8080` | Generator health, registration, and schema requests. The dashboard checks `/health` to determine whether your Generator is online. |

With `SCHEMA_AUTH_MODE=token`, supply one or more comma-separated tokens through `SCHEMA_API_KEYS`. The client ignores schema keys in YAML. Without keys, requests to the schema endpoint return HTTP 503 in token mode.
