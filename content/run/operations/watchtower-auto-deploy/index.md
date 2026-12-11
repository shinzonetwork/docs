+++
render = false
title = "Watchtower auto-deploy"
description = "Auto-deploy published multi-chain Host releases with Watchtower while preserving the mounted configuration and identity."
[extra]
mermaid = true
+++

Use this when you want Watchtower to replace your Host container after a new multi-chain release updates its image tag. The same workflow applies regardless of the chains configured on the Host.

These deployment steps use the same multi-chain Host client for every source chain. Configure each chain's prefix, Generator HTTP URL, P2P address and schema credential using [Install](/run/ethereum/host/install/). Chain-specific examples identify their source chain; use collection names and addresses from the chain you actually serve.

## Topology

{% <mermaid> %}
flowchart LR
  Dev["Publish multichain-v release"]
  CI["<b>GitHub Actions</b><br/>build + release"]
  GHCR["<b>GHCR</b><br/>:multichain-latest + release tag"]

  subgraph VM["Host VM"]
    direction TB
    WT["<b>Watchtower</b><br/>polls every 5 min"]
    Host["<b>Host container</b><br/>auto-restarts"]
    WT -- "pull + restart" --> Host
  end

  Dev --> CI --> GHCR
  GHCR -- "pull" --> WT
{% </mermaid> %}

