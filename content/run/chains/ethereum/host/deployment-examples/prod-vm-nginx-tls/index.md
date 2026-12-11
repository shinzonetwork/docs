+++
path = "run/ethereum/host/deployment-examples/prod-vm-nginx-tls"
aliases = ["run/run-a-host/deployment-examples/prod-vm-nginx-tls"]
title = "Prod VM with nginx and TLS"
description = "Run a production Host on a VM behind nginx with TLS termination and persistent volumes for DefraDB data, keys, and lens files."
[extra]
mermaid = true
+++

When to use this: you want to run a production Host on a VM with nginx as a reverse proxy, TLS termination, and persistent volumes for DefraDB data, keys, and lens files.

These deployment steps use the same multi-chain Host client for every source chain. Configure each chain's prefix, Generator HTTP URL, P2P address and schema credential using [Install](/run/ethereum/host/install/). Chain-specific examples identify their source chain; use collection names and addresses from the chain you actually serve.

## Topology

{% <mermaid> %}
flowchart LR
  subgraph VM["Prod VM"]
    direction TB
    Nginx["<b>nginx</b><br/>:443 TLS / :8080"]
    Host["<b>Host container</b><br/>:9181 GraphQL API<br/>:9171 P2P<br/>:8080 Health/Metrics"]
    Nginx -- "proxy" --> Host
  end

  Gens["Generators"]
  Clients["API clients"]

  Gens -- "P2P (libp2p)<br/>:9171" --> Host
  Clients -- "HTTPS<br/>/api/v0/graphql<br/>/metrics" --> Nginx
{% </mermaid> %}

nginx terminates incoming HTTPS traffic and proxies GraphQL and metrics requests to the Host container. P2P traffic from Generators goes directly to the Host on port 9171, bypassing nginx. Persistent volumes on the VM keep DefraDB data, keys, and lens files across container restarts.

## Prerequisites

- Docker installed on the VM.
- A `config.yaml` file with your Host configuration.
- TLS certificate and key files at `~/ssl/nginx.crt` and `~/ssl/nginx.key` for nginx TLS termination.
- Ports 8080, 80, 443, and 9171 open externally.

## Config file

This example adapts `host-prod-setup.sh` for the multi-chain Host. Merge it with the current default configuration and replace the example Ethereum connection with the chain entries your Host will serve. It sets the DefraDB URL, keyring secret, P2P bootstrap peers, and the ShinzoHub endpoint. The event filter is disabled and accepts all documents. If you enable its example groups on a single-chain Host, contract and topic rules match independently (OR): the stablecoin group accepts all logs from its listed contracts plus Transfer logs from any contract. For contract-only filtering, follow [Configure event filters](/run/ethereum/host/configure-event-filters/):

```yaml
defradb:
  url: "localhost:9181"
  p2p:
    enabled: true
    listen_addr: "/ip4/0.0.0.0/tcp/9171"
    max_retries: 5
    retry_base_delay_ms: 1000
    reconnect_interval_ms: 60000
    enable_auto_reconnect: true
  store:
    path: "./.defra"
    block_cache_mb: 512
    memtable_mb: 64
    index_cache_mb: 256
    num_compactors: 4
    value_log_file_size_mb: 128

chains:
  - prefix: Ethereum__Mainnet
    generators:
      - url: http://<generator-ip>:8080
        peer: /ip4/<generator-ip>/tcp/9171/p2p/<generator-peer-id>

shinzo:
  minimum_attestations: 1
  start_height: 0
  hub_base_url: testnet.shinzo.network
  doc_worker_count: 32
  doc_queue_size: 50000
  event_filter:
    enabled: false
    mode: "allowlist"
    cascade_filters: true
    groups:
      - name: "uniswap-v3"
        enabled: false
        contracts:
          - name: "Uniswap V3 Router 2"
            address: "0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45"
            types: ["transaction", "log"]
        topics:
          - name: "Swap"
            topic0: "0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67"
      - name: "stablecoins"
        enabled: false
        contracts:
          - name: "USDT"
            address: "0xdAC17F958D2ee523a2206206994597C13D831ec7"
            types: ["log"]
          - name: "USDC"
            address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"
            types: ["log"]
        topics:
          - name: "Transfer"
            topic0: "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef"

pruner:
  enabled: true
  max_blocks: 2000
  max_docs_per_cycle: 50000
  interval_seconds: 30
  prune_history: true

logger:
  development: false

host:
  lens_registry_path: "./.defra/lens"
  health_server_port: 8080
  open_browser_on_start: false
  snapshot:
    enabled: false
    indexer_url: "http://35.206.105.60:8080"
    historical_ranges:
      - start: 24528700
        end: 24528999
```

