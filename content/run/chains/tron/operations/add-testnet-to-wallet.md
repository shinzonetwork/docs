+++
path = "run/tron/operations/add-testnet-to-wallet"
aliases = ["run/chains/tron/mainnet/operations/add-testnet-to-wallet"]
title = "Add the testnet to your wallet"
description = "Configure your browser wallet for Shinzo testnet transactions"
template = "chain-page.html"
[extra]
chain = "tron"
operation = true
+++

To register a TRON Generator or Host, you need testnet SHNZ to pay transaction fees on ShinzoHub. This page explains how to configure your browser wallet and obtain testnet tokens.

## Add Shinzo Testnet

Configure your browser wallet (MetaMask, Rainbow, etc.) with these network details:

| Setting | Value |
| --- | --- |
| Network name | `Shinzo` |
| RPC URL | `http://testnet.shinzo.network:8545` |
| Chain ID | `91273001` |
| Currency symbol | `SHNZ` |

## Get Testnet SHNZ

Visit the [Shinzo Faucet](https://faucet.shinzo.network/) and request testnet SHNZ to your wallet address. Testnet tokens have no monetary value and are used only for testing registration and network operations.

## Verify Connection

After adding the network, switch to Shinzo in your wallet and confirm your SHNZ balance appears after using the faucet.
