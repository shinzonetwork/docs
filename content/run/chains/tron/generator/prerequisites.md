+++
path = "run/tron/generator/prerequisites"
aliases = ["run/chains/tron/mainnet/generator/prerequisites"]
title = "Prerequisites"
description = "Requirements for running a Shinzo Generator on TRON Mainnet"
template = "chain-page.html"
[extra]
chain = "tron"
product = "generator"
task = "prerequisites"
+++

A Shinzo Generator connects to TRON Mainnet FullNode and SolidityNode HTTP APIs to ingest blockchain data, process it into structured records and distribute signed data across the Shinzo network.

Before installing the Generator, you'll need access to TRON wallet APIs with HTTP endpoints enabled, sufficient computing resources and connectivity to the Shinzo network. The Generator can run alongside your existing TRON node or on a separate server, provided both endpoints are accessible.

{% <admonition type="note"> %}
Note: Running a Generator and registering it with Shinzo are separate steps. You can install the client without registering, but network participation is subject to the eligibility requirements described in [Register Your Generator](../register).
{% </admonition> %}

## Hardware requirements

The Generator runs independently of the TRON node. The resources below are for the Generator only and must be provisioned in addition to the resources used by your existing blockchain infrastructure.

| Resource | Minimum | Recommended |
| --- | --- | --- |
| CPU | 4 cores | 8 cores |
| Memory | 8 GB | 16 GB |
| Storage | 300 GB | 500 GB |
| Network | 100 Mbps | 1 Gbps |

### Storage

The Generator uses pruning by default to limit how much historical blockchain data it retains. With pruning enabled, storage usage remains bounded by the configured retention window rather than growing indefinitely with chain history.

The 300–500 GB recommendation includes headroom for database operations, snapshot serving and P2P replication. With pruning disabled, storage grows as historical data accumulates.

### Network

A stable connection to your TRON node matters more than peak bandwidth. The Generator reads new blocks as they arrive (TRON produces a block every 3 seconds), so API latency and node availability directly affect how closely it follows the chain tip. A 100 Mbps connection is the current planning baseline, while 1 Gbps provides additional headroom for snapshot serving and P2P replication.

## Deployment requirements

The Generator can be deployed on the same machine as your TRON node or on separate infrastructure.

### Running alongside your TRON node

You can run the Generator on the same machine as your existing TRON node, provided sufficient computing resources are available. In this configuration, the Generator connects to locally accessible HTTP wallet API endpoints. Account for the Generator's additional CPU, memory, and storage requirements when sizing the machine.

### Running on a separate machine

You can deploy the Generator on a dedicated server and connect it to your TRON node remotely. This approach separates the Generator's resource consumption from the underlying blockchain node and allows both services to be managed independently. The TRON node's wallet API endpoints must be reachable from the Generator. Use a private network or secured connection rather than exposing unauthenticated API endpoints to the public internet.

## Required source APIs

Provide the base URL of a TRON Mainnet FullNode wallet API and a SolidityNode wallet API. They can share a host when the provider serves both `/wallet/*` and `/walletsolidity/*`. These are HTTP JSON APIs, not EVM JSON-RPC endpoints.

The source needs block bodies, transaction receipts, latest head, and the solidified head. Ensure your provider permits the required calls and history. See [TRON API reference](https://developers.tron.network/docs/api).

## Registration requirements

Running the Generator and registering it are separate steps. For registration, prepare:

* **API access**: A TronGrid API key or access to a self-hosted java-tron FullNode with wallet APIs enabled.
* **A browser wallet**: An EVM-compatible wallet to sign the registration transaction on ShinzoHub.

{% <admonition type="note"> %}
Confirm the current TRON onboarding requirements and source-chain choice in the Registry before submitting. Installing the Generator does not establish registration eligibility.
{% </admonition> %}

## Next steps

Once your TRON node is synchronized and the required infrastructure is available, continue to [Install & Configure](../install) to deploy the Generator and connect it to your node.
