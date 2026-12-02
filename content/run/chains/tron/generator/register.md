+++
path = "run/tron/generator/register"
aliases = ["run/chains/tron/mainnet/generator/register"]
title = "Register"
description = "How to register your TRON Generator on the Shinzo Network"
template = "chain-page.html"
[extra]
chain = "tron"
product = "generator"
task = "register"
+++

To participate in the Shinzo Network, your TRON Generator must be registered on ShinzoHub. Registration associates your Generator's node identity with its operator and records the connection details required for network participation.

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

**Step 3: Open the Technical Registry**

Open the [Shinzo Technical Registry](https://registration.shinzo.network/) and connect your browser wallet.

{% <admonition type="info"> %}
The Technical Registry is hosted at [registration.shinzo.network](https://registration.shinzo.network/). The Generator also exposes a registration entry point at `http://localhost:8080/registration-app`. For a remote node, use SSH local port forwarding to reach it: run `ssh -L 8080:localhost:8080 user@your-node-ip` on your local machine, then open `http://localhost:8080/registration-app` in your browser.
{% </admonition> %}

Select **Register as Generator** to begin registration.

**Step 4: Complete the operator assertion**

Confirm that the Registry offers **TRON Mainnet** as a source chain and provide the operator information requested. If the option is unavailable, contact [Shinzo onboarding](https://discord.shinzo.network/) before proceeding.

The assertion associates the Generator operator with an identity. Follow the current verification fields and signing prompts displayed in the Registry. Do not reuse Ethereum validator-proof requirements for a TRON operator.

**Step 5: Register on ShinzoHub**

Complete the registration form using the information produced by the assertion and your running Generator, including its node public key, ownership signature, connection string, and **TRON Mainnet** as the source chain.

Select **Register** and confirm the transaction in your browser wallet. Wait for the transaction to be confirmed on ShinzoHub.

## Confirm Your Registration

Return to the Technical Registry homepage and locate your Generator in the **Registered Generators** table. Check that the displayed source chain, node identity, connection string and status match your deployment.

If the Generator appears offline, verify that it is running and that the public health endpoint on port `8080` is reachable.

## Back Up Your Node Identity

Your Generator's DefraDB identity key identifies the node on the Shinzo network. Back up the identity and preserve its associated data and keyring configuration before replacing or migrating the deployment.

- Back up the identity key from the sibling `keys/` directory next to `.defra-tron/`. With this guide's Docker command, it is `~/shinzo-tron-data/keys` on the host, mounted at `/app/keys` in the container; the database mount is separate.
- Restore the key to its original location and preserve the required file ownership and permissions.
- Keep `DEFRADB_KEYRING_SECRET` unchanged across restarts, upgrades, and restores.

{% <admonition type="warning"> %}
If you lose the identity key without a backup, you cannot restore the Generator with the same node identity. Changing the keyring secret can also prevent the client from loading its existing identity.
{% </admonition> %}

## Need Help

{{<need_help client="Generator" repo_name="shinzo-generator-client" repo="https://github.com/shinzonetwork/shinzo-generator-client/issues" />}}
