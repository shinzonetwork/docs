+++
path = "run/tron/host/prerequisites"
aliases = ["run/chains/tron/mainnet/host/prerequisites"]
title = "TRON Host compatibility"
description = "Compatibility not validated. TRON full-mode data cannot be served by the current Host."
template = "chain-page.html"
in_search_index = false
[extra]
chain = "tron"
product = "host"
task = "prerequisites"
+++

## Compatibility not validated

The Host cannot serve TRON in full mode. Full-mode schema validation requires the EVM tables, including `AccessListEntry`. The TRON Generator schema defines `InternalTransfer` instead, so the Host rejects the schema. This is a startup compatibility failure, not just a missing subscription.

See [schema validation](https://github.com/shinzonetwork/shinzo-host-client/blob/main/pkg/schema/fetcher.go) and [full-mode collections](https://github.com/shinzonetwork/shinzo-host-client/blob/main/pkg/chain/chain.go).

## Tokens-mode documentation

TRON Host support is implemented through tokens mode in [Generator #565](https://github.com/shinzonetwork/shinzo-generator-client/pull/565) and [Host #545](https://github.com/shinzonetwork/shinzo-host-client/pull/545). Both changes have merged. That flow serves token evidence rather than the full-mode blocks, transactions and logs documented for EVM chains.

A validated tokens-mode setup guide will be added separately. Do not use the EVM Host installation, filtering or snapshot examples as TRON setup instructions.
