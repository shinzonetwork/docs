+++
path = "run/tron"
aliases = ["run/chains/tron/mainnet"]
title = "TRON Mainnet"
description = "Run a Generator for TRON Mainnet and review the current Host compatibility status."
template = "chain-page.html"
[extra]
chain = "tron"
heading = "TRON"
overview = true
generator_summary = "Connect TRON FullNode and SolidityNode APIs and publish signed chain data."
host_summary = "Compatibility not validated. Full-mode TRON data is not supported by the Host."
host_cta = "Review Host compatibility"
+++

## Before you start

A Generator needs TRON Mainnet FullNode and SolidityNode HTTP API endpoints and uses the [TRON configuration](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/config/config_tron.yaml). Full-mode TRON data is not compatible with the Host. See [Host compatibility](host/prerequisites/) for the schema-validation limitation and the separate tokens-mode work.

TRON uses HTTP wallet APIs (`/wallet/*` and `/walletsolidity/*`) rather than JSON-RPC. The Generator's TRON adapter speaks plain HTTP JSON against these endpoints. TronGrid or a self-hosted java-tron FullNode can serve as the data source.

TRON Generator registration eligibility and proof are still being confirmed. You can install the Generator and verify data flow before public registry onboarding.

## Generator tokens mode

This release adds tokens mode for TRON Generators through [Generator #565](https://github.com/shinzonetwork/shinzo-generator-client/pull/565). With `chain.mode: tokens`, the Generator produces signed token-supply and configured-wallet balance readings. These readings are captured at the configured `state_capture_interval`; the node can provide them only for its newest final block, so blocks indexed later have no reading.

See [Enable tokens mode](generator/install/#enable-tokens-mode) for the Generator configuration, required gRPC endpoint and startup constraints. The data-model query examples cover full mode. A validated Host tokens-mode setup guide will be added separately.
