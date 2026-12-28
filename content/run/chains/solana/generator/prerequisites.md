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

Run the Generator alongside your Solana node or on a separate machine that can reach it. These figures cover the Generator alone. If the two share a machine, add the node’s resource requirements to the figures below.

| Resource | Minimum | Recommended |
| --- | --- | --- |
| CPU | 4 cores | 8 cores |
| Memory | 8 GB | 16 GB |
| Storage | 300 GB | 500 GB |
| Network | 100 Mbps | 1 Gbps |

The bundled configuration assumes 16 GB of memory. On a smaller machine, lower the [P2P memory budget](@/run/chains/solana/generator/config-reference.md#resource-limits) before starting. Allow disk space for both the active database and snapshots.

## RPC access

The Generator needs access to your Solana Mainnet node’s HTTP JSON-RPC endpoint. If you use a managed endpoint, the provider supplies the raw data. You still run the Generator to process and sign that data with your own node identity.

Check that the following methods are accessible from the machine running the Generator.

| RPC method | How the Generator uses it |
| --- | --- |
| `getGenesisHash` | Checks at startup that the endpoint serves the configured Solana network. |
| `getSlot` | Finds the latest slot at the requested commitment level. |
| `getBlock` | Fetches a block by slot, including versioned transactions. |

### Optional endpoints

- **WebSocket** — The Generator can use `slotSubscribe` to learn when to request a block. It still fetches blocks over HTTP. Without WebSocket, it polls over HTTP.
- **Archive RPC** — Configure this only if you need blocks your primary node has already pruned. An archive endpoint alone does not start a historical backfill. See [starting slot and restarts](@/run/chains/solana/generator/config-reference.md#starting-slot-and-restarts).

## Software

Install Git and [mise](https://mise.jdx.dev/) for the source build. The client pins its Go version in `mise.toml`. The [installation commands](@/run/chains/solana/generator/install.md) also use OpenSSL to generate secrets and curl to check indexing.
