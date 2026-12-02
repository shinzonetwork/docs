+++
path = "run/ethereum/host/deployment-examples/gcp-local-ssd-raid0"
aliases = ["run/run-a-host/deployment-examples/gcp-local-ssd-raid0"]
title = "GCP VM with local SSD RAID-0"
description = "Run a Host on a GCP VM with local SSDs striped into a RAID-0 array for high IOPS, using the bundled startup script that detects, formats, and mounts the disks."
[extra]
mermaid = true
+++

When to use this: you need high IOPS for DefraDB storage and want to use GCP local SSDs in a RAID-0 array. Local SSDs provide much higher throughput than standard persistent disks but are ephemeral.

These deployment steps use the same multi-chain Host client for every source chain. Configure each chain's prefix, Generator HTTP URL, P2P address and schema credential using [Install](/run/ethereum/host/install/). Chain-specific examples identify their source chain; use collection names and addresses from the chain you actually serve.

## Topology

{% <mermaid> %}
flowchart LR
  subgraph GCP["GCP VM"]
    direction TB
    subgraph RAID["RAID-0 array"]
      direction LR
      SSD1["Local SSD 1"]
      SSD2["Local SSD 2"]
      SSDN["Local SSD N"]
    end
    MNT["/mnt/localssd<br/>ext4, noatime, discard"]
    Host["<b>Host container</b><br/>--network host<br/>:9181 :9171 :8080"]
    RAID --> MNT --> Host
  end

  Gens["Generators"]
  Gens -- "P2P (libp2p)" --> Host
{% </mermaid> %}

The GCP startup script detects all local SSDs attached to the VM, creates a RAID-0 array across them, formats it as ext4, and mounts it at `/mnt/localssd`. The Host container runs with `--network host` and stores its DefraDB data on the RAID-0 mount. This gives the Host the combined IOPS and throughput of all attached local SSDs.

## Prerequisites

