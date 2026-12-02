+++
path = "run/bnb/host/install"
aliases = ["run/chains/bnb/mainnet/host/install", "run/bnb/host/verify", "run/chains/bnb/mainnet/host/verify"]
title = "Install"
description = "Install a Host and connect it to a BNB Smart Chain Generator."
template = "chain-page.html"
[extra]
chain = "bnb"
product = "host"
task = "install"
+++

A Host receives signed data from a Generator over P2P and serves it through GraphQL. It does not need a BSC node of its own. You need the BSC Generator's HTTP URL and full P2P multiaddr, including its peer ID. The Generator's authenticated schema endpoint must be reachable from the Host.

## Configure the BSC connection

Download the Host's [default configuration](https://github.com/shinzonetwork/shinzo-host-client/blob/main/config/config.yaml) as `config.yaml`. Keep its other settings, and set the top-level `chains:` list to the networks this Host will serve. For a BSC-only Host, use:

```yaml
chains:
  - prefix: BSC__Mainnet
    generators:
      - url: http://<bsc-generator-host>:8080
        peer: /ip4/<bsc-generator-host>/tcp/9171/p2p/<generator-peer-id>
```

The prefix is case sensitive. Replace the URL and multiaddr with addresses reachable **from the Host**. Read the peer ID from the Generator's health endpoint:

```bash
curl -s http://<bsc-generator-host>:8080/health | jq -r '.p2p.self.id'
```

If the Generator uses a hostname, use `/dns4/<bsc-generator-host>/tcp/9171/p2p/<generator-peer-id>` for the peer address. A BSC-only Host can remove Ethereum bootstrap peers from `defradb.p2p.bootstrap_peers`. Keep `host.snapshot.enabled: false`: snapshot bootstrap currently supports Ethereum-only Hosts. Event filtering is supported on a single-chain Host, but Ethereum contract addresses must not be reused for BSC.

## Run with Docker

The multichain Host image uses the mounted `config.yaml` for its chain connections. Prepare persistent directories, then start it:

```bash
docker pull ghcr.io/shinzonetwork/shinzo-host-client:multichain-latest
mkdir -p data/defradb data/keys data/lens
sudo chown -R 1001:1001 data

docker run -d \
  --name shinzo-bsc-host \
  -e DEFRA_KEYRING_SECRET="<YOUR_KEYRING_SECRET>" \
  -e INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN="<YOUR_SCHEMA_API_TOKEN>" \
  -e DEFRA_URL="0.0.0.0:9181" \
  -v "$(pwd)/config.yaml:/app/config.yaml:ro" \
  -v "$(pwd)/data/defradb:/app/.defra" \
  -v "$(pwd)/data/keys:/app/.defra/keys" \
  -v "$(pwd)/data/lens:/app/.defra/lens" \
  -p 9181:9181 \
  -p 9171:9171 \
  -p 8080:8080 \
  ghcr.io/shinzonetwork/shinzo-host-client:multichain-latest
```

Use the schema token set as `SCHEMA_API_KEYS` on your BSC Generator. Keep the keyring secret and mounted data directories when replacing the container. If the Host cannot retrieve the BSC schema on first start, a BSC-only Host will exit.

## Verify the connection

```bash
curl -s http://localhost:8080/health | jq '.chains'
```

Confirm that `BSC__Mainnet` appears and is available. Then query the local GraphQL API:

```bash
curl http://localhost:9181/api/v0/graphql \
  -H 'Content-Type: application/json' \
  -d '{"query":"{ BSC__Mainnet__Block(limit: 1) { number hash } }"}'
```

If the Host is running but BSC is unavailable, check the Generator HTTP URL, schema token, P2P multiaddr, and exact `BSC__Mainnet` prefix. See the [Host config reference](../config-reference/) for all available settings and [Register](../register/) when you are ready to serve publicly.

## Add or remove a chain

Edit the mounted `chains:` list and restart the Host. Keep an entry for every chain you still want to serve. If you add Ethereum alongside BSC, include both prefixes and their Generator connections, then check each chain in `/health` after restarting. A multichain Host must keep snapshots and event filtering disabled.
