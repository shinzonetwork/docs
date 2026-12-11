+++
path = "run/tron/generator/install"
aliases = ["run/chains/tron/mainnet/generator/install", "run/tron/generator/verify", "run/chains/tron/mainnet/generator/verify"]
title = "Install & Configure"
description = "Install and configure a Shinzo Generator for TRON Mainnet"
template = "chain-page.html"
[extra]
chain = "tron"
product = "generator"
task = "install"
+++

A Generator is the entry point for chain data in Shinzo. It runs as a sidecar next to a TRON node, reads blocks, transactions, logs and internal transfers over HTTP wallet APIs and stores them in its embedded DefraDB as signed documents. The current Host rejects this full-mode schema; see [Host compatibility](../../host/prerequisites/).

TRON uses a dedicated adapter that speaks plain HTTP JSON against the `/wallet/*` and `/walletsolidity/*` endpoints. The Generator uses the [TRON configuration](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/config/config_tron.yaml) that defines chain ID (728126428), storage paths, pruning settings and resource limits for TRON Mainnet. Every chain setting and node URL you use must point to TRON Mainnet.

This page covers installing and configuring a full-mode Generator for TRON Mainnet using Docker or building from source, and verifying that it is successfully indexing blocks.

This release also adds **tokens mode** (`chain.mode: tokens`) for signed token-supply and configured-wallet balance readings, merged in [Generator #565](https://github.com/shinzonetwork/shinzo-generator-client/pull/565). The commands below use the full-mode configuration; follow [Enable tokens mode](#enable-tokens-mode) to configure token readings instead.

## What You Will Need

Before installing the Generator, ensure you have:

- A machine that meets the [prerequisites](../prerequisites) for hardware, storage and network requirements.
- Access to a TRON Mainnet FullNode and SolidityNode with HTTP wallet API endpoints enabled. The Generator client does not run a node for you; it just reads from one. This can be a node you run yourself or a managed provider like TronGrid.
- Docker for container-based deployment, or Git and [mise](https://mise.jdx.dev/) for a source build. The repository pins its Go toolchain in `mise.toml`.
- A TronGrid API key (recommended) to avoid rate limits, or access to an unauthenticated endpoint.
- A browser wallet and testnet SHNZ if you plan to register the Generator after installation.

## Option 1: Run with Docker (Recommended)

Use the TRON adapter image. Its default command starts the TRON binary with the bundled configuration; no command override is needed.

**Step 1: Pull the Docker image**

```bash
docker pull ghcr.io/shinzonetwork/shinzo-generator-client:tron-latest
```

The [Dockerfile](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/Dockerfile) copies `config/config_tron.yaml` to `/app/config/config.yaml` in the TRON image. The default command loads that file.

**Step 2: Gather Your TRON Node Connection Details**

Gather your TRON node's:

- FullNode HTTP base URL (e.g., `https://api.trongrid.io`)
- SolidityNode HTTP base URL (optional, defaults to same host)
- API key (if using TronGrid or authenticated endpoint)

**Step 3: Start the Generator**

Generate the identity secret and schema token separately with `openssl rand -hex 32`. Preserve both. Prepare persistent directories, then replace the placeholders below with your endpoints and secrets. The container runs as UID/GID `1001:1001`:

```bash
mkdir -p ~/shinzo-tron-data/defradb ~/shinzo-tron-data/keys
sudo chown -R 1001:1001 ~/shinzo-tron-data

docker run -d \
  --name shinzo-tron-generator \
  -e TRON_RPC_URL="<YOUR_TRON_FULLNODE_URL>" \
  -e TRON_SOLIDITY_RPC_URL="<YOUR_TRON_SOLIDITY_URL>" \
  -e TRON_API_KEY="<YOUR_TRONGRID_API_KEY>" \
  -e TRON_API_KEY_TYPE="TRON-PRO-API-KEY" \
  -e TRON_DIAL_TIMEOUT_SECONDS=10 \
  -e INDEXER_START_HEIGHT=0 \
  -e DEFRADB_KEYRING_SECRET="<YOUR_KEYRING_SECRET>" \
  -e DEFRADB_URL="http://0.0.0.0:9181" \
  -e SCHEMA_AUTH_MODE=token \
  -e SCHEMA_API_KEYS="<YOUR_SCHEMA_TOKEN>" \
  -e DEFRADB_P2P_ENABLED=true \
  -e DEFRADB_P2P_LISTEN_ADDR=/ip4/0.0.0.0/tcp/9171 \
  -e GOMEMLIMIT=14GiB \
  --memory=16g \
  --ulimit nofile=8192:8192 \
  -v ~/shinzo-tron-data/defradb:/app/.defra-tron \
  -v ~/shinzo-tron-data/keys:/app/keys \
  -p 127.0.0.1:9181:9181 \
  -p 9171:9171 \
  -p 8080:8080 \
  ghcr.io/shinzonetwork/shinzo-generator-client:tron-latest
```

* Replace `<YOUR_TRON_FULLNODE_URL>` with the HTTP base URL of your TRON Mainnet FullNode (e.g., `https://api.trongrid.io`).
* Replace `<YOUR_TRON_SOLIDITY_URL>` with the SolidityNode URL. Leave empty to use the same host as the FullNode.
* Replace `<YOUR_TRONGRID_API_KEY>` with your TronGrid API key. Leave empty for unauthenticated endpoints.
* Replace `<YOUR_KEYRING_SECRET>` with a secure secret for the Generator DefraDB keyring.
* `INDEXER_START_HEIGHT=0` automatically selects a starting block near the current chain tip.
* `<YOUR_SCHEMA_TOKEN>` authenticates requests to the Generator schema endpoint. Providing a token does not make the full-mode TRON schema compatible with the Host.
* The mounted `.defra-tron` store and sibling `keys` directory preserve data and identity across container replacement. Keep both mounts and the same keyring secret.
* The memory settings assume a 16 GB allocation; scale the client resource budgets and memory limits together.

{% <admonition type="info"> %}
Keep `DEFRADB_KEYRING_SECRET` unchanged across container restarts and upgrades. Changing this value prevents the Generator from accessing its existing identity and may cause startup failures.
{% </admonition> %}

## Option 2: Build from Source

You can build and run the Shinzo Generator directly from source instead of using Docker. The TRON adapter requires a separate build target.

**Step 1: Clone the Repository**

```shell
git clone https://github.com/shinzonetwork/shinzo-generator-client.git
cd shinzo-generator-client
mise install
```

**Step 2: Configure the Generator**

Create a `.env` file in the repository root with your TRON Mainnet node connection details and Generator settings:

```bash
cat > .env << 'EOF'
TRON_RPC_URL=<your-tron-fullnode-url>
TRON_SOLIDITY_RPC_URL=<your-tron-solidity-url>
TRON_API_KEY=<your-trongrid-api-key>
TRON_API_KEY_TYPE=TRON-PRO-API-KEY
TRON_DIAL_TIMEOUT_SECONDS=10

DEFRADB_KEYRING_SECRET=<your-keyring-secret>
DEFRADB_P2P_ENABLED=true
DEFRADB_P2P_LISTEN_ADDR=/ip4/0.0.0.0/tcp/9171

SCHEMA_AUTH_MODE=token
SCHEMA_API_KEYS=<your-schema-token>
INDEXER_START_HEIGHT=0
GOMEMLIMIT=14GiB
EOF
```

Replace the placeholders with your TRON Mainnet endpoints, a secure keyring secret, and schema token.

The `TRON_API_KEY` variable is optional and can be omitted if your node does not require API-key authentication.

Generate the identity secret and schema token separately with `openssl rand -hex 32`, and preserve them. Restrict the environment file:

```shell
chmod 600 .env
```

**Step 3: Build the Binary**

```bash
mise run tron-build
```

The output is `bin/block_poster_tron`. The repository has separate EVM and TRON build targets.

**Step 4: Start the Generator**

Start the Generator with the TRON Mainnet configuration:

```bash
mise run tron-start
```

`mise run tron-start` loads `.env` and invokes `./bin/block_poster_tron --config ./config/config_tron.yaml`. This selects the TRON configuration and `.defra-tron/` storage directory; identity keys live in the sibling `keys/` directory.

## Enable tokens mode

Tokens mode produces signed token-supply and configured-wallet balance readings. Start with the complete [TRON configuration](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/config/config_tron.yaml) and update the following fields in their existing sections. This is a configuration excerpt, not a replacement for the whole file; do not append duplicate YAML sections.

```yaml
chain:
  name: "Tron"
  network: "Mainnet"
  chain_id: 728126428
  adapter: "tron"
  mode: "tokens"
  tokens:
    - address: "a614f803b6fd780986a42c78ec9c7f77e6ded13c"
      wallets: [] # Add wallet addresses here to capture their balances too.
  state_capture_interval: 1
  finalized_poll_interval_ms: 1000

tron:
  grpc_url: "https://<YOUR_SOLIDITY_GRPC_HOST>:<PORT>"

defradb:
  p2p:
    accept_incoming: false

indexer:
  start_height: <RECENT_FINALIZED_BLOCK_HEIGHT>
  concurrent_blocks: 1

pruner:
  max_blocks: 1000

snapshot:
  enabled: false
```

Replace the gRPC endpoint and block-height placeholder before starting. Use a recent finalized Mainnet block number greater than zero. Keep the FullNode and SolidityNode HTTP settings from the full configuration; tokens mode also needs a SolidityNode gRPC endpoint. Use `https://` for TLS or `http://` for an endpoint without TLS.

Token contract and wallet addresses must be **20 bytes of hex (40 hex characters), without TRON's `41` prefix**, rather than Base58 addresses. Replace the example token address with the contract you want to track. Add wallet addresses to `wallets` to include their balances; every Generator for the same chain must configure the same wallet list.

Before starting, check these requirements:

- `chain.state_capture_interval` must be at least `1`; the example requests readings every block.
- `snapshot.enabled` must be `false`, and `defradb.p2p.accept_incoming` must be `false`.
- `indexer.start_height` must be greater than `0`.
- `pruner.max_blocks` must be at least twice `indexer.concurrent_blocks`.
- The node identity key must be **secp256k1**. An existing identity with another key type will prevent tokens-mode startup; changing the keyring secret does not convert it.

Environment variables override YAML. Remove `INDEXER_START_HEIGHT=0` from the Docker command or source `.env` above so the configured height takes effect. Also remove or update any overrides that conflict with the settings above, including `CHAIN_MODE`. Keep `CHAIN_TOKENS` unset when configuring tokens and wallets in YAML: it replaces the token list and is rejected when the YAML list contains wallets.

If the gRPC provider requires an API key, set `TRON_GRPC_API_KEY` in the container environment or source `.env`. The HTTP `TRON_API_KEY` is not sent to gRPC. Both use the header name configured by `TRON_API_KEY_TYPE` (default `TRON-PRO-API-KEY`). You can also set the gRPC URL through `TRON_GRPC_URL`.

### Load the tokens-mode configuration

**Docker:** Save the complete edited configuration as `config_tron.yaml` in your current directory. Add this bind mount to the Docker command above, before the image name, and remove its `-e INDEXER_START_HEIGHT=0` line:

```bash
  -v "$(pwd)/config_tron.yaml:/app/config/config.yaml:ro" \
```

If required, also add `-e TRON_GRPC_API_KEY="<YOUR_GRPC_API_KEY>"` before the image name. The default container command loads `/app/config/config.yaml`. Recreate an existing container to apply the updated command, preserving its data and identity mounts and keyring secret.

**Source:** Edit `config/config_tron.yaml`, remove `INDEXER_START_HEIGHT=0` from `.env`, and run `mise run tron-start`. The task loads this configuration and the remaining `.env` settings.

### Reading availability

A TRON node can answer contract reads only for its newest finalized block. A block indexed after that point has no token reading; historical indexing does not backfill these readings. Keep the gRPC endpoint close to the HTTP wallet API's height: if it trails by more than `indexer.concurrent_blocks`, nearly every reading can be missed. `chain.finalized_poll_interval_ms` controls polling of the finalized height; unset or `0` defaults to `1000` milliseconds.

The full-mode GraphQL examples below do not verify token evidence. This section configures the Generator only; TRON Host status remains [Compatibility not validated](../../host/prerequisites/), pending a validated Host tokens-mode guide.

## Do you need an API key?

It depends on your endpoint. For TronGrid, an API key is strongly recommended to avoid rate limits. Set `TRON_API_KEY_TYPE` to `TRON-PRO-API-KEY` (the default).

For a self-hosted java-tron FullNode on a private network, you likely don't need authentication. Leave `TRON_API_KEY` empty and point `TRON_RPC_URL` at the node's internal IP or hostname.

For custom gateways, set `TRON_API_KEY_TYPE` to the header name your provider expects.

| Provider | `TRON_API_KEY_TYPE` value |
| --- | --- |
| TronGrid | `TRON-PRO-API-KEY` |
| Self-hosted / custom | Your gateway's header name |

## Exposed ports

The following ports must be available on the machine. Ports 8080 and 9171 require inbound connectivity, while 9181 should remain accessible only locally.

| Port | Service | Public Access | Purpose |
| --- | --- | --- | --- |
| <code class="port-number">8080</code> | Health, metrics, and registration | Required | Exposes `/health`, `/metrics`, and `/registration`. The Shinzo dashboard uses `http://<your-server-ip>:8080/health` to monitor Generator availability. If unreachable, the Generator may appear offline even when running. |
| <code class="port-number">9171</code> | DefraDB P2P | Required | P2P endpoint for compatible replication clients. The current Host rejects the TRON full-mode schema. |
| <code class="port-number">9181</code> | DefraDB GraphQL API | Not required | Provides access to the local database. Bind to `127.0.0.1` only to prevent unauthorized access. |

Exposing port `8080` directly makes all endpoints on that port publicly accessible, not just `/health`. To restrict access, configure a reverse proxy such as nginx to expose only the required endpoints.

## Verify full-mode indexing

After startup, check the health endpoint and logs:

```bash
curl http://localhost:8080/health
```

Query `Tron__Mainnet__Block` from the local DefraDB GraphQL API and confirm the block height advances:

```graphql
{
  Tron__Mainnet__Block(limit: 5, order: {number: DESC}) {
    number
    hash
  }
}
```

TRON produces a block every 3 seconds. The supplied configuration sets `indexer.blocks_per_minute` to 60. This is a processing setting, not a guarantee that the client sustains that throughput.

## Configuration reference

The TRON configuration retains 1,000 blocks by default and uses the following key settings:

| Setting | Default | Description |
| --- | --- | --- |
| `chain.name` | Tron | Chain name |
| `chain.network` | Mainnet | Network: Mainnet, Nile, or Shasta |
| `chain.chain_id` | 728126428 | TIP-950 TRON Chain ID |
| `chain.adapter` | tron | Chain adapter |
| `pruner.max_blocks` | 1000 | Number of blocks to retain |
| `indexer.blocks_per_minute` | 60 | TRON produces a block every 3s |
| `defradb.store.path` | ./.defra-tron | Storage directory |

## Next Steps

Once your TRON Generator is running and indexing blocks, proceed to [Register Your Generator](../register) to complete registration with the Shinzo network.

## Need help

{{<need_help client="Generator" repo_name="shinzo-generator-client" repo="https://github.com/shinzonetwork/shinzo-generator-client/issues" />}}
