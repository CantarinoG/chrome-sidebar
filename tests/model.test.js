const test = require("node:test");
const assert = require("node:assert/strict");
const {
  addSavedSite,
  createSavedSite,
  normalizeFaviconUrl,
  normalizeSiteUrl,
  removeSavedSite,
} = require("../src/model.js");

test("normalizes HTTP and HTTPS URLs", () => {
  assert.equal(normalizeSiteUrl("https://example.com"), "https://example.com/");
  assert.equal(normalizeSiteUrl("http://example.com/path"), "http://example.com/path");
});

test("rejects invalid and non-web URLs", () => {
  assert.throws(() => normalizeSiteUrl("not a URL"), /valid website/);
  assert.throws(() => normalizeSiteUrl("chrome://settings"), /HTTP and HTTPS/);
  assert.throws(() => normalizeSiteUrl("javascript:alert(1)"), /HTTP and HTTPS/);
});

test("creates a saved site with a trimmed title and fallback hostname", () => {
  assert.deepEqual(
    createSavedSite(
      { url: "https://example.com/docs", title: "  Docs  " },
      "site-1",
      123,
    ),
    {
      id: "site-1",
      url: "https://example.com/docs",
      title: "Docs",
      faviconUrl: "",
      createdAt: 123,
    },
  );
  assert.equal(
    createSavedSite({ url: "https://example.org", title: "" }, "site-2").title,
    "example.org",
  );
});

test("accepts web and image-data favicons but rejects unsafe schemes", () => {
  assert.equal(
    normalizeFaviconUrl("https://example.com/favicon.ico"),
    "https://example.com/favicon.ico",
  );
  assert.equal(
    normalizeFaviconUrl("data:image/png;base64,AAAA"),
    "data:image/png;base64,AAAA",
  );
  assert.equal(normalizeFaviconUrl("javascript:alert(1)"), "");
  assert.equal(normalizeFaviconUrl("chrome://favicon/"), "");
  assert.equal(normalizeFaviconUrl("not a URL"), "");
});

test("does not add the same normalized URL twice", () => {
  const first = createSavedSite(
    { url: "https://example.com", title: "Example" },
    "site-1",
  );
  const duplicate = createSavedSite(
    { url: "https://example.com/", title: "Other label" },
    "site-2",
  );
  assert.deepEqual(addSavedSite([first], duplicate), [first]);
});

test("removes only the matching saved site", () => {
  const sites = [
    createSavedSite({ url: "https://one.example" }, "one"),
    createSavedSite({ url: "https://two.example" }, "two"),
  ];
  assert.deepEqual(
    removeSavedSite(sites, "one").map((site) => site.id),
    ["two"],
  );
});
