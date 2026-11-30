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

## Collection namespace

Use `Tron__Mainnet__Block`, `Tron__Mainnet__Transaction`, and `Tron__Mainnet__InternalTransaction` for TRON primitives. Block signatures and snapshot signatures use the same prefix. See the [primitive reference](/reference/data-model/primitives/) for shared field definitions.

TRON uses a different data model than EVM chains. Internal transactions represent TRC-10 transfers and smart contract internal calls, which are distinct from EVM logs.

## Query blocks and transactions

```graphql
{
  Tron__Mainnet__Block(limit: 5, order: {number: DESC}) {
    number
    hash
  }
  Tron__Mainnet__Transaction(limit: 5) {
    txID
    blockNumber
    contractType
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

Do not copy Ethereum contract addresses or EVM event signatures into TRON queries. TRON has its own address format and transaction types.

## Retention and schema

A block count is not a portable duration across chains. TRON's 3-second block time means 1,000 blocks spans approximately 50 minutes. Check the actual retention settings on your Generator and Host. Query the Generator's authenticated `/api/v1/schema` endpoint for the schema used by your deployment; do not infer a schema from a human-facing chain label.
