+++
path = "run/bnb/generator/register"
aliases = ["run/chains/bnb/mainnet/generator/register"]
title = "Register"
description = "How to register your Generator on the Shinzo Network"
+++

To participate in the Shinzo Network, your BSC Generator must be registered on ShinzoHub. BSC-specific eligibility and proof requirements are still being confirmed. You can install and verify the Generator before registration; check with the Shinzo team that BSC registration is available to your operator account before proceeding.

## Register Your Generator

**Step 1: Check Generator connectivity**

Confirm that your Generator is running and its health endpoint is reachable:

```bash
curl http://<your-server-ip>:8080/health
```

The default Docker command in [Install & Configure](../install) publishes port `8080`. If your Generator runs behind a firewall, allow the required inbound traffic. The public Generators dashboard also uses this endpoint to determine whether your node appears online.

**Step 2: Add Shinzo Testnet to your wallet**

Configure your browser wallet with the following network details:

| Setting | Value |
| --- | --- |
| Network name | `Shinzo` |
| RPC URL | `http://testnet.shinzo.network:8545` |
| Chain ID | `91273001` |
| Currency symbol | `SHNZ` |

Get testnet SHNZ from the [faucet](https://faucet.shinzo.network/) to cover the registration transaction fee.

**Step 3: Open the Shinzo app**

Open the [Shinzo app](https://app.shinzo.network/), connect your browser wallet, and start registration as a **Generator**. The app combines assertion and registration; there is no separate assertion form or signed payload to copy between steps.

**Step 4: Complete your node and validator details**

If **BSC Mainnet** is offered for your operator account, select it as the source chain. If it is not offered, request the current onboarding process from the Shinzo team.

Provide your running Generator's node public key, ownership signature, and connection string as requested by the app. Enter your node's **name**, **website**, **email**, and **social media link**. These profile details will be public on the [Generators page](https://app.shinzo.network/generators).

The **Validator public keys** and **Withdrawal address** fields refer to source-chain validator information. BSC validator identification is chain-specific; do not substitute unrelated Ethereum consensus keys or withdrawal credentials. If you do not have a value, use **If you don't have it, use an example value** for that field to continue. Example values let you pass the form but do not prove validator ownership or confirm BSC eligibility. Confirm the accepted real credentials with [Shinzo support](https://discord.shinzo.network/). See the [validator field guidance](/run/ethereum/generator/register/#validator-public-keys-and-withdrawal-address) for the distinction between validator credentials and node identity.

Always use your actual Generator node identity, connection string, and source chain, even when using examples for the validator fields.

**Step 5: Register on ShinzoHub**

Review your details, submit registration, and follow the app's signing prompts. Confirm the registration transaction in your browser wallet and wait for confirmation on ShinzoHub.

## Confirm Your Registration

Find your node on the [Generators page](https://app.shinzo.network/generators). Check that its public profile, source chain, node identity, connection string, and status match your deployment.

If the Generator appears offline, verify that it is running and that the public health endpoint on port `8080` is reachable.

## Back Up Your Node Identity

Your Generator's DefraDB identity key identifies the node on the Shinzo network. Back up the identity and preserve its associated data and keyring configuration before replacing or migrating the deployment.

- Back up the identity key from the persistent `keys/` directory and the BSC database from `.defra-bsc/`.
- Restore the key to its original location and preserve the required file ownership and permissions.
- Keep `DEFRADB_KEYRING_SECRET` unchanged across restarts, upgrades, and restores.

{% <admonition type="warning"> %}
If you lose the identity key without a backup, you cannot restore the Generator with the same node identity. Changing the keyring secret can also prevent the client from loading its existing identity.
{% </admonition> %}

## Need Help

{{<need_help client="Generator" repo_name="shinzo-generator-client" repo="https://github.com/shinzonetwork/shinzo-generator-client/issues" />}}
