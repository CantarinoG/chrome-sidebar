const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
);

test("favicon access is optional and its endpoint is web-accessible", () => {
  assert.ok(manifest.optional_permissions.includes("favicon"));
  assert.ok(!manifest.permissions.includes("favicon"));

  const resources = manifest.web_accessible_resources.find((entry) =>
    entry.resources.includes("_favicon/*"),
  );
  assert.ok(resources);
  assert.ok(resources.matches.includes("http://*/*"));
  assert.ok(resources.matches.includes("https://*/*"));
});

test("toolbar and extension icons exist at all declared sizes", () => {
  for (const iconPath of Object.values(manifest.icons)) {
    assert.ok(fs.existsSync(path.join(root, iconPath)), iconPath);
  }
  for (const iconPath of Object.values(manifest.action.default_icon)) {
    assert.ok(fs.existsSync(path.join(root, iconPath)), iconPath);
  }
});
