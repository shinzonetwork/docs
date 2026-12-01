+++
path = "run/bnb/host/quickstart"
title = "Quick Start"
description = "Connect a Host to a BNB Smart Chain Generator and check that BSC data is arriving."
template = "chain-page.html"
[extra]
chain = "bnb"
product = "host"
task = "quickstart"
+++

A Host reads signed data from a reachable BSC Generator. It does not connect directly to a BSC execution node.

1. Complete [Host installation](../install/), using `BSC__Mainnet` in the `chains:` configuration and the multichain Host image.
2. Check `http://localhost:8080/health` and confirm that `BSC__Mainnet` is available.
3. Run the BSC block query in [Install](../install/#verify-the-connection) to confirm that data is arriving.

The Host's schema token must match one accepted by the Generator's `SCHEMA_API_KEYS` setting. Keep snapshot bootstrap disabled for BSC. When ready to serve publicly, continue to [Register](../register/).
