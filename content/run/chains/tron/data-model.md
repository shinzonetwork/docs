+++
path = "run/tron/data-model"
aliases = ["run/chains/tron/mainnet/data-model"]
title = "Data model & examples — TRON Mainnet"
description = "Query TRON Mainnet primitives using the exact source-network namespace."
template = "chain-page.html"
[extra]
chain = "tron"
heading = "Data model & examples"
+++

This page describes the full-mode Generator schema. This release also adds [Generator tokens mode](../#generator-tokens-mode), which produces signed token-supply and configured-wallet balance readings. The full-mode queries below do not describe that token-evidence schema.

## Collection namespace

Use `Tron__Mainnet__Block`, `Tron__Mainnet__Transaction`, and `Tron__Mainnet__InternalTransfer` for TRON primitives. Event logs are stored in `Tron__Mainnet__Log`. Block signatures and snapshot signatures use the same prefix. See the [primitive reference](/reference/data-model/primitives/) for shared field definitions.

TRON uses a different data model than EVM chains. The [TRON schemas](https://github.com/shinzonetwork/shinzo-generator-client/tree/main/pkg/chains/tron/collections) define `InternalTransfer` separately from `Log`; they do not define `AccessListEntry`. Use the schema fields rather than the raw wallet API field names.

## Query blocks and transactions

```graphql
{
  Tron__Mainnet__Block(limit: 5, order: {number: DESC}) {
    number
    hash
  }
  Tron__Mainnet__Transaction(limit: 5) {
    hash
    blockNumber
    type
  }
}
```

These are direct local GraphQL queries, not signed/billed View queries. Use [Query your first View](/build/tutorials/query-your-first-view/) for the application-facing billed workflow.

## TRON-specific considerations

TRON uses a different block structure than EVM chains:

- **Block time**: TRON produces a block every 3 seconds
- **Chain ID**: 728126428 (TIP-950 TRON Chain ID)
- **Networks**: Mainnet, Nile (testnet), or Shasta (testnet)
- **Internal transactions**: TRC-10 transfers and contract internal calls

Use addresses and event signatures from the TRON contracts you are querying. Inspect the stored address format before applying filters; do not substitute an Ethereum contract address just because the event signature is the same.

## Host collections

The Host rejects the TRON full-mode schema: its required EVM tables include `AccessListEntry`, which TRON does not define. The examples above are for querying the Generator directly, not a Host. See [Host compatibility](../host/prerequisites/).

The merged tokens-mode work serves token evidence, not these full-mode blocks, transactions and logs. That setup will be documented separately.

## Retention and schema

A block count is not a portable duration across chains. TRON's 3-second block time means 1,000 blocks spans approximately 50 minutes. Check the actual retention settings on your Generator. Query the Generator's authenticated `/api/v1/schema` endpoint for the schema used by your deployment; do not infer a schema from a human-facing chain label.
