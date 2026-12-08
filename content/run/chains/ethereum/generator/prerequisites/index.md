+++
path = "run/ethereum/generator/prerequisites"
aliases = ["run/run-a-generator/prerequisites"]
title = "Prerequisites"
description = "What you need before you run a Generator: hardware sizing for the client and the execution node it reads from, and what registration asks for."
+++

This page is the starting point for running a Generator. Two kinds of prerequisites apply: the hardware the Generator client runs on, and the items you need to register it with the Shinzo Network.

## The setup flow

Setting up a Generator takes two steps:

1. [Install](/run/ethereum/generator/install) the Generator client next to an execution node. Any node that exposes JSON-RPC and WebSocket works: one you run yourself, one co-located with your validator, or a managed provider. You do not need to be a validator for this step.
1. [Register](/run/ethereum/generator/register) the client with the Shinzo Network once it is running. Registration identifies and authenticates your node so it can replicate data for the network.

The validator you register with and the execution node the Generator reads from are independent. Registration uses the validator to establish your identity; the execution node is just the data source. The two don't have to be related, so you can run the Generator in whatever region makes sense, pointed at any execution node you operate.

You can run a Generator client _without_ registering. An unregistered Generator can still accept direct connections from Hosts, but it will not be included in the Shinzo Network’s registry for Hosts to discover and connect to. Registering the Generator makes it discoverable to Hosts through the network.

Registration is straight-forward, all you need is access to a validator node.
If you are not a validator, check the [registration requirements](#registration-requirements) before you start.

## Hardware requirements

These requirements are for the Generator client itself. It runs as a sidecar next to an execution node (such as Geth), so size the machine for the node first and add the Generator overhead on top.

### Recommended hardware

Generator client hardware requirements depend on which chain the Generator reads.

#### Ethereum Mainnet

| Resource | Minimum | Recommended |
| --- | --- | --- |
| CPU | 4 cores | 8 cores |
| Memory (RAM) | 8 GB | 16 GB |
| Storage | 300 GB | 500 GB |
| Network | 100 Mbps | 1 Gbps |

{% <admonition type="warning"> %}
As your chain’s throughput increases, expect higher CPU usage, disk I/O and faster storage growth on your Generator. Keeping more blocks increases the disk space required. Monitor resource usage and allow extra capacity for busier periods and longer retention.
{% </admonition> %}

The 16 GB recommendation is for the Generator client itself, sized against a 16g container limit with `GOMEMLIMIT` at 14GiB. Scale the limits along with the RAM. See [memory limits](/run/ethereum/generator/config-reference#gomemlimit).

The 16 GB recommendation is for the Generator client itself, sized against a 16g container limit with `GOMEMLIMIT` at 14GiB. Scale the limits along with the RAM. See [memory limits](/run/ethereum/generator/config-reference#gomemlimit).

With pruning enabled (the default), the Generator retains roughly the last 1,000 blocks, so its own data stays bounded at roughly 50 to 100 GB on Ethereum Mainnet. The 300 to 500 GB figures above are the recommended provisioned disk. The headroom covers growth, snapshot serving, and P2P replication. In archival mode (pruning disabled), storage grows linearly with chain history and on Ethereum Mainnet can exceed 3 TB (see the [FAQ](/run/ethereum/operations/troubleshooting/) for details on growth rate). Storage growth differs by chain. See [shinzo.network/chains](https://shinzo.network/chains) for the chains Shinzo supports.

### Sizing for your execution node

The numbers above do not include the execution node. Your execution node has its own, much larger footprint: a snap-synced full node typically needs over 650 GB of fast SSD storage and at least 16 GB of RAM, and an archive node can exceed 12 TB. See your client's docs (for example, the [Geth hardware requirements](https://geth.ethereum.org/docs/getting-started/hardware-requirements)) for current guidance, and provision accordingly.

### Network

A stable connection matters more than raw bandwidth. The Generator client reads new blocks from the execution node as they arrive, so latency to that node and uptime are more important than peak throughput. 100 Mbps is enough to keep up; 1 Gbps gives headroom for serving snapshots and P2P replication to Hosts.

## Registration requirements

Shinzo testnet registration is open.

1. **An active, bonded chain validator.** On the current testnet, the assertion is approved through an admin-key flow rather than an on-chain contract check. The planned outpost contract will verify validator status on-chain once deployed.
1. **Your validator's consensus public key.** The key type, format, and lookup tooling are chain-specific. See [Consensus public key](/reference/components/outpost#consensus-public-key) for how to retrieve it on your chain. It is not your withdrawal address or an account address.
1. **Your validator's withdrawal address.** This is included in the assertion to identify your validator. On the current testnet you only need the address itself (the assertion is admin-key-approved). The planned contract-based flow will require the withdrawal key to sign the assertion. See [Validator assertions](/reference/components/outpost#validator-assertions) for the full flow.
1. **A browser wallet** to sign the on-chain registration transaction.

The [Shinzo app](https://app.shinzo.network/) handles assertion and registration together. Have your node public key, ownership signature, connection string, and public profile details (name, website, email, and social media link) ready as well. Profile details appear on the [Generators page](https://app.shinzo.network/generators).

If you do not have a validator public key or withdrawal address, the app offers **If you don't have it, use an example value** for those fields. This allows you to continue through the form; it does not prove validator ownership or change chain eligibility requirements. See [validator field guidance](/run/ethereum/generator/register/#validator-public-keys-and-withdrawal-address), especially when registering for a non-Ethereum chain.
