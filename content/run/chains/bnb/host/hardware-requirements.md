+++
path = "run/bnb/host/hardware-requirements"
aliases = ["run/bnb/host/prerequisites", "run/chains/bnb/mainnet/host/prerequisites"]
title = "Hardware requirements"
description = "Plan CPU, memory, storage, and network capacity for a Host serving BNB Smart Chain."
template = "chain-page.html"
[extra]
chain = "bnb"
product = "host"
task = "hardware-requirements"
+++

A Host receives signed BSC data from Generators, stores it in DefraDB, runs Lens transforms, and answers application queries. It does not run a BSC execution node. Size the Host separately from the Generator and the BSC node.

## Plan capacity

- **CPU and memory:** account for the incoming block and log rate, Lens transforms, DefraDB writes, and concurrent queries. Increase both as throughput grows.
- **Storage:** budget for the BSC data you retain, indexes, Lens files, and free space for database compaction. A longer retention window requires more storage.
- **Network:** allow reliable HTTP access to each Generator's schema endpoint, P2P connectivity to its advertised peer address, and enough bandwidth for replicated data and application traffic.

The published Ethereum-only Host sizing figures have not been validated as BSC requirements. Measure your BSC workload and leave headroom before committing to a production size. If the Host serves more than one chain, size it for their combined data volume and query load.

After provisioning, continue to [Install](../install/) and verify that `BSC__Mainnet` is available in the Host's health response.