- A GCP VM with one or more local SSDs attached. See the [GCP local SSD documentation](https://cloud.google.com/compute/docs/disks/local-ssd) for how to create a VM with local SSDs.
- The `gcp-startup-host-local-ssd.sh` script from the `shinzo-host-client` repo, set as the VM startup script or run manually.
- A `config.yaml` file in the working directory where the script runs, with each chain and its Generator connections configured as in [Install](/run/ethereum/host/install/).
- `DEFRA_KEYRING_SECRET` and, when required by the Generators, `INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN` in the script's environment.

## Startup script

This example adapts `scripts/gcp-startup-host-local-ssd.sh` for the shared `multichain-latest` image and schema authentication. It installs Docker, detects local SSDs by their `nvme_card` model, creates a RAID-0 array if there are two or more, formats and mounts the array, then pulls and starts the Host container:

```shell
#!/bin/bash

set -euxo pipefail

apt-get update
apt-get install -y docker.io mdadm

DEVICES=()
for dev in /dev/nvme*n*; do
  [[ "$dev" =~ p[0-9]+$ ]] && continue
  CTRL=$(echo "$dev" | sed 's|/dev/\(nvme[0-9]*\)n.*|\1|')
  MODEL=$(cat /sys/class/nvme/$CTRL/model 2>/dev/null | xargs)
  echo "Checking $dev - controller: $CTRL, model: '$MODEL'"
  if [[ "$MODEL" == "nvme_card" ]]; then
    DEVICES+=("$dev")
  fi
done

echo "Found {% raw %}${#DEVICES[@]}{% endraw %} Local SSD(s): ${DEVICES[*]}"

if [ "{% raw %}${#DEVICES[@]}{% endraw %}" -eq 0 ]; then
  echo "ERROR: No Local SSDs detected! Check that Local SSDs are attached to this VM."
  exit 1
fi

if [ "{% raw %}${#DEVICES[@]}{% endraw %}" -ge 2 ]; then
  echo "Creating RAID-0 over {% raw %}${#DEVICES[@]}{% endraw %} Local SSDs"
  RAID_DEV=/dev/md0
  if [ ! -e "$RAID_DEV" ]; then
    mdadm --create $RAID_DEV \
      --level=0 \
      --raid-devices={% raw %}${#DEVICES[@]}{% endraw %} \
      "${DEVICES[@]}"
  fi
  TARGET_DEV=$RAID_DEV
else
  echo "Only one Local SSD found, using it directly"
  TARGET_DEV=${DEVICES[0]}
fi

if ! blkid $TARGET_DEV; then
  mkfs.ext4 -F $TARGET_DEV
fi

MNT=/mnt/localssd
mkdir -p $MNT
mountpoint -q $MNT || mount -o noatime,discard $TARGET_DEV $MNT
chmod 777 $MNT
mkdir -p \
  $MNT/defradb \
  $MNT/logs
chown -R 1001:1001 $MNT/defradb

docker pull ghcr.io/shinzonetwork/shinzo-host-client:multichain-latest
docker rm -f shinzo-host || true
docker run -d \
  --name shinzo-host \
  --restart unless-stopped \
  --network host \
  -u 1001:1001 \
  -v $MNT/defradb:/app/.defra \
  -v $(pwd)/config.yaml:/app/config.yaml:ro \
  -e DEFRA_URL=0.0.0.0:9181 \
  -e DEFRA_KEYRING_SECRET \
  -e INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN \
  -e START_HEIGHT=${START_HEIGHT:-} \
  -e BOOTSTRAP_PEERS=${BOOTSTRAP_PEERS:-} \
  -e LOG_LEVEL=error \
  -e LOG_SOURCE=false \
  -e LOG_STACKTRACE=false \
  --health-cmd="wget --no-verbose --tries=1 --spider http://localhost:8080/metrics || exit 1" \
  --health-interval=30s \
  --health-timeout=10s \
  --health-retries=3 \
  --health-start-period=40s \
  --log-opt max-size=50m \
  --log-opt max-file=3 \
  ghcr.io/shinzonetwork/shinzo-host-client:multichain-latest
```

### What each part does

- `apt-get install -y docker.io mdadm`: Installs Docker and `mdadm` for RAID management.
- The `for dev in /dev/nvme*n*` loop: Detects all NVMe devices and filters for GCP local SSDs by checking the `nvme_card` model string. GCP local SSDs can appear as multiple namespaces on one controller (`nvme0n1`, `nvme0n2`) or as separate controllers (`nvme0n1`, `nvme1n1`).
- `mdadm --create`: Creates a RAID-0 array across all detected local SSDs. If only one SSD is found, it is used directly without RAID.
- `mount -o noatime,discard`: Mounts the filesystem with `noatime` (no access time updates) and `discard` (TRIM support for SSD wear leveling).
- `chown -R 1001:1001 $MNT/defradb`: Sets ownership so the Host container (UID 1001, GID 1001) can read and write.
- `--network host`: The Host container uses the host network directly. No port mappings are needed because all ports are exposed on the VM.
- `-v $MNT/defradb:/app/.defra`: Mounts the RAID-0 filesystem as the DefraDB data directory. See [defradb store](/run/ethereum/host/config-reference#defradb-store).
- `START_HEIGHT=${START_HEIGHT:-}` and `BOOTSTRAP_PEERS=${BOOTSTRAP_PEERS:-}`: These env vars are passed through from the VM environment if set. See [environment variables](/run/ethereum/host/config-reference#environment-variables).

## Running the script

Set the script as the GCP VM startup script, or run it manually after SSH-ing into the VM:

```shell
chmod +x gcp-startup-host-local-ssd.sh
sudo -E ./gcp-startup-host-local-ssd.sh
```

Set the runtime secrets before running. Chain selection belongs in `config.yaml`; a bootstrap peer override alone does not enable a chain:

```shell
export DEFRA_KEYRING_SECRET="<your-strong-secret>"
export INDEXER_SCHEMA_ENDPOINT_AUTH_TOKEN="<your-schema-token>"
sudo -E ./gcp-startup-host-local-ssd.sh
```

## Gotchas

- GCP local SSDs are ephemeral. If the VM stops or restarts, all data on the local SSDs is lost. Use this setup only for data that can be re-synced from Generators over P2P, or, for an Ethereum-only Host, use [snapshot bootstrap](/run/ethereum/host/deployment-examples/snapshot-bootstrap/). Snapshots must remain disabled when serving TRON or multiple chains. Back up identity keys outside the ephemeral disks so a disk loss does not also lose the Host identity.
- This example uses `multichain-latest`, the same Host image as the other installation paths. Use a published `multichain-v…` release tag if you need a fixed version.
- `DEFRA_URL` in the `docker run` command overrides `defradb.url` and is read by the Host client (`config/config.go`). It is kept here because it is in the original script, where it binds the DefraDB API to `0.0.0.0:9181` instead of the loopback-only YAML default. `LOG_LEVEL`, `LOG_SOURCE`, and `LOG_STACKTRACE` are also kept from the original script but are not read by the Host client and have no effect. See [env vars that are not read](/run/ethereum/host/config-reference#env-vars-that-are-not-read).
- The script uses `--network host`, so no Docker port mappings are specified. All Host ports (9181, 9171, 8080) are directly exposed on the VM. If you need nginx as a reverse proxy, run it as a separate container or install it on the host.
- The `nvme_card` model check is specific to GCP local SSDs. If you are running on a different cloud provider, the NVMe model string will differ. Adjust the `MODEL` check accordingly.
- The `chmod 777 $MNT` sets world-writable permissions on the mount point. This is permissive but matches the original script. If you want tighter permissions, adjust the chmod and ensure the Host container's UID (1001) can still access the directory.

## Need help

{{<need_help client="Host" repo_name="shinzo-host-client" repo="https://github.com/shinzonetwork/shinzo-host-client/issues" />}}
