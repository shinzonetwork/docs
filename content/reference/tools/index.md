+++
title = "Tools"
description = "The web interfaces and public endpoints for the Shinzo network: Explorer, faucet, Studio, registration app, status page, and RPC endpoints."
+++
A reference list of web interfaces and endpoints for the Shinzo network.

## Explorer

Use the Explorer in the [testnet endpoints](#testnet-endpoints) table to browse transactions and other on-chain activity.

## Faucet

Use the faucet in the [testnet endpoints](#testnet-endpoints) table to claim testnet SHNZ for transfers or applications. Testnet EVM transactions currently support [zero gas fees](/reference/components/shinzohub/#fees).

## Developer tools

- [Shinzo Studio](https://studio.shinzo.network/) (create, deploy, and query Views from the browser, no CLI required).
- [Registration app](https://app.shinzo.network/) (register a Host or Generator on ShinzoHub; optional for private or direct infrastructure).
- [Status](https://status.shinzo.network/) (view general status of the network).

## RPC endpoints

These tables are the endpoint reference for each public ShinzoHub network. For chain IDs, see [ShinzoHub](/reference/components/shinzohub/#chain-ids). For browser-wallet setup, see [Add the testnet to your wallet](/run/ethereum/operations/add-testnet-to-wallet/).

The RPC services below use plaintext connections: `http://` for HTTP, `ws://` for WebSocket, and gRPC without TLS (for example, `grpcurl -plaintext`). EVM HTTP and WebSocket use different ports, `8545` and `8546`. Do not substitute `https://` or `wss://`; [RPC TLS support is still pending](https://github.com/shinzonetwork/shinzohub/issues/97).

### Testnet endpoints

| Service | Endpoint |
| --- | --- |
| EVM JSON-RPC (HTTP) | `http://testnet.shinzo.network:8545` |
| EVM JSON-RPC (WebSocket) | `ws://testnet.shinzo.network:8546` |
| CometBFT RPC (HTTP) | `http://testnet.shinzo.network:26657` |
| CometBFT RPC (WebSocket) | `ws://testnet.shinzo.network:26657/websocket` |
| REST / LCD | `http://testnet.shinzo.network:1317` |
| gRPC | `testnet.shinzo.network:9090` (plaintext) |
| Explorer | [Shinzo Explorer](https://explorer.shinzo.network/shinzohub) |
| Faucet | [Testnet faucet](https://faucet.shinzo.network/) |

### Devnet endpoints

| Service | Endpoint |
| --- | --- |
| EVM JSON-RPC (HTTP) | `http://rpc.devnet.shinzo.network:8545` |
| EVM JSON-RPC (WebSocket) | `ws://rpc.devnet.shinzo.network:8546` |
| CometBFT RPC (HTTP) | `http://rpc.devnet.shinzo.network:26657` |
| CometBFT RPC (WebSocket) | `ws://rpc.devnet.shinzo.network:26657/websocket` |
| REST / LCD | `http://rpc.devnet.shinzo.network:1317` |
| gRPC | `rpc.devnet.shinzo.network:9090` (plaintext) |

## Designs

- [Brand Kit](https://brand.shinzo.network/) (logos, colors, style variables, and components).
