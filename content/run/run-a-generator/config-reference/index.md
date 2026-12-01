+++
title = "Config reference"
description = "Reference for every Generator client config field: YAML key, default, env var override, and whether the field is actually read."
+++

The Generator client loads configuration from a YAML file (default `config/config.yaml`) and then applies environment variable overrides on top. Fields left unset in both the YAML and env vars receive code defaults from `applyDefaults` in `config/config.go`.

Env vars override YAML values. Where the shipped `config.yaml` sets a different value than the code default, both are noted below.

## chain

Identifies which EVM chain the Generator reads. Collection names are derived as `{name}__{network}__Block`, etc.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `name` | string | `Ethereum` | no | `CHAIN_NAME` | Chain name. Also supports `Arbitrum`, `Optimism`, `Avalanche`, or any EVM chain. |
| `network` | string | `Mainnet` | no | `CHAIN_NETWORK` | Network name, for example `Mainnet` or `Testnet`. |
| `hub` | string | empty | no | `SHINZOHUB_REST_BASE` | ShinzoHub hostname the health page uses to query the ShinzoHub REST API. Hostname only, no scheme or port. Shipped `config.yaml` sets `testnet.shinzo.network`. |
| `adapter` | string | `evm` | no | `CHAIN_ADAPTER` | Chain adapter. Only `evm` is supported; any other value fails validation. Shipped `config.yaml` sets `evm`. |

