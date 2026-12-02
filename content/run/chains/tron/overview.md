+++
path = "run/tron"
aliases = ["run/chains/tron/mainnet"]
title = "TRON Mainnet"
description = "Run a Generator to publish TRON Mainnet data, or connect a Host to serve it."
template = "chain-page.html"
[extra]
chain = "tron"
heading = "TRON"
overview = true
generator_summary = "Connect TRON FullNode and SolidityNode APIs and publish signed chain data."
host_summary = "Use the shared multi-chain Host client and configure your Generator connections."
host_cta = "Start Host setup"
+++

## Before you start

A Generator needs TRON Mainnet FullNode and SolidityNode HTTP API endpoints and uses the [TRON configuration](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/config/config_tron.yml). A Host uses the same multi-chain image, installation and registration workflow as other chains. Configure the `Tron__Mainnet` prefix, reachable Generator HTTP and P2P addresses, and schema token. It does not need its own TRON node. See the [current Host collection coverage](data-model/#host-collections) before relying on TRON internal-transfer data.

TRON uses HTTP wallet APIs (`/wallet/*` and `/walletsolidity/*`) rather than JSON-RPC. The Generator's TRON adapter speaks plain HTTP JSON against these endpoints. TronGrid or a self-hosted java-tron FullNode can serve as the data source.

TRON Generator registration eligibility and proof are still being confirmed. You can install the Generator and verify data flow before public registry onboarding.