The current [release workflow](https://github.com/shinzonetwork/shinzo-host-client/blob/main/.github/workflows/release.yml) runs when a `multichain-v*` tag is pushed. It builds the Host and publishes the versioned image plus `multichain-latest`. Watchtower polls GHCR every five minutes and replaces the running container when that floating tag changes. A push to `main` alone does not trigger this release workflow.

## Prerequisites

- Docker installed on the VM.
- A GitHub Personal Access Token (PAT) with `read:packages` scope for GHCR authentication.
- A `config.yaml` file with your Host configuration on the VM.
- Persistent Host data, identity keys and Lens directories, prepared as in [Install](/run/ethereum/host/install/).

## VM setup

### Authenticate to GHCR

Log in to GHCR once on the VM. The credentials are saved to `~/.docker/config.json` so Watchtower can use them:

```shell
echo "YOUR_GITHUB_PAT" | docker login ghcr.io -u YOUR_USERNAME --password-stdin
```

Replace `YOUR_GITHUB_PAT` with your GitHub Personal Access Token and `YOUR_USERNAME` with your GitHub username.

### Start Watchtower

Watchtower watches for containers with the `com.centurylinklabs.watchtower.enable=true` label and pulls new images for them. It polls every 300 seconds (5 minutes) and cleans up old images:

```shell
docker run -d \
  --name watchtower \
  --restart unless-stopped \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v ~/.docker/config.json:/config.json:ro \
  -e WATCHTOWER_POLL_INTERVAL=300 \
  -e WATCHTOWER_CLEANUP=true \
  -e WATCHTOWER_LABEL_ENABLE=true \
  containrrr/watchtower
```

### Start the Host container

The Host container needs the Watchtower label so Watchtower knows to update it. Use the same configuration, runtime secrets and persistent directories as [Install](/run/ethereum/host/install/):

```shell
docker run -d \
  --label com.centurylinklabs.watchtower.enable=true \
  --name shinzo-host \
  --restart unless-stopped \
  -p 9181:9181 \
  -p 9182:9182 \
  -p 9171:9171 \
  -p 8080:8080 \
  -v ~/data/defradb:/app/.defra \
  -v ~/data/keys:/app/.defra/keys \
  -v ~/data/lens:/app/.defra/lens \
  -v $(pwd)/config.yaml:/app/config.yaml:ro \
  -e DEFRA_URL=0.0.0.0:9181 \
  -e DEFRA_KEYRING_SECRET="<your-strong-secret>" \
  -e INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN="<your-schema-token>" \
  -e LOG_LEVEL=error \
  -e LOG_SOURCE=false \
  -e LOG_STACKTRACE=false \
  ghcr.io/shinzonetwork/shinzo-host-client:multichain-latest
```

The `--label com.centurylinklabs.watchtower.enable=true` tells Watchtower to manage this container. Without it, Watchtower ignores the container.

## GitHub Actions workflow

The release workflow is triggered by `multichain-v*` tags. It publishes the same image with the versioned tag and `multichain-latest`.

### Image tags

- `ghcr.io/shinzonetwork/shinzo-host-client:multichain-latest`: the floating release tag watched by Watchtower.
- `ghcr.io/shinzonetwork/shinzo-host-client:multichain-v<version>`: a published versioned release, for a fixed deployment or rollback. Replace `<version>` with an existing release.

### Deploy process

1. The release workflow builds and publishes the versioned image and `multichain-latest`.
1. Watchtower detects a changed image during its polling interval.
1. Watchtower recreates the container with the same ports, mounts and environment.
1. Check `/health` and its `chains` entries after the update.

## Troubleshooting

### Check Watchtower logs

```shell
docker logs watchtower --tail 50
```

### Check if Watchtower can pull images

```shell
docker pull ghcr.io/shinzonetwork/shinzo-host-client:multichain-latest
```

If this fails, check your GHCR credentials in `~/.docker/config.json`.

### Force immediate update

```shell
docker exec watchtower /watchtower --run-once
```

### Manual rollback

Stop the current container and recreate it using an existing versioned release tag. Preserve the same mounts and secrets. Omit the Watchtower label while the rollback is pinned:

```shell
docker stop shinzo-host && docker rm shinzo-host

docker run -d \
  --name shinzo-host \
  --restart unless-stopped \
  -p 9181:9181 \
  -p 9182:9182 \
  -p 9171:9171 \
  -p 8080:8080 \
  -v ~/data/defradb:/app/.defra \
  -v ~/data/keys:/app/.defra/keys \
  -v ~/data/lens:/app/.defra/lens \
  -v $(pwd)/config.yaml:/app/config.yaml:ro \
  -e DEFRA_URL=0.0.0.0:9181 \
  -e DEFRA_KEYRING_SECRET="<your-strong-secret>" \
  -e INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN="<your-schema-token>" \
  -e LOG_LEVEL=error \
  -e LOG_SOURCE=false \
  -e LOG_STACKTRACE=false \
  "ghcr.io/shinzonetwork/shinzo-host-client:multichain-v<version>"
```

Replace `<version>` with the published release you intend to run.

## Gotchas

- The container must have the `com.centurylinklabs.watchtower.enable=true` label or Watchtower will ignore it. Verify with `docker inspect shinzo-host | grep watchtower`.
- `DEFRA_URL` in the `docker run` commands overrides `defradb.url` and is read by the Host client (`config/config.go`) and binds the DefraDB API to `0.0.0.0:9181`. `LOG_LEVEL`, `LOG_SOURCE`, and `LOG_STACKTRACE` also come from the original DEPLOYMENT.md but are not read by the Host client and have no effect. See [env vars that are not read](/run/ethereum/host/config-reference#env-vars-that-are-not-read).
- Keep the Host image family consistent: `multichain-latest` for automatic release updates, or an existing versioned `multichain-v…` tag for a fixed deployment.
- Watchtower preserves the container's configuration (ports, volumes, env vars, labels) across restarts. It only replaces the image. If you need to change the container configuration, stop and remove it manually, then start a new container with the updated configuration.
- The runtime keyring secret and schema token belong to the running Host. Keep them unchanged when recreating the container.
- There is a 5-minute delay between the image push and the container restart, controlled by `WATCHTOWER_POLL_INTERVAL=300`. To reduce this, lower the interval. To increase it, raise the interval. Lower intervals mean more frequent GHCR API calls.
- Local SSDs are ephemeral on GCP. If you use Watchtower with the [GCP local SSD scenario](/run/ethereum/host/deployment-examples/gcp-local-ssd-raid0/), a VM restart will lose all DefraDB data. Watchtower will restart the container with the new image, but the data directory will be empty. Back up identity keys outside those disks. [Snapshot bootstrap](/run/ethereum/host/deployment-examples/snapshot-bootstrap/) is available only for an Ethereum-only Host.

## Need help

{{<need_help client="Host" repo_name="shinzo-host-client" repo="https://github.com/shinzonetwork/shinzo-host-client/issues" />}}
