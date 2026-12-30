# Cinejoy Vega Provider

Catalog, search and metadata provider for the Vega app, with the original Cinejoy logo.

**Playback is not included.** Browsing, search, details, seasons and episodes work. Pressing play shows
"no video source is configured". The old code asked `api2.wing.st/source/...`, which returns 404 on every server.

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

## Rebuild

```bash
npm install
npm test        # type check, build, live tests
```

After any change, raise `version` in `manifest.json`, rebuild, and upload `manifest.json` and `dist`
together. Vega rejects files whose version differs from the manifest.

Test website: `cd studio && npm install && npm run dev`, then open http://localhost:3000

## Data sources
- Catalog, search, metadata: `v3-cinemeta.strem.io`
- Subtitle lookup: `subs.wing.st` (tested, but not shown in Vega while there is no playback)
