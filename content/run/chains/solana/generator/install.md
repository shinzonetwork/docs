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

Create a private `.env` file in the new repository root. Run this once on a fresh installation. Back up the keyring secret and the `keys/` directory securely so you can recover the same identity.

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

Replace `<YOUR_SOLANA_MAINNET_RPC_URL>` in `.env` with your endpoint. For header authentication, add `SOLANA_API_KEY` and set `SOLANA_API_KEY_TYPE` to the header name. Add `SOLANA_WS_URL` if you want slot notifications. See the [configuration reference](@/run/chains/solana/generator/config-reference.md) for details.

## Start the Generator

```bash
mise run solana-start
```

The task loads `.env` and runs `./bin/block_poster_solana --config ./config/config_solana.yaml`. The client checks the endpoint’s genesis hash against the configured network. If the check fails, verify that the endpoint serves Mainnet.

## Verify indexing

In another terminal on the same machine, run this command twice, several seconds apart.

```bash
curl -sS http://localhost:8080/health
```

Once indexing starts, `current_block` should advance and `last_processed` should update. The Solana adapter uses slot numbers, so the values can jump over skipped slots. If progress stalls, check the logs for RPC rate limits, authentication errors, or unavailable history.

Indexing is independent of [Generator registration](@/run/chains/solana/generator/register.md).