Shinzo supports multiple EVM chains. See [shinzo.network/chains](https://shinzo.network/chains) for the current list. The shipped `config.yaml` lists Arbitrum, Optimism, and Avalanche, and any EVM-compatible chain can likely be read by setting `chain.name` and `chain.network` to the correct values and pointing `geth.node_url` at a compatible RPC endpoint. The codebase is being refactored from EVM-only to a `Chain` interface with chain-specific Fetcher and Converter components, which will formalize multi-chain support. See [Chain abstraction](/reference/components/generator-client#chain-abstraction-in-progress) for the current state.

## defradb

Embedded database configuration. DefraDB handles storage, P2P replication, content addressing, and query serving.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `url` | string | empty | yes if `embedded` is false | `DEFRADB_URL` | DefraDB API URL. When `embedded` is true and `url` is empty, DefraDB runs on a random port. `DEFRADB_HOST` with optional `DEFRADB_PORT` also constructs this URL. |
| `keyring_secret` | string | empty | no | `DEFRADB_KEYRING_SECRET` | Encryption secret for the DefraDB keyring. Must stay the same across restarts or the existing identity becomes unreadable. |
| `embedded` | bool | false | no | (none) | When true, runs an embedded DefraDB instance. When false, requires a non-empty `url` pointing to an external DefraDB. Shipped `config.yaml` sets true. |

### defradb p2p

P2P networking configuration. The Generator pushes data out over libp2p and rejects all incoming replication.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `enabled` | bool | false | no | `DEFRADB_P2P_ENABLED` | Enable P2P networking. Shipped `config.yaml` sets true. |
| `accept_incoming` | bool | false | no | `DEFRADB_P2P_ACCEPT_INCOMING` | Accept incoming P2P documents. false means reject all. The Generator is a source of truth and should keep this false. |
| `bootstrap_peers` | string array | empty | no | (none) | P2P bootstrap peer multiaddrs. Peers are also discovered through `EntityRegistered` events from ShinzoHub. |
| `listen_addr` | string | empty | no | `DEFRADB_P2P_LISTEN_ADDR` | Multiaddr to listen on for P2P connections. Shipped `config.yaml` sets `/ip4/0.0.0.0/tcp/9171`. |
| `max_retries` | int | 0 | no | (none) | Connection attempts before marking a peer as failed. Shipped `config.yaml` sets 5. |
| `retry_base_delay_ms` | int | 0 | no | (none) | Base delay in milliseconds for exponential backoff (1s, 2s, 4s, 8s, 16s). Shipped `config.yaml` sets 1000. |
| `reconnect_interval_ms` | int | 0 | no | (none) | Interval in milliseconds to check for disconnected peers. Shipped `config.yaml` sets 60000. |
| `enable_auto_reconnect` | bool | false | no | (none) | Automatically reconnect to failed or disconnected peers. Shipped `config.yaml` sets true. |
| `resource_memory_mib` | int | 10240 | no | `DEFRADB_P2P_RESOURCE_MEMORY_MIB` | Memory budget the libp2p resource manager may use across all peers and streams. Keep below `GOMEMLIMIT`. Shipped `config.yaml` sets 10240. |
| `resource_file_descriptors` | int | 8192 | no | `DEFRADB_P2P_RESOURCE_FILE_DESCRIPTORS` | File descriptor budget for the resource manager. Only read when `resource_memory_mib` is set. Shipped `config.yaml` sets 8192. |
| `max_streams_per_peer` | int | 4096 | no | `DEFRADB_P2P_MAX_STREAMS_PER_PEER` | Concurrent streams one peer may open in each direction. Too low and peers get their streams reset with error 4098. Shipped `config.yaml` sets 4096. |

The resource-manager defaults are applied by `pkg/defradb/defra.go` when the DefraDB node is built, not by `applyDefaults` in `config/config.go`.

### defradb store

Badger storage engine configuration. All cache and compaction fields map directly to Badger options.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `path` | string | empty | no | `DEFRADB_STORE_PATH` | Path to the DefraDB data directory. Shipped `config.yaml` sets `./.defra`. |
| `block_cache_mb` | int64 | 0 | no | `DEFRADB_BLOCK_CACHE_MB` | Badger block cache size in MB. Shipped `config.yaml` sets 512. |
| `memtable_mb` | int64 | 0 | no | `DEFRADB_MEMTABLE_MB` | Badger memtable size in MB. Shipped `config.yaml` sets 64. |
| `index_cache_mb` | int64 | 0 | no | `DEFRADB_INDEX_CACHE_MB` | Badger index cache size in MB. Shipped `config.yaml` sets 256. |
| `num_compactors` | int | 0 | no | `DEFRADB_NUM_COMPACTORS` | Number of Badger compaction workers. Shipped `config.yaml` sets 4. |
| `num_level_zero_tables` | int | 0 | no | `DEFRADB_NUM_LEVEL_ZERO_TABLES` | L0 tables before compaction starts. Shipped `config.yaml` comments this out. |
| `num_level_zero_tables_stall` | int | 0 | no | `DEFRADB_NUM_LEVEL_ZERO_TABLES_STALL` | L0 tables that trigger write stalls. Shipped `config.yaml` comments this out. |
| `value_log_file_size_mb` | int64 | 0 | no | (none) | Size of each value log file in MB. Smaller files mean more effective GC. Shipped `config.yaml` sets 128. |

## geth

Connection details for the execution node. The Generator does not run a node. It reads from one you provide. (The `geth` section name is historical; it accepts any compatible JSON-RPC and WebSocket endpoint.) Startup only fails when both connections fail.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `node_url` | string | empty | one of the two | `GETH_RPC_URL` | JSON-RPC endpoint URL. Used for full block fetches, gap fills, and historical ranges. |
| `ws_url` | string | empty | one of the two | `GETH_WS_URL` | WebSocket endpoint URL. The Generator makes no subscriptions. It sends every RPC call over the WebSocket connection when it is available and falls back to HTTP when it is not. |
| `api_key` | string | empty | no | `GETH_API_KEY` | API key for node authentication. Leave empty for same-VPC nodes without auth. |
| `api_key_type` | string | empty | no | `GETH_API_KEY_TYPE` | Header name for the API key. `x-goog-api-key` for GCP Blockchain Node Engine, `x-api-key` for most others. |
| `dial_timeout_seconds` | int | 0 (no limit) | no | `GETH_DIAL_TIMEOUT_SECONDS` | Bounds the startup WebSocket dial in seconds. 0 or negative means no limit. If the WebSocket dial times out while HTTP is connected, the Generator starts on HTTP only. Shipped `config.yaml` sets 10. |

## indexer

Controls how the Generator fetches and processes blocks.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `start_height` | int | 0 | no | `INDEXER_START_HEIGHT` | Block number to start reading from on first run with no existing data. In block mode, 0 means start at the chain tip minus `start_buffer`. Ignored when existing data is present: the Generator resumes from its highest stored block. Must be 0 or higher in block mode. <!-- Follow-on release: restore when tokens mode ships. Tokens mode requires an explicit height greater than zero; see [tokens mode and retention](#tokens-mode-and-retention). --> |
| `concurrent_blocks` | int | 8 | no | `INDEXER_CONCURRENT_BLOCKS` | Number of blocks to process concurrently. Shipped `config.yaml` sets 1. |
| `receipt_workers` | int | 16 | no | `INDEXER_RECEIPT_WORKERS` | Concurrent receipt fetchers per block. Shipped `config.yaml` sets 8. |
| `max_docs_per_txn` | int | 1000 | no | `INDEXER_MAX_DOCS_PER_TXN` | Document threshold for single-transaction block creation. Shipped `config.yaml` sets 100. |
| `max_tx_docs_per_batch` | int | 0 | no | `INDEXER_MAX_TX_DOCS` | Per-batch document size for transactions. 0 means use `max_docs_per_txn`. Shipped `config.yaml` sets 100. |
| `max_log_docs_per_batch` | int | 0 | no | `INDEXER_MAX_LOG_DOCS` | Per-batch document size for logs. 0 means use `max_docs_per_txn`. Shipped `config.yaml` sets 125. |
| `max_ale_docs_per_batch` | int | 0 | no | `INDEXER_MAX_ALE_DOCS` | Per-batch document size for access list entries. 0 means use `max_docs_per_txn`. Shipped `config.yaml` sets 500. |
| `blocks_per_minute` | int | 0 | no | `INDEXER_BLOCKS_PER_MINUTE` | Block processing rate limit. 0 means no limit. Shipped `config.yaml` sets 60. |
| `health_server_port` | int | 8080 | no | `INDEXER_HEALTH_SERVER_PORT` | Health server port. Set to -1 to disable. |
| `open_browser_on_start` | bool | false | no | (none) | Auto-open the health page in a browser on startup. |
| `start_buffer` | int | 100 | no | `INDEXER_START_BUFFER` | Start this many blocks before chain tip when skipping ahead. |
| `schema_auth_mode` | string | `token` | no | `SCHEMA_AUTH_MODE` | Auth mode for the `/api/v1/schema` endpoints. One of `none`, `token`, or `mtls`. Empty defaults to `token`. `mtls` is not yet implemented. Shipped `config.yaml` sets `${SCHEMA_AUTH_MODE}` (env-substituted). |
| `schema_api_keys` | string array | empty | yes if `schema_auth_mode` is `token` | `SCHEMA_API_KEYS` | Bearer tokens accepted for `/api/v1/schema` endpoints when mode is `token`. Comma-separated. Not settable in `config.yaml` (the field uses `yaml:"-"`); provide via `SCHEMA_API_KEYS` or every schema request returns 503. |

## pruner

Removes old data to keep storage bounded. Defaults are applied by `SetDefaults` in `config/config.go` when fields are unset.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `enabled` | bool | false | no | `PRUNER_ENABLED` | Enable automatic pruning. Shipped `config.yaml` sets true. |
| `max_blocks` | int64 | 10000 | no | `PRUNER_MAX_BLOCKS` | Number of blocks to retain. Shipped `config.yaml` sets 1000. <!-- Follow-on release: restore when tokens mode ships. In tokens mode, must be at least twice `indexer.concurrent_blocks`; do not lower it across a restart. --> |
| `docs_per_block` | int | 1000 | no | (none) | Average docs per block, used with `max_blocks` to compute the max document count. Approximately 1057 on a typical EVM mainnet (varies by chain). |
| `prune_threshold` | int64 | 0 | no | `PRUNER_PRUNE_THRESHOLD` | Deprecated. Kept for backward compatibility but unused by the pruner. Shipped `config.yaml` sets 1. |
| `interval_seconds` | int | 60 | no | `PRUNER_INTERVAL_SECONDS` | How often in seconds to check and prune. Shipped `config.yaml` sets 30. |
| `prune_history` | bool | false | no | (none) | Walk DAG chains to delete historical block versions. Two to three times slower. Shipped `config.yaml` sets true. |
| `max_blocks_per_cycle` | int64 | 0 (no limit) | no | (none) | Caps how many blocks one prune cycle may delete. Without a cap, a large backlog produces a cycle long enough that the queue cannot be checkpointed for hours. Shipped `config.yaml` sets 50. |

### Block retention, memory, and disk

The shipped configuration enables pruning and keeps about **1,000 block heights** (`pruner.max_blocks: 1000`); the fallback when this field is unset is 10,000. Raising `max_blocks` retains more history, uses more database disk space, and increases the in-memory bookkeeping needed to track documents for pruning. Lowering it reduces the steady-state storage and bookkeeping, but creates more work to delete any data already outside the new window. It does not immediately release disk space or cure a stalled pruner. Badger's caches are bounded by `block_cache_mb` and `index_cache_mb`; database size is not a direct measure of live heap. Its memory-mapped `.sst` and `.vlog` files also contribute file-backed memory that the kernel can reclaim. Snapshot files have a separate retention limit, `snapshot.max_snapshots`.

A stalled pruner leaves old blocks in the store while indexing adds new ones. On releases that load all document IDs in the excess range during startup cleanup, a large backlog can exhaust memory before deletion finishes. Normal pruning must wait for that cleanup to succeed, so repeated restarts can encounter an increasingly large backlog and require more memory. Lowering `max_blocks` does not resolve this failure: it increases the range awaiting deletion. If startup cleanup repeatedly fails, follow the [reset runbook](#reset-a-store-after-a-pruning-backlog).

Keep the shipped `max_blocks: 1000` unless you need a longer local history<!-- Follow-on release: restore when tokens mode ships.  or a larger window to meet the [tokens-mode concurrency requirement](#tokens-mode-and-retention) -->, and set [GOMEMLIMIT](#gomemlimit) below the container memory limit. `defradb.p2p.resource_memory_mib` caps libp2p's memory budget; it does not reserve that amount or cap the pruner's heap.

<!-- Follow-on release: restore this section when tokens mode ships.

### Tokens mode and retention

A tokens-mode Generator requires `snapshot.enabled: false` and refuses to start with snapshots enabled. When pruning is enabled, `pruner.max_blocks` controls the local retention window; older data is deleted without snapshot copies. Disabling snapshots does not disable pruning or prevent a pruning backlog.

Set `pruner.max_blocks` to at least twice `indexer.concurrent_blocks`. Do not lower `max_blocks` across a restart: doing so can make the Generator resume past a height it never stored. Tokens mode also requires an explicit `indexer.start_height` greater than zero. Choose a recent height for a fresh start; a height far below the chain tip requires an archive node because token supply captures use `eth_getProof`.

-->

### Troubleshooting stalled pruning

With the shipped settings, once the store exceeds 1,000 blocks, healthy pruning logs `Pruning N blocks (queue had ...)` about every 30 seconds, followed by `Prune complete` messages. The 30 seconds is the configured check interval, not a completion deadline: a large cycle or `prune_history: true` can take longer. If these messages stop while new blocks continue to arrive and the store remains above its retention window, treat pruning as stalled. Check for a cycle that never completes, repeated startup cleanup, and OOM kills; silence before the retention window fills is expected.

Before resetting the store, save startup log lines containing `pruneBlockRange`, `Startup cleanup`, `Purging`, or `Restored`, along with the image versions the node has run since pruning last worked. If memory keeps climbing, set `GODEBUG=gctrace=1` in the container environment to log heap sizes around each garbage collection and include that output in your report.

### Reset a store after a pruning backlog

Resetting the store deletes local indexed data and snapshots. <!-- Follow-on release: restore when tokens mode ships. The restart height depends on whether the Generator runs in block mode or tokens mode. --> Preserve the identity keys and their existing encryption secret before deleting anything.

1. Copy `/app/keys` out of the container to a safe backup location outside `/app/.defra`. Also back up `/app/.defra/keys` and `/app/.defra/defra_identity.key` if they exist, recording their original paths. Keep the existing `DEFRADB_KEYRING_SECRET` and record the node identity and Peer ID so you can compare them after recovery. Verify the backups before continuing.
1. Stop the Generator. Delete everything inside its `/app/.defra` data directory, including snapshots. If the directory is a bind mount or Docker volume, clear the corresponding mounted data, not an unrelated host directory. Do not delete the key backups.
1. Restore the backed-up `/app/keys` contents to `/app/keys` and any identity files backed up from `/app/.defra` to their original paths before starting the Generator. Persist `/app/keys` with a Docker volume or bind mount; the production Compose example uses `~/shinzo-data/keys:/app/keys`. **The image does not declare `/app/keys` as a volume**, so unmounted keys are lost when the container is recreated.
1. Restart with the **same `DEFRADB_KEYRING_SECRET`** and pruning enabled. In block mode, use `indexer.start_height: 0` (or `INDEXER_START_HEIGHT=0`) and `pruner.max_blocks: 1000`; with the old data removed, indexing starts near the chain tip, offset by `start_buffer`. <!-- Follow-on release: restore when tokens mode ships. In tokens mode, use an **explicit recent height greater than zero**, set `snapshot.enabled: false`, and keep `pruner.max_blocks` at least twice `indexer.concurrent_blocks`. Tokens mode refuses `start_height: 0`. Starting far below the tip requires an archive node for `eth_getProof`. -->
1. Verify that the node identity and Peer ID match the values recorded before the reset, indexing resumes, and pruning completes periodically after the store passes the configured retention window. Restoring the original keys and using the same secret preserves the node identity and Peer ID. If memory still climbs, collect `gctrace` output for further investigation.

## snapshot

Bundles multiple blocks into a single signed file for faster initial sync. Defaults are applied by `SetDefaults` in `config/config.go` when fields are unset.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `enabled` | bool | false | no | `SNAPSHOT_ENABLED` | Enable automatic snapshots before pruning. Shipped `config.yaml` sets true. <!-- Follow-on release: restore when tokens mode ships. Tokens mode requires false and refuses to start if enabled. --> |
| `dir` | string | `./snapshots` | no | `SNAPSHOT_DIR` | Directory to store snapshot files. Shipped `config.yaml` sets `./.defra/snapshots`. |
| `blocks_per_file` | int64 | 1000 | no | `SNAPSHOT_BLOCKS_PER_FILE` | Blocks per snapshot file. Shipped `config.yaml` sets 100. |
| `interval_seconds` | int | 60 | no | `SNAPSHOT_INTERVAL_SECONDS` | How often in seconds to check and create snapshots. Shipped `config.yaml` sets 30. |
| `max_snapshots` | int | 100 | no | `SNAPSHOT_MAX_SNAPSHOTS` | Number of newest snapshot files to keep. Older files and their companion signature docs are purged. `-1` keeps all. Shipped `config.yaml` sets 100. |

## converter

Controls the lowest-block number query the snapshotter and pruner use.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `lowest_block_query_limit` | int | 1 | no | `CONVERTER_LOWEST_BLOCK_QUERY_LIMIT` | Row window for the lowest-block number query. Above 1, the query can skip purge residue: block rows left behind by purges with a missing or unparseable number field. Keep at 1 unless residue rows fail every snapshot and prune tick. Shipped `config.yaml` sets 1. |

## logger

Logging configuration. The logger is zap-based. The log level is controlled by `development`, not by a `level` field.

| Key | Type | Default | Required | Env var | Description |
| --- | --- | --- | --- | --- | --- |
| `development` | bool | false | no | `LOGGER_DEBUG` | Enable development mode logging. When true, shows debug and test-level output. When false, shows info level and above. Shipped `config.yaml` sets true. |

The shipped `config.yaml` also sets `logger.level: "info"`. This field is not in the `LoggerConfig` struct and has no effect. The log level is determined entirely by `development`.

## Environment variables

The table below lists every environment variable the Generator client reads, the YAML key it overrides, and the source file that reads it.

| Env var | Overrides | Read in |
| --- | --- | --- |
| `CHAIN_NAME` | `chain.name` | `config/config.go` |
| `CHAIN_NETWORK` | `chain.network` | `config/config.go` |
| `SHINZOHUB_REST_BASE` | `chain.hub` | `config/config.go` |
| `CHAIN_ADAPTER` | `chain.adapter` | `config/config.go` |
| `GETH_RPC_URL` | `geth.node_url` | `config/config.go` |
| `GETH_WS_URL` | `geth.ws_url` | `config/config.go` |
| `GETH_API_KEY` | `geth.api_key` | `config/config.go` |
| `GETH_API_KEY_TYPE` | `geth.api_key_type` | `config/config.go` |
| `GETH_DIAL_TIMEOUT_SECONDS` | `geth.dial_timeout_seconds` | `config/config.go` |
| `INDEXER_START_HEIGHT` | `indexer.start_height` | `config/config.go` |
| `INDEXER_CONCURRENT_BLOCKS` | `indexer.concurrent_blocks` | `config/config.go` |
| `INDEXER_RECEIPT_WORKERS` | `indexer.receipt_workers` | `config/config.go` |
| `INDEXER_MAX_DOCS_PER_TXN` | `indexer.max_docs_per_txn` | `config/config.go` |
| `INDEXER_MAX_TX_DOCS` | `indexer.max_tx_docs_per_batch` | `config/config.go` |
| `INDEXER_MAX_LOG_DOCS` | `indexer.max_log_docs_per_batch` | `config/config.go` |
| `INDEXER_MAX_ALE_DOCS` | `indexer.max_ale_docs_per_batch` | `config/config.go` |
| `INDEXER_BLOCKS_PER_MINUTE` | `indexer.blocks_per_minute` | `config/config.go` |
| `INDEXER_HEALTH_SERVER_PORT` | `indexer.health_server_port` | `config/config.go` |
| `INDEXER_START_BUFFER` | `indexer.start_buffer` | `config/config.go` |
| `SCHEMA_AUTH_MODE` | `indexer.schema_auth_mode` | `config/config.go` |
| `SCHEMA_API_KEYS` | `indexer.schema_api_keys` | `config/config.go` |
| `DEFRADB_URL` | `defradb.url` | `config/config.go` |
| `DEFRADB_HOST` | `defradb.url` | `config/config.go` (combined with `DEFRADB_PORT`) |
| `DEFRADB_PORT` | `defradb.url` | `config/config.go` (combined with `DEFRADB_HOST`) |
| `DEFRADB_KEYRING_SECRET` | `defradb.keyring_secret` | `pkg/defradb/defra.go` |
| `DEFRADB_P2P_ENABLED` | `defradb.p2p.enabled` | `config/config.go` |
| `DEFRADB_P2P_LISTEN_ADDR` | `defradb.p2p.listen_addr` | `config/config.go` |
| `DEFRADB_P2P_ACCEPT_INCOMING` | `defradb.p2p.accept_incoming` | `config/config.go` |
| `DEFRADB_P2P_RESOURCE_MEMORY_MIB` | `defradb.p2p.resource_memory_mib` | `config/config.go` |
| `DEFRADB_P2P_RESOURCE_FILE_DESCRIPTORS` | `defradb.p2p.resource_file_descriptors` | `config/config.go` |
| `DEFRADB_P2P_MAX_STREAMS_PER_PEER` | `defradb.p2p.max_streams_per_peer` | `config/config.go` |
| `DEFRADB_STORE_PATH` | `defradb.store.path` | `config/config.go` |
| `DEFRADB_BLOCK_CACHE_MB` | `defradb.store.block_cache_mb` | `config/config.go` |
| `DEFRADB_MEMTABLE_MB` | `defradb.store.memtable_mb` | `config/config.go` |
| `DEFRADB_INDEX_CACHE_MB` | `defradb.store.index_cache_mb` | `config/config.go` |
| `DEFRADB_NUM_COMPACTORS` | `defradb.store.num_compactors` | `config/config.go` |
| `DEFRADB_NUM_LEVEL_ZERO_TABLES` | `defradb.store.num_level_zero_tables` | `config/config.go` |
| `DEFRADB_NUM_LEVEL_ZERO_TABLES_STALL` | `defradb.store.num_level_zero_tables_stall` | `config/config.go` |
| `PRUNER_ENABLED` | `pruner.enabled` | `config/config.go` |
| `PRUNER_MAX_BLOCKS` | `pruner.max_blocks` | `config/config.go` |
| `PRUNER_PRUNE_THRESHOLD` | `pruner.prune_threshold` | `config/config.go` |
| `PRUNER_INTERVAL_SECONDS` | `pruner.interval_seconds` | `config/config.go` |
| `SNAPSHOT_ENABLED` | `snapshot.enabled` | `config/config.go` |
| `SNAPSHOT_DIR` | `snapshot.dir` | `config/config.go` |
| `SNAPSHOT_BLOCKS_PER_FILE` | `snapshot.blocks_per_file` | `config/config.go` |
| `SNAPSHOT_INTERVAL_SECONDS` | `snapshot.interval_seconds` | `config/config.go` |
| `SNAPSHOT_MAX_SNAPSHOTS` | `snapshot.max_snapshots` | `config/config.go` |
| `CONVERTER_LOWEST_BLOCK_QUERY_LIMIT` | `converter.lowest_block_query_limit` | `config/config.go` |
| `LOGGER_DEBUG` | `logger.development` | `config/config.go` |

### Env vars that are not read

The following env vars appear in some deployment artifacts but are not read by the Generator client code. They have no effect on runtime behavior.

| Env var | Where it appears | Notes |
| --- | --- | --- |
| `LOG_LEVEL` | `docker-compose-prod.yml`, `indexer-prod-setup.sh` | Not read. Log level is controlled by `logger.development` and `LOGGER_DEBUG`. |
| `LOG_SOURCE` | `docker-compose-prod.yml`, `indexer-prod-setup.sh` | Not read. |
| `LOG_STACKTRACE` | `docker-compose-prod.yml`, `indexer-prod-setup.sh` | Not read. |
| `DEFRADB_PLAYGROUND` | Older install examples | Not read. The playground is controlled by build tags, not env vars. |
| `GOMEMLIMIT` | `docker-compose-prod.yml` | Not read by the client. The Go runtime honors it as a soft memory limit. See [memory limits](/run/run-a-generator/config-reference#gomemlimit). |

### GOMEMLIMIT

Set `GOMEMLIMIT` below the container's memory limit. The production compose files ship `GOMEMLIMIT=14GiB` against `mem_limit: 16g`. Scale the two together on larger or smaller hosts.

Without it, the garbage collector has no ceiling to work against. The Go runtime does not read the container's memory limit, so the heap grows until the kernel OOM-kills the container.

Keep the container limit as well. `mem_limit` is a hard ceiling the kernel enforces over all container memory, while `GOMEMLIMIT` only covers what the Go runtime manages. The Generator client holds memory the runtime does not account for, including the database files Badger memory-maps. The gap between the two limits is headroom for that memory.

## Need help

{{<need_help client="Generator" repo_name="shinzo-generator-client" repo="https://github.com/shinzonetwork/shinzo-generator-client/issues" />}}
