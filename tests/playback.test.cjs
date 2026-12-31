const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const { getPosts } = require(path.join(root, "dist/cinejoy/posts.js"));
const { getStream } = require(path.join(root, "dist/cinejoy/stream.js"));

function makeMp4Bytes() {
  const bytes = Buffer.alloc(16);
  bytes.write("ftyp", 4, "ascii");
  bytes.write("isom", 8, "ascii");
  return bytes;
}

function makeContext({
  license,
  rangeResponse,
  mediatype = "movies",
  itemId = "Night.Of.The.Living.Dead_1080p",
  title = "Night of the Living Dead",
  imdbId = "tt0063350",
  fileName = "night-of-the-living-dead.mp4",
  searchDocs = [],
  extraFiles = [],
} = {}) {
  const requests = [];
  return {
    requests,
    providerContext: {
      axios: {
        get: async (url, config = {}) => {
          requests.push({ url, config });
          if (url.startsWith("https://archive.org/advancedsearch.php?")) {
            return { status: 200, headers: {}, data: { response: { docs: searchDocs } } };
          }
          if (url === `https://archive.org/metadata/${itemId}`) {
            return {
              status: 200,
              headers: { "content-type": "application/json" },
              data: {
                metadata: {
                  mediatype,
                  licenseurl: license,
                  title,
                },
                files: [
                  { name: fileName, height: "720", length: "1:36:00" },
                  { name: "trailer-sample.mp4", height: "1080", length: "00:02:00" },
                  ...extraFiles,
                ],
              },
            };
          }
          if (url === `https://archive.org/download/${itemId}/${fileName}`) {
            return rangeResponse;
          }
          throw new Error(`Unexpected request: ${url}`);
        },
      },
    },
  };
}

async function resolveWith(context, imdbId = "tt0063350", title) {
  return getStream({
    link: JSON.stringify({ imdbId, type: "movie", ...(title ? { title } : {}) }),
    type: "movie",
    providerContext: context.providerContext,
  });
}

test("Free to Watch page includes Night of the Living Dead and Charade", async () => {
  const titles = await getPosts({
    filter: "/public-domain",
    page: 1,
    providerValue: "cinejoy",
    providerContext: { axios: { get: async () => assert.fail("catalog should not call network") } },
  });
  assert.equal(titles.length, 50);
  assert.ok(titles.some((item) => item.title === "Night of the Living Dead" && item.id === "tt0063350"));
  assert.ok(titles.some((item) => item.title === "Charade" && item.id === "tt0056923"));
});

test("resolver returns only an explicitly public-domain item with verified ranged MP4 bytes", async () => {
  const context = makeContext({
    license: "https://creativecommons.org/publicdomain/mark/1.0/",
    rangeResponse: {
      status: 206,
      headers: {
        "content-range": "bytes 0-15/1000000",
        "content-type": "video/mp4",
      },
      data: makeMp4Bytes(),
    },
  });
  const streams = await resolveWith(context);
  assert.equal(streams.length, 1);
  assert.equal(streams[0].link, "https://archive.org/download/Night.Of.The.Living.Dead_1080p/night-of-the-living-dead.mp4");
  const probe = context.requests.find((request) => request.config.headers?.Range);
  assert.equal(probe.config.headers.Range, "bytes=0-4095");
  assert.equal(probe.config.responseType, "arraybuffer");
});

test("resolver extracts IMDb IDs from Vega metadata URLs as well as JSON payloads", async () => {
  const context = makeContext({
    license: "https://creativecommons.org/publicdomain/mark/1.0/",
    rangeResponse: {
      status: 206,
      headers: { "content-range": "bytes 0-15/1000000", "content-type": "video/mp4" },
      data: makeMp4Bytes(),
    },
  });
  const streams = await getStream({
    link: "https://v3-cinemeta.strem.io/meta/movie/tt0063350.json",
    type: "movie",
    providerContext: context.providerContext,
  });
  assert.equal(streams.length, 1);
});

test("resolver accepts a listed HLS playlist only when its response is a real playlist", async () => {
  const context = makeContext({
    license: "https://creativecommons.org/publicdomain/zero/1.0/",
    fileName: "night-of-the-living-dead.m3u8",
    rangeResponse: {
      status: 200,
      headers: { "content-type": "application/vnd.apple.mpegurl" },
      data: Buffer.from("#EXTM3U\n#EXT-X-VERSION:3\n"),
    },
  });
  const streams = await resolveWith(context);
  assert.equal(streams.length, 1);
  assert.equal(streams[0].type, "m3u8");
});

