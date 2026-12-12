# Chrome Sidebar

A Chrome extension concept for keeping favorite websites one click away in a
side-by-side tab, without losing their open page when the split is closed.

## MVP status

The first version targets Chrome 155 or newer and uses Chrome's native Split
View API. It will inject a small saved-sites rail into pages after the user
grants optional access to websites. Closing a split leaves its companion tab
open; the extension restores its native pinned-tab status after unsplitting.

Chrome internal pages and other browser-restricted pages cannot host the
injected rail. See [the plan](docs/01-PLANEJAMENTO.md) for scope and known
constraints.

## Development

This is a Manifest V3 extension with no build step or third-party runtime
dependencies. Load the repository directory as an unpacked extension from
`chrome://extensions` in a compatible Chrome build.

1. Turn on **Developer mode** on `chrome://extensions`.
2. Choose **Load unpacked** and select this repository directory.
3. Click the extension icon, choose **Enable on all websites**, and approve
   Chrome's optional site-access prompt.
4. On a supported website, expand the rail and choose **Save this page**. Select
   a saved site to open it side-by-side. The rail moves to the companion page;
   closing the split leaves its tab open and restores its pinned status.

Run the pure logic tests with:

```sh
node --test tests/*.test.js
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch, atomic commit, and pull
request workflow.
