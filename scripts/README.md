# Scripts

Build and deployment helper scripts live here. You don't really need to run them, but they _can_ be run locally if you want to see what `llms.txt` or `llms-full.txt` look like.

## Cloudflare Pages

Cloudflare Pages runs:

```shell
./scripts/build.sh
```

The build output directory is `public/` (gets set through the `pages_build_output_dir` var in `wrangler.toml`).

## Scripts

### precompile-events.cjs

Regenerate the EVM event table in the [ShinzoHub reference](../content/reference/components/shinzohub/index.md) from a ShinzoHub checkout. Use the revision linked above the table. When updating the revision, also update the ABI links and check the network settings separately.

Run from the docs root with Node.js and npm. The temporary directory keeps the Keccak dependency separate from the site build.

```sh
deps=$(mktemp -d)
npm install --prefix "$deps" --ignore-scripts @noble/hashes@1.4.0
NODE_PATH="$deps/node_modules" node scripts/precompile-events.cjs /path/to/shinzohub
```

Replace the Markdown table under **Event names** with the command output.

### build.sh

Runs a production build:

1. Ensures `zola` is available.
1. Runs `zola build` to generate `./public`.
1. Runs post-build steps (currently `generate-llms.sh`).

Zola installation behavior:

- If `zola` is already on `PATH`, it is used.
- Otherwise the script downloads the Zola release matching `ZOLA_VERSION`.
- `ZOLA_VERSION` is read from the environment first, then from `wrangler.toml`.

#### Subcommands

- `./scripts/build.sh` (or `./scripts/build.sh build`): production build. This is
  what Cloudflare Pages runs.
- `./scripts/build.sh check`: runs `zola check` (validates `@/` internal links
  as errors per `[link_checker]` in `config.toml`, and external links as
  warnings). Used by CI; does not write output.

### check-links.sh

Checks internal links in the built site output (`public/`). Unlike
`zola check`, which only validates `@/`-prefixed links, this script checks
**all** internal links regardless of syntax — absolute (`/path/`), relative
(`../path/`), and `@/`-prefixed — by inspecting the built HTML.

Run it after `zola build`:

```shell
./scripts/check-links.sh public
```

It verifies that every internal `<a href>` resolves to an existing file and
that fragment anchors (`#section`) match an `id` in the target page. Exits
non-zero if any broken links are found. Used by CI.

### generate-llms.sh

Generates `llms.txt` and `llms-full.txt` into the build output directory (defaults to `./public`).

Useful environment variables:

- `OUTPUT_DIR`: where to write `llms.txt` and `llms-full.txt` (default: `./public`).
- `BASE_URL`: base URL for generated links (default: `https://docs.shinzo.network`).

## Vendored dependencies

- `static/js/fuse.min.mjs` — Fuse.js 7.5.0 (ESM build), used by
  `static/js/search.js` for docs search over Zola's `fuse_json` index
  (`public/search_index.en.json`, see `[search]` in `config.toml`). To update,
  download `https://cdn.jsdelivr.net/npm/fuse.js@<version>/dist/fuse.min.mjs`
  over it, bump the version here, and check that search still behaves
  (multi-word queries, typo tolerance, highlighted snippets).