## Compose file

This Compose file adapts `host-prod-setup.sh` for the multi-chain image. It runs the Host container and an nginx container on a shared Docker network. The Host exposes P2P on 9171 and binds the Playground to local port 444. GraphQL is reached through nginx. nginx proxies health, registration, metrics, and GraphQL on ports 8080 and 80, and terminates TLS on 443 via the mounted certificate:

```yaml
networks:
  shinzo-net:
    driver: bridge

services:
  shinzo-host:
    image: ghcr.io/shinzonetwork/shinzo-host-client:multichain-latest
    user: "1001:1001"
    mem_limit: 16g
    mem_reservation: 13g
    restart: unless-stopped
    container_name: shinzo-host
    networks:
      - shinzo-net
    ports:
      - "127.0.0.1:444:9182"
      - "9171:9171"
    volumes:
      - ~/data/defradb:/app/.defra
      - ~/data/keys:/app/.defra/keys
      - ~/data/lens:/app/.defra/lens
      - ~/config.yaml:/app/config.yaml:ro
    environment:
      - DEFRA_URL=0.0.0.0:9181
      - DEFRA_KEYRING_SECRET=${DEFRA_KEYRING_SECRET}
      - INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN=${INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN}
      - GOMEMLIMIT=14GiB
      - LOG_LEVEL=error
      - LOG_SOURCE=false
      - LOG_STACKTRACE=false
    healthcheck:
      test: ["CMD", "wget", "--no-verbose", "--tries=1", "--spider", "http://localhost:8080/metrics"]
      interval: 15s
      timeout: 30s
      retries: 10
      start_period: 120s

  nginx:
    image: nginx:alpine
    ports:
      - "8080:8080"
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ~/ssl/nginx.crt:/etc/nginx/ssl/nginx.crt:ro
      - ~/ssl/nginx.key:/etc/nginx/ssl/nginx.key:ro
    depends_on:
      - shinzo-host
    networks:
      - shinzo-net
    restart: unless-stopped
```

## nginx configuration

This nginx config is drawn from `host-prod-setup.sh`. It listens on 80, 443 (with TLS), and 8080, and proxies health, registration, metrics, and GraphQL requests to the Host container via a `$backend` variable. CORS headers are restricted to `https://explorer.shinzo.network`. The `resolver 127.0.0.11` directive lets nginx resolve the `shinzo-host` service name on the Docker network:

```nginx
events { worker_connections 1024; }

http {
  resolver 127.0.0.11 valid=10s;

  map $http_origin $cors_origin {
    default "";
    "https://explorer.shinzo.network" $http_origin;
  }

  server {
    listen 80;
    listen 443 ssl;
    listen 8080;
    server_name api.shinzo.network;

    ssl_certificate     /etc/nginx/ssl/nginx.crt;
    ssl_certificate_key /etc/nginx/ssl/nginx.key;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         HIGH:!aNULL:!MD5;

    set $backend "shinzo-host";

    location = /metrics {
      if ($request_method = OPTIONS) {
        add_header 'Access-Control-Allow-Origin'  $cors_origin always;
        add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
        add_header 'Access-Control-Max-Age'       3600 always;
        add_header 'Vary'                         'Origin' always;
        return 204;
      }
      add_header 'Access-Control-Allow-Origin'  $cors_origin always;
      add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
      add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
      add_header 'Vary'                         'Origin' always;
      proxy_pass http://$backend:8080/metrics;
      proxy_set_header Host $host;
    }

    location = /health {
      if ($request_method = OPTIONS) {
        add_header 'Access-Control-Allow-Origin'  $cors_origin always;
        add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
        add_header 'Access-Control-Max-Age'       3600 always;
        add_header 'Vary'                         'Origin' always;
        return 204;
      }
      add_header 'Access-Control-Allow-Origin'  $cors_origin always;
      add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
      add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
      add_header 'Vary'                         'Origin' always;
      proxy_pass http://$backend:8080/health;
      proxy_set_header Host $host;
    }

    location = /registration {
      if ($request_method = OPTIONS) {
        add_header 'Access-Control-Allow-Origin'  $cors_origin always;
        add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
        add_header 'Access-Control-Max-Age'       3600 always;
        add_header 'Vary'                         'Origin' always;
        return 204;
      }
      add_header 'Access-Control-Allow-Origin'  $cors_origin always;
      add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
      add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
      add_header 'Vary'                         'Origin' always;
      proxy_pass http://$backend:8080/registration;
      proxy_set_header Host $host;
      proxy_set_header X-Forwarded-Host $host;
      proxy_set_header X-Forwarded-Proto $scheme;
    }

    location = /registration-app {
      if ($request_method = OPTIONS) {
        add_header 'Access-Control-Allow-Origin'  $cors_origin always;
        add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
        add_header 'Access-Control-Max-Age'       3600 always;
        add_header 'Vary'                         'Origin' always;
        return 204;
      }
      add_header 'Access-Control-Allow-Origin'  $cors_origin always;
      add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
      add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
      add_header 'Vary'                         'Origin' always;
      proxy_pass http://$backend:8080/registration-app;
      proxy_set_header Host $host;
      proxy_set_header X-Forwarded-Host $host;
      proxy_set_header X-Forwarded-Proto $scheme;
    }

    location = /api/v0/graphql {
      if ($request_method = OPTIONS) {
        add_header 'Access-Control-Allow-Origin'  $cors_origin always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
        add_header 'Access-Control-Max-Age'       3600 always;
        add_header 'Vary'                         'Origin' always;
        return 204;
      }
      add_header 'Access-Control-Allow-Origin'  $cors_origin always;
      add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
      add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
      add_header 'Vary'                         'Origin' always;
      proxy_pass http://$backend:9181/api/v0/graphql;
      proxy_set_header Host $host;
    }

    location / {
      if ($request_method = OPTIONS) {
        add_header 'Access-Control-Allow-Origin'  $cors_origin always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
        add_header 'Access-Control-Max-Age'       3600 always;
        add_header 'Vary'                         'Origin' always;
        return 204;
      }
      add_header 'Access-Control-Allow-Origin'  $cors_origin always;
      add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
      add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, Accept, Origin' always;
      add_header 'Vary'                         'Origin' always;
      proxy_pass http://$backend:9181;
      proxy_set_header Host $host;
    }
  }
}
```

### What the key values mean

