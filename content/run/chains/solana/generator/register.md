+++
path = "run/solana/generator/register"
aliases = ["run/chains/solana/mainnet/generator/register"]
title = "Register"
description = "Register your Solana Mainnet Generator on ShinzoHub and confirm that it appears on the network."
template = "chain-page.html"
[extra]
chain = "solana"
product = "generator"
task = "register"
+++

## Prerequisites

You can [run the Generator and verify indexing](@/run/chains/solana/generator/install.md#verify-indexing) before registering. Registration requires an active, bonded validator. The validator establishes your identity and can run separately from the Solana RPC node that supplies your data.

Have your validator details, a browser wallet, and your Generator's public profile ready. The wallet you connect is your operator and payout address.

## Register your Generator

1. Check that your running Generator's registration service is reachable on port `8080`. The public dashboard checks `http://<your-server-ip>:8080/health`. If it cannot reach that endpoint, your node may appear offline even while it is indexing.
1. Add Shinzo Testnet to your browser wallet. Use these settings for the registration transaction. Keep your Generator connected to Solana Mainnet for indexing.

   | Wallet setting | Value |
   | --- | --- |
   | Network name | `Shinzo` |
   | Default RPC URL | `http://testnet.shinzo.network:8545` |
   | Chain ID | `91273001` |
   | Currency symbol | `SHNZ` |

   Get testnet SHNZ from the [faucet](https://faucet.shinzo.network/) to cover the transaction fee.
1. Open the [Shinzo app](https://app.shinzo.network/) and connect your wallet.
1. Start registration and select **Generator**. The app handles the validator assertion and registration together.
1. Select **Solana** as the source chain and complete the [validator fields](#validator-fields).
1. Enter your running Generator's **node public key**, **ownership signature**, and **connection string**. Always use the actual values from your deployment.
1. Enter your node's **name**, **website**, **email**, and **social media link**. These details will be public on the [Generators page](https://app.shinzo.network/generators).
1. Review the details, submit the registration, and follow the signing prompts. Confirm the transaction in your wallet and wait for confirmation on ShinzoHub.

### Validator fields

Use your Solana validator details for the **validator public keys** and **withdrawal address** fields. Keep these separate from your Generator's node public key and your connected wallet address. Never enter a private key or seed phrase.

If you lack a value, the testnet app offers **If you don't have it, use an example value** for that field. Example values let you continue through the form but do not prove validator ownership. If you're unsure which Solana credentials apply, check with [Shinzo support](https://discord.shinzo.network/).

## Confirm your registration

Find your node on the [Generators page](https://app.shinzo.network/generators). Verify its profile, DID, Solana source chain, connection string, and online status. If it appears offline, check that the dashboard can reach the health endpoint on port `8080`.

## Back up your node identity

Back up the `keys/` directory beside `.defra-solana/` and securely store the `DEFRADB_KEYRING_SECRET` you created during [installation](@/run/chains/solana/generator/install.md#configure-the-connection). You need both to restore the same Generator identity.

## Need help

{{<need_help client="Generator" repo_name="shinzo-generator-client" repo="https://github.com/shinzonetwork/shinzo-generator-client/issues" />}}
