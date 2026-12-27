+++
path = "run/solana/generator/prerequisites"
aliases = ["run/chains/solana/mainnet/generator/prerequisites"]
title = "Prerequisites"
description = "Hardware, software, and RPC access for a Solana Mainnet Generator."
template = "chain-page.html"
[extra]
chain = "solana"
product = "generator"
task = "prerequisites"
+++

## Hardware requirements

These figures cover the Generator alone. If you run a Solana RPC node on the same machine, reserve its resources separately.

| Resource | Minimum | Recommended |
| --- | --- | --- |
| CPU | 4 cores | 8 cores |
| Memory | 8 GB | 16 GB |
| Storage | 300 GB | 500 GB |
| Network | 100 Mbps | 1 Gbps |

The bundled configuration assumes 16 GB of memory. On a smaller machine, lower the [P2P memory budget](@/run/chains/solana/generator/config-reference.md#resource-limits) before starting. Allow disk space for both the active database and snapshots.

## RPC access

Use a Solana Mainnet JSON-RPC endpoint from your own node or a provider. It must support `getGenesisHash` for network verification, `getSlot` for the chain tip, and `getBlock` for block data. Check that your provider supports versioned transactions and the history you need.

- **Optional WebSocket endpoint** — Use `slotSubscribe` for slot notifications. Without it, the Generator polls over HTTP.
- **Optional archive endpoint** — Use an archive RPC endpoint for slots older than the primary node retains.

## Software

Install Git and [mise](https://mise.jdx.dev/) for the source build. The client pins its Go version in `mise.toml`. The [installation commands](@/run/chains/solana/generator/install.md) also use OpenSSL to generate secrets and curl to check indexing.
