+++
path = "run/solana"
aliases = ["run/chains/solana/mainnet"]
title = "Solana Mainnet"
description = "Run a Generator to publish signed data from your Solana Mainnet node."
template = "chain-page.html"
[extra]
chain = "solana"
heading = "Solana"
overview = true
generator_summary = "Read blocks from your Solana node and publish signed records to the Shinzo network."
host_summary = "Learn how Hosts serve data from Generators to applications through GraphQL."
host_cta = "Host setup coming soon"
+++

## Before you start

Your Solana node supplies blocks over JSON-RPC. The Shinzo Generator converts those blocks and their transactions into structured records, stores them in DefraDB, and signs the data for other nodes to verify.

Use the [Solana configuration](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/config/config_solana.yaml) to connect the Generator to your node. Check the [hardware and RPC requirements](@/run/chains/solana/generator/prerequisites.md) before installing.

You can [install the Generator and verify indexing](@/run/chains/solana/generator/install.md) before [registering it on ShinzoHub](@/run/chains/solana/generator/register.md).

## Host setup

Solana Host setup instructions are coming soon. For an overview of how Hosts receive and serve data, see the [Host client reference](@/reference/components/host-client/index.md).
