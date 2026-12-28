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

You can [run the Generator and verify indexing](@/run/chains/solana/generator/install.md#verify-indexing) before registering. The registration app uses your validator details to establish your identity. Your validator and the RPC node that supplies blocks to the Generator can run on different machines. Access to an RPC endpoint alone does not establish validator ownership.

Have your validator details, a browser wallet that supports Shinzo Testnet, and your Generator's public profile ready. The connected wallet address receives operator payouts.

## Find your Generator details

On the machine running the Generator, request its registration data.

```bash
curl -sS http://localhost:8080/registration
```

Check that `registration.enabled` is `true` and `registration.source_chain` is `solana`. The [registration endpoint](https://github.com/shinzonetwork/shinzo-generator-client/blob/main/pkg/server/registration.go) provides the following fields.

| App field | Field in the JSON response |
| --- | --- |
| Node public key | `registration.defra_pk_registration.public_key` |
| Ownership signature | `registration.defra_pk_registration.signed_pk_message` |
| Connection string | `registration.connection_string` |

The client derives the connection string from the request and the node’s P2P addresses. If the local response omits it or shows a private address, check `/registration` using your Generator’s public address. Verify that peers can reach the advertised address and P2P port before submitting.

## Register your Generator

1. Check that the dashboard can reach your Generator’s health endpoint. By default, it checks `http://<your-server-ip>:8080/health`. If it cannot reach that endpoint, your node may appear offline even while it is indexing.
1. Add Shinzo Testnet to your browser wallet. These wallet settings apply to ShinzoHub registration. Leave the Solana RPC URL and `chain.network` unchanged.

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
1. Enter the **node public key**, **ownership signature**, and **connection string** from [your running Generator](#find-your-generator-details).
1. Enter your node's **name**, **website**, **email**, and **social media link**. These details will be public on the [Generators page](https://app.shinzo.network/generators).
1. Review the details, submit the registration, and follow the signing prompts. Confirm the transaction in your wallet and wait for confirmation on ShinzoHub.

### Validator fields

Use the validator information the app requests for Solana. Your Generator’s node public key identifies the running client. Your connected wallet signs the ShinzoHub transaction. Neither serves as proof of your Solana validator identity. Never enter a private key or seed phrase.

If the testnet app offers **If you don't have it, use an example value**, that option applies only to the indicated validator field. Example values do not prove ownership. Always supply your actual Generator details.

{% <admonition type="note"> %}
**Pending confirmation** — The exact Solana validator eligibility requirements and the values accepted for the validator public keys and withdrawal address still need confirmation. Check with [Shinzo support](https://discord.shinzo.network/) if you are unsure which values to submit.
{% </admonition> %}

## Confirm your registration

Find your node on the [Generators page](https://app.shinzo.network/generators). Verify its profile, DID, Solana source chain, connection string, and online status. If it appears offline, check that the dashboard can reach the health endpoint on port `8080`.

## Back up your node identity

Back up the `keys/` directory beside `.defra-solana/` and securely store the `DEFRADB_KEYRING_SECRET` you created during [installation](@/run/chains/solana/generator/install.md#configure-the-connection). You need both to restore the same Generator identity.

## Need help

{{<need_help client="Generator" repo_name="shinzo-generator-client" repo="https://github.com/shinzonetwork/shinzo-generator-client/issues" />}}