test("Night of the Living Dead and Charade resolve only against their mapped Archive items", async () => {
  const films = [
    {
      imdbId: "tt0063350",
      title: "Night of the Living Dead",
      itemId: "Night.Of.The.Living.Dead_1080p",
      fileName: "night-of-the-living-dead.mp4",
    },
    {
      imdbId: "tt0056923",
      title: "Charade",
      itemId: "Charade19631280x696",
      fileName: "charade.mp4",
    },
  ];
  for (const film of films) {
    const context = makeContext({
      license: "https://creativecommons.org/publicdomain/zero/1.0/",
      rangeResponse: {
        status: 206,
        headers: { "content-range": "bytes 0-15/1000000", "content-type": "video/mp4" },
        data: makeMp4Bytes(),
      },
      ...film,
    });
    const streams = await resolveWith(context, film.imdbId);
    assert.equal(streams.length, 1, film.title);
    assert.equal(streams[0].link, `https://archive.org/download/${film.itemId}/${film.fileName}`);
  }
});

test("unknown public-domain movie IDs use official Archive search then verify the item", async () => {
  const context = makeContext({
    license: "https://creativecommons.org/publicdomain/mark/1.0/",
    itemId: "unlisted-licensed-title",
    title: "An Unlisted Licensed Movie (1930)",
    fileName: "unlisted-licensed-title.mp4",
    searchDocs: [{ identifier: "unlisted-licensed-title" }],
    rangeResponse: {
      status: 206,
      headers: { "content-range": "bytes 0-15/1000000", "content-type": "video/mp4" },
      data: makeMp4Bytes(),
    },
  });
  const streams = await resolveWith(context, "tt0099999", "An Unlisted Licensed Movie");
  assert.equal(streams.length, 1);
  assert.equal(streams[0].link, "https://archive.org/download/unlisted-licensed-title/unlisted-licensed-title.mp4");
  assert.ok(context.requests.some((request) => request.url.startsWith("https://archive.org/advancedsearch.php?")));
});

test("dynamic Archive search results with a different title are refused", async () => {
  const context = makeContext({
    license: "https://creativecommons.org/publicdomain/mark/1.0/",
    itemId: "wrong-movie",
    title: "A Different Movie",
    searchDocs: [{ identifier: "wrong-movie" }],
    rangeResponse: {
      status: 206,
      headers: { "content-range": "bytes 0-15/1000000", "content-type": "video/mp4" },
      data: makeMp4Bytes(),
    },
  });
  await assert.rejects(resolveWith(context, "tt0099999", "An Unlisted Licensed Movie"), /public-domain copy.*not available/i);
  assert.equal(context.requests.some((request) => request.config.headers?.Range), false);
});

test("resolver refuses items without an explicit Public Domain Mark or CC0 license", async () => {
  const context = makeContext({
    license: "https://creativecommons.org/licenses/by/4.0/",
    rangeResponse: {
      status: 206,
      headers: { "content-range": "bytes 0-15/1000000", "content-type": "video/mp4" },
      data: makeMp4Bytes(),
    },
  });
  await assert.rejects(resolveWith(context), /public-domain copy.*not available/i);
  assert.equal(context.requests.some((request) => request.config.headers?.Range), false);
});

test("resolver refuses HTML and non-range responses instead of presenting them as video", async () => {
  for (const rangeResponse of [
    {
      status: 200,
      headers: { "content-type": "text/html" },
      data: Buffer.from("<html>not video</html>"),
    },
    {
      status: 206,
      headers: { "content-range": "bytes 0-15/1000000", "content-type": "video/mp4" },
      data: Buffer.from("not an mp4 response"),
    },
    {
      status: 206,
      headers: { "content-range": "bytes 0-1023/1000000", "content-type": "video/mp4" },
      data: makeMp4Bytes(),
    },
  ]) {
    const context = makeContext({
      license: "http://creativecommons.org/publicdomain/zero/1.0/",
      rangeResponse,
    });
    await assert.rejects(resolveWith(context), /public-domain copy.*not available/i);
  }
});

test("resolver refuses non-movie Archive items even when title and license match", async () => {
  const context = makeContext({
    license: "https://creativecommons.org/publicdomain/mark/1.0/",
    mediatype: "audio",
    rangeResponse: {
      status: 206,
      headers: { "content-range": "bytes 0-15/1000000", "content-type": "video/mp4" },
      data: makeMp4Bytes(),
    },
  });
  await assert.rejects(resolveWith(context), /public-domain copy.*not available/i);
  assert.equal(context.requests.some((request) => request.config.headers?.Range), false);
});

test("resolver does not expose private Archive files", async () => {
  const context = makeContext({
    license: "https://creativecommons.org/publicdomain/mark/1.0/",
    extraFiles: [
      { name: "private-copy.mp4", height: "1080", length: "1:36:00", private: true },
    ],
    rangeResponse: {
      status: 206,
      headers: { "content-range": "bytes 0-15/1000000", "content-type": "video/mp4" },
      data: makeMp4Bytes(),
    },
  });
  const streams = await resolveWith(context);
  assert.equal(streams.length, 1);
  assert.match(streams[0].link, /night-of-the-living-dead\.mp4$/);
  assert.equal(context.requests.some((request) => request.url.includes("private-copy.mp4")), false);
});
