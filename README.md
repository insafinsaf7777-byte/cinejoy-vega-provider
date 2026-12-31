# Cinejoy Vega Provider

Catalog, search and metadata provider for the Vega app, with the original Cinejoy logo.

**Playback is limited to public-domain Internet Archive items.** The curated list comes from Wikidata's copyright
status, which can differ by country. Before returning a source, the provider checks the Archive item's official
metadata for movie media type and a Public Domain Mark or CC0 license, then probes the listed media URL and validates
the response as an MP4 byte range or an HLS playlist. A title in the curated list is only a candidate; an item with
missing/mismatched rights metadata or unavailable media is not returned as playable. For movie IDs outside the
curated list, it can search the official Internet Archive Advanced Search using the supplied title, but still requires
an exact title match, explicit Archive rights metadata, and a valid media response before returning the Archive
item's own URL. Other titles show "no authorized video source". Refresh the curated candidates with
`npm run update:public-domain`.

## Structure

```
manifest.json            Vega reads this first (must stay at the top level)
dist/cinejoy/*.js        Built files Vega downloads (must be uploaded)
providers/               TypeScript source
assets/                  Original Cinejoy logos
scripts/                 build.mjs and validate.mjs
studio/                  Optional test website (Vega does not use it)
```

## Upload to GitHub

### On a computer
1. Extract the ZIP and open the `cinejoy-vega-provider` folder.
2. Open your public GitHub repository and choose **Add file > Upload files**
   (or **uploading an existing file** when the repository is empty).
3. Drag in everything *inside* the folder, not the folder itself, and commit to `main`.
4. `manifest.json` and `dist` must appear on the repository's first page.

### On a phone
Phone browsers usually cannot upload folders. Vega needs only five files:
1. Upload `manifest.json` to the top level of the repository.
2. Choose **Add file > Create new file**, type `dist/cinejoy/catalog.js` as the name,
   paste that file's contents and commit.
3. Open the new `dist/cinejoy` folder, choose **Add file > Upload files**, and add
   `posts.js`, `meta.js` and `stream.js`.

## Manifest address

```
https://raw.githubusercontent.com/insafinsaf7777-byte/cinejoy-vega-provider/refs/heads/main/manifest.json
```

Keep the `refs/heads/` part: Vega rejects the shorter `/main/manifest.json` form with
"Unsupported URL for this host". The repository address `https://github.com/insafinsaf7777-byte/cinejoy-vega-provider` also works.

## Add to Vega
**Settings > Provider Manager > Available Providers > Add Provider Source**, then paste the repository
address or the manifest address, and install Cinejoy.

Use the raw manifest URL above for a directly fetchable manifest. AI Studio preview hostnames (for example
`ais-dev-*.run.app`), shortened personal hostnames, and Google redirect URLs are not provider endpoints and may
return 404 or HTML instead of the JSON manifest. The provider manifest is a raw JSON array at the repository root.

## Rebuild

```bash
npm install
npm run typecheck
npm run build
npm run test:unit  # mocked source authorization and media-response checks
npm run validate   # includes live network checks
```

After any change, raise `version` in `manifest.json`, rebuild, and upload `manifest.json` and `dist`
together. Vega rejects files whose version differs from the manifest.

Test website: `cd studio && npm install && npm run dev`, then open http://localhost:3000

## Data sources
- Catalog, search, metadata: `v3-cinemeta.strem.io`
- Subtitle lookup: `subs.wing.st` (attached to playable titles)
