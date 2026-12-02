+++
path = "run/ethereum/host/quickstart"
aliases = ["run/run-a-host/quickstart"]
title = "Quick Start"
description = "Run a Shinzo Host to transform blockchain data into verifiable Views"
+++

Run the same multi-chain Host client for every source chain. One Host can serve several chains; the chain prefixes, Generator endpoints, and query collection names identify the data you want to serve.

## Hardware recommendations

Size the Host for the combined workload of its configured chains. See [Hardware requirements](/run/ethereum/host/hardware-requirements/).

## Local deployment

### Prerequisites

- Go 1.27.3+, Make, and a C compiler for the CGO build.
- A reachable Generator HTTP API and full P2P multiaddr for each source chain.
- The schema token accepted by those Generators, when authentication is enabled.

### Clone the repository

```shell
git clone https://github.com/shinzonetwork/shinzo-host-client.git
cd shinzo-host-client
```

### Configuration

Edit `config/config.yaml` using the [shared installation guide](/run/ethereum/host/install/#use-docker). Keep its other settings and list every chain this Host will serve under `chains:`. Use `Ethereum__Mainnet`, `BSC__Mainnet`, or `Tron__Mainnet` as appropriate, with that chain's Generator HTTP URL and P2P multiaddr. Fetching a schema does not establish support for every collection; see [TRON Host collections](/run/tron/data-model/#host-collections).

Set the identity secret and schema credential:

```shell
export DEFRA_KEYRING_SECRET="<your-strong-secret>"
export INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN="<your-schema-token>"
```

Keep the keyring secret stable across restarts. The schema token must be accepted by every configured Generator that uses token authentication.

Keep `host.snapshot.enabled: false` unless the Host serves Ethereum alone. Event filtering requires a single-chain Host; keep `shinzo.event_filter.enabled: false` when serving multiple chains.

### Running a Generator client and a Host client on the same machine

Follow [Generator and Host on one machine](/run/ethereum/host/deployment-examples/generator-and-host/) to configure the chain connection and separate API, P2P and health ports. The Playground uses the API port plus one when included in the build; reserve that port too.

### Build and run

```shell
make build
make start
```

To run directly without first building a binary, use `go run ./cmd/`.

### (Optional) Enable the GraphQL Playground

```shell
make build-playground
make start
```

With the default API port, the Playground is at `http://localhost:9182`. Query the collections for a chain the Host actually serves. For example, on an Ethereum Host:

```graphql
{
  Ethereum__Mainnet__Block(limit: 5, order: {number: DESC}) {
    number
    hash
  }
}
```

For another chain, use its schema's collection name and fields. See [TRON query examples](/run/tron/data-model/) or [Query data](/build/how-to/query-data/).

### Verify each configured chain

```shell
curl -s http://localhost:8080/health | jq '.chains'
```

Check that each intended chain appears and inspect its status. An available GraphQL endpoint alone does not confirm that all chains are syncing.

## VM deployment

Use the same `ghcr.io/shinzonetwork/shinzo-host-client:multichain-latest` image with persistent data, key and Lens directories. Follow [Install with Docker](/run/ethereum/host/install/#use-docker), then [Prod VM with nginx and TLS](/run/ethereum/host/deployment-examples/prod-vm-nginx-tls/) for the reverse proxy and public endpoints. Preserve the same `chains:` configuration and schema credential.

## ShinzoHub registration

Registration is the same Host flow for every source chain. It does not add chains to the client configuration. First check each configured chain, then follow [Register](/run/ethereum/host/register/) with a browser wallet and testnet SHNZ for the transaction fee.

## Next steps

To add or remove a chain, edit `chains:` and restart the Host. Check per-chain health again. To serve a View, join its [pool](/understand/core-concepts/pools/) and ensure its source collections are available on this Host.

## Need help

{{<need_help client="Host" repo_name="shinzo-host-client" repo="https://github.com/shinzonetwork/shinzo-host-client/issues" />}}
