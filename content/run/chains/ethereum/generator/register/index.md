+++
path = "run/ethereum/generator/register"
aliases = ["run/run-a-generator/register"]
title = "Register"
description = "How to register your Generator on the Shinzo Network: the app registration flow, validator fields, and backing up your node identity key."
+++

To participate in the Shinzo Network, you must register your node. Registration identifies and authenticates your node so it can replicate data for the network.

## Prerequisites

Running the Generator client only requires an execution node (see [Install](/run/ethereum/generator/install)). To register a Generator client, however, you must be an active, bonded chain validator. The app handles the validator assertion together with registration, tying your Generator's operator key to your validator identity without a separate assertion form. If you are not a validator, you can still run the client, but your node will not be recognized by the network.

The validator only establishes your identity. It doesn't have to be related to the execution node your Generator reads from, so the two can run on different machines in different regions.

Before you start, have the items in [Registration requirements](/run/ethereum/generator/prerequisites/#registration-requirements) ready:

- Your validator's consensus public key. 
- Your validator's withdrawal address
- A browser wallet to sign the on-chain registration transaction.
- Your node's name, website, email, and social media link. These profile details will be public on the [Generators page](https://app.shinzo.network/generators).

## Register your Generator

1. Start your Generator client with the health/registration port published (`-p 8080:8080`) and open inbound TCP `8080` in your firewall. The registration app is served on port `8080`, and the public Generators dashboard also probes `http://<your-server-ip>:8080/health` to decide whether your Generator shows as online. If `8080` isn't reachable from the internet, your Generator shows as offline on the dashboard even while it's running fine. The default `docker run` in [Install](/run/ethereum/generator/install) already publishes `8080`.
1. Add the Shinzo Testnet to your browser wallet with the following values:
   - Network name: `Shinzo`
   - Default RPC URL: `http://testnet.shinzo.network:8545`
   - Chain ID: `91273001`
   - Currency symbol: `SHNZ`

   You need a small amount of SHNZ to cover the registration transaction fee. Get testnet SHNZ from the [faucet](https://faucet.shinzo.network/).
1. Open the [Shinzo app](https://app.shinzo.network/) and connect your wallet.
1. Start registration and select **Generator**. The app handles the assertion and registration in one flow; you do not need to submit an assertion separately or copy a signed assertion payload between forms.
1. Select the source chain your Generator monitors and complete the validator fields using the guidance below.
1. Provide your running Generator's node public key, ownership signature, and connection string as requested by the app. These identify your actual node and must not be replaced with example values.
1. Enter your node's **name**, **website**, **email**, and **social media link**. Use contact information you intend to publish: these details appear on the [Generators page](https://app.shinzo.network/generators).
1. Review the details, submit registration, and follow the app's signing prompts. Confirm the registration transaction in your wallet and wait for confirmation on ShinzoHub.

### Validator public keys and withdrawal address

The validator fields describe your source-chain validator, not your Generator's node identity:

- **Validator public keys**: For Ethereum, use your validator's BLS consensus public key. This is different from your Generator's node public key and your wallet address. See [Consensus public key](/reference/components/outpost#consensus-public-key) for lookup guidance.
- **Withdrawal address**: For Ethereum, use the address configured to receive your validator's withdrawals. This is an address, not a private key or seed phrase. It is separate from the operator wallet you connect to register the Generator.

For other source chains, validator identities and withdrawal mechanisms can differ. Do not paste unrelated Ethereum credentials into a non-Ethereum registration. If you do not have a value for either field, use the app's **If you don't have it, use an example value** button for that field to continue through the form. Prefer your actual validator information when it is available and accepted by the form.

Example values let you pass the form; they do not prove validator ownership or establish eligibility for a source chain. If you are unsure which real credentials apply, confirm them with [Shinzo support](https://discord.shinzo.network/). Always use your real Generator identity, connection string, and source chain for the node details.

On the current testnet, the app handles assertions through an admin-key approval flow. Your connected wallet is the operator and payout address. The withdrawal-key signature and on-chain validator-status check described in [Validator assertions](/reference/components/outpost#validator-assertions) belong to the planned contract-based flow.

## Confirm your registration

Open the [Generators page](https://app.shinzo.network/generators) and find your node. Check its public profile, DID, source chain, connection string, and status against your deployment. If it appears offline, check that its public health endpoint on port `8080` is reachable.

## Back up your node identity key

This key defines your node's identity on the network. If you lose it without a backup, you cannot restore your node with the same identity. See [Key & identity management](/run/ethereum/operations/key-and-identity-management/) for where the key lives and how to back it up and recover it.

## Need help

{{<need_help client="Generator" repo_name="shinzo-generator-client" repo="https://github.com/shinzonetwork/shinzo-generator-client/issues" />}}