- `user: "1001:1001"`: The container runs as UID 1001, GID 1001. Update this to match your user and group ID on the VM (the repo script notes this). The data directories must be owned by this UID and GID.
- `DEFRA_URL=0.0.0.0:9181`: Overrides `defradb.url` so the DefraDB API binds to all interfaces instead of the loopback-only YAML default. Read in `config/config.go`. See [environment variables](/run/ethereum/host/config-reference#environment-variables).
- `GOMEMLIMIT=14GiB`: Go runtime soft memory limit, set below the 16g container limit. See [memory limits](/run/ethereum/host/config-reference#gomemlimit).
- `~/data/defradb:/app/.defra`: Persistent volume for DefraDB data. See [defradb store](/run/ethereum/host/config-reference#defradb-store).
- `~/data/keys:/app/.defra/keys`: Persistent volume for DefraDB keyring keys. See [defradb](/run/ethereum/host/config-reference#defradb).
- `~/data/lens:/app/.defra/lens`: Persistent volume for lens WASM files. See [host](/run/ethereum/host/config-reference#host).
- `~/config.yaml:/app/config.yaml:ro`: Mount the config file read-only.
- nginx owns the `443:443` mapping and terminates TLS before forwarding GraphQL to `shinzo-host:9181`. The `127.0.0.1:444:9182` mapping keeps the Playground local. The playground is built with the `hostplayground` build tag, not controlled by env vars.
- nginx terminates TLS on 443 using `/etc/nginx/ssl/nginx.crt` and `/etc/nginx/ssl/nginx.key` (mounted from `~/ssl/`), and also listens on 80 and 8080.

## Start the Host

Place `nginx.conf` and `docker-compose.yml` in the same directory, and save the Host configuration at `~/config.yaml` to match its mount. Prepare the data directories as in [Install](/run/ethereum/host/install/), then set the runtime secrets and start:

```shell
export DEFRA_KEYRING_SECRET="<your-strong-secret>"
export INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN="<your-schema-token>"
docker compose -f docker-compose.yml up -d
```

Verify the Host is healthy through nginx:

```shell
curl http://localhost:8080/health
```

Query GraphQL through your TLS hostname (matching the certificate). This example queries an Ethereum collection; use the collection for your configured chain:

```shell
curl -s -X POST https://api.shinzo.network/api/v0/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "{ Ethereum__Mainnet__Block(limit: 1) { number hash } }"}'
```

## Gotchas

- The `user: "1001:1001"` in the compose file must match the ownership of the data directories. If the directories are owned by root, the Host container will fail to write. Fix ownership with `chown -R 1001:1001 ~/data/defradb ~/data/keys ~/data/lens`.
- `DEFRA_URL` overrides `defradb.url` and is read by the Host client (`config/config.go`); it binds the DefraDB API to `0.0.0.0:9181`. `LOG_LEVEL`, `LOG_SOURCE`, and `LOG_STACKTRACE` appear in the original `host-prod-setup.sh` compose but are not read by the Host client and have no effect. See [env vars that are not read](/run/ethereum/host/config-reference#env-vars-that-are-not-read).
- `host-prod-setup.sh` also sets `ALLOWED_ORIGINS=https://*.shinzo.network` in the compose environment, but no Host client code reads it, so it's omitted above. The Host client sends no CORS headers itself; CORS is handled by the nginx config. See [env vars that are not read](/run/ethereum/host/config-reference#env-vars-that-are-not-read).
- The `DEFRA_KEYRING_SECRET` env var uses the `DEFRA_` prefix. The Generator client uses `DEFRADB_KEYRING_SECRET` with the `DEFRADB_` prefix. If you are running both clients on the same VM, do not confuse the two env var names. See [environment variables](/run/ethereum/host/config-reference#environment-variables).
- The shipped `config.yaml` includes several `shinzo.*` keys that are not in the `config.go` struct and are silently ignored: `wait_for_gaps`, `max_gap_size`, `batch_processing_enabled`, `batch_max_views_per_job`, `batch_query_cache_size`. They have been omitted from the config above. See [no-op keys](/run/ethereum/host/config-reference#no-op-keys).
- The `logger.level` field in the shipped config is not in the `LoggerConfig` struct and has no effect. It has been omitted. See [logger](/run/ethereum/host/config-reference#logger).
- Replace the example Generator URL and peer address with reachable endpoints for each configured chain. Keep snapshots disabled outside an Ethereum-only Host and event filtering disabled for multi-chain Hosts. Check the [Generators list](https://app.shinzo.network/generators) for current peers.
- The nginx CORS config restricts origins to `https://explorer.shinzo.network`. If you need to allow other origins, add them to the `map` block in the nginx config.
- This example uses `multichain-latest`. For a pinned deployment, use an actual published `multichain-v…` release tag and keep it consistent across your deployment.

## Need help

{{<need_help client="Host" repo_name="shinzo-host-client" repo="https://github.com/shinzonetwork/shinzo-host-client/issues" />}}
