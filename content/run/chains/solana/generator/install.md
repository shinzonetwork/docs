+++
path = "run/solana/generator/install"
aliases = ["run/chains/solana/mainnet/generator/install"]
title = "Install & Configure"
description = "Build the Solana Generator from source, connect it to Mainnet, and verify indexing."
template = "chain-page.html"
[extra]
chain = "solana"
product = "generator"
task = "install"
+++

## Build the Solana binary

After checking the [prerequisites](@/run/chains/solana/generator/prerequisites.md), clone the client into a dedicated directory. This keeps its environment file and identity keys separate from other Generators.

```bash
git clone https://github.com/shinzonetwork/shinzo-generator-client.git shinzo-solana
cd shinzo-solana
mise install
mise run solana-build
```

If mise asks you to trust the project, review [mise.toml](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/mise.toml) before approving it.

## Configure the connection

From the `shinzo-solana` directory, run this once for a fresh installation. It creates a private `.env` file with two separate secrets. The keyring secret protects your Generator identity. The schema token controls access to the Generator’s schema endpoint.

```bash
(
  umask 077
  set -C
  cat > .env <<EOF
SOLANA_RPC_URL=<YOUR_SOLANA_MAINNET_RPC_URL>
DEFRADB_KEYRING_SECRET=$(openssl rand -hex 32)
SCHEMA_AUTH_MODE=token
SCHEMA_API_KEYS=$(openssl rand -hex 32)
EOF
)
```

Before starting, replace `<YOUR_SOLANA_MAINNET_RPC_URL>` in `.env` with your Solana node’s HTTP JSON-RPC URL. For example, use `http://127.0.0.1:8899` only if your node listens on that address on the same machine. For header authentication, add `SOLANA_API_KEY` and set `SOLANA_API_KEY_TYPE` to the header name. Add `SOLANA_WS_URL` if you want slot notifications. See the [configuration reference](@/run/chains/solana/generator/config-reference.md) for details.

## Start the Generator

Check the [memory and file descriptor limits](@/run/chains/solana/generator/config-reference.md#resource-limits) before starting. If you need historical data, [set the starting slot](@/run/chains/solana/generator/config-reference.md#starting-slot-and-restarts) before the first run.

```bash
mise run solana-start
```

The task loads `.env` and runs `./bin/block_poster_solana --config ./config/config_solana.yaml`. The client checks the endpoint’s genesis hash against the configured network. If the check fails, verify that the endpoint serves Mainnet.

## Verify indexing

In another terminal on the same machine, run this command twice, several seconds apart.

```bash
curl -sS -H 'Accept: application/json' http://localhost:8080/health
```

Check that `defradb_connected` is `true`. Once indexing starts, `current_block` shows the slot number and `last_processed` shows when the Generator last processed a block. Both should advance over time. A gap in slot numbers alone does not indicate missing data. If progress stalls, check the logs for RPC rate limits, authentication errors, or unavailable history.

After the first successful start, [back up your node identity](@/run/chains/solana/generator/register.md#back-up-your-node-identity). You can verify indexing before you [register your Generator](@/run/chains/solana/generator/register.md).
