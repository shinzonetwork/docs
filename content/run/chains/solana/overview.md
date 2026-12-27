+++
path = "run/solana"
aliases = ["run/chains/solana/mainnet"]
title = "Solana Mainnet"
description = "Run a Shinzo Generator to index Solana Mainnet blocks and store signed documents in DefraDB."
template = "chain-page.html"
[extra]
chain = "solana"
+++

The Generator reads blocks by **slot**. Each slot is an opportunity to produce a block, so gaps between block slots can be normal. The Generator fetches blocks over HTTP JSON-RPC and can use WebSocket notifications to learn when a new slot is available.

## Run a Generator

1. Check the [hardware and RPC prerequisites](@/run/chains/solana/generator/prerequisites.md).
2. [Build and start the Generator](@/run/chains/solana/generator/install.md) and verify that indexing advances.
3. Review the [configuration reference](@/run/chains/solana/generator/config-reference.md) to adjust commitment, historical access, or retention.

Solana Mainnet supplies the data. [Generator registration](@/run/chains/solana/generator/register.md) takes place separately on ShinzoHub.
