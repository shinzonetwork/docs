+++
title = "Mainnet network parameters"
description = "Placeholders for ShinzoHub mainnet fee, timing, and consensus settings pending approval."
+++

Mainnet is in development. The following values are **TBD — pending confirmation** as of 15 December 2026. These placeholders are not deployable configuration and must not be replaced with testnet defaults without an approved mainnet specification.

- Fee market (`no_base_fee`, `base_fee`): **TBD**.
- On-chain minimum gas price (`min_gas_price`): **TBD**.
- Gas-charge multiplier (`min_gas_multiplier`): **TBD**.
- Validator transaction admission minimum (`minimum-gas-prices`): **TBD**.
- Target block timing (`timeout_commit`): **TBD**.
- Consensus block size (`max_bytes`): **TBD**.
- Consensus block gas limit (`max_gas`): **TBD**.
- Public RPC endpoints and verified chain ID: **TBD**.

The testnet's zero fees and measured block interval are not mainnet commitments. Before integrating with mainnet, confirm the published values and query the live fee-market and consensus endpoints using the [verification commands](/reference/network-parameters/testnet/), substituting the mainnet endpoints. Record the query date and consensus height, and obtain `timeout_commit` from the deployed validator configuration.
