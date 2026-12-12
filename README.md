# Chrome Sidebar

A Chrome extension for keeping favorite websites one click away in a
side-by-side tab, without losing their open page when the split is closed.

## MVP status

The first version targets Chrome 155 or newer and uses Chrome's native Split
View API. After the user grants optional site access, it injects a full-height
vertical sidebar on the right with saved sites visible directly. Closing a
split leaves its companion tab open; the extension restores its native
pinned-tab status after unsplitting and returns focus to the original page.
Saved sites use their browser-provided favicons with an initial-letter fallback.
The page layout reserves the sidebar's width while it is visible.
Use the chevron at the top of the strip to collapse it to a single reopen arrow.

Chrome internal pages and other browser-restricted pages cannot host the
injected rail. See [the plan](docs/01-PLANEJAMENTO.md) for scope and known
constraints.

## Development

This is a Manifest V3 extension with no build step or third-party JavaScript
dependencies. The Inter font is bundled locally. Load the repository directory
as an unpacked extension from `chrome://extensions` in a compatible Chrome build.

1. Turn on **Developer mode** on `chrome://extensions`.
2. Choose **Load unpacked** and select this repository directory.
3. Click the extension icon, choose **Enable on all websites**, and approve
   Chrome's optional site-access and site-icon prompts.
4. On a supported website, choose **Save** at the bottom of the sidebar. Select
   a saved site to open it side-by-side. The sidebar moves to the companion page;
   closing the split leaves its tab open and restores its pinned status.

If website access was already enabled before the icon permission was added,
click **Enable site icons** in the extension popup. Without that optional
permission, saved sites use initial letters instead of favicons.

Run the pure logic tests with:

```sh
node --test tests/*.test.js
```

The sidebar uses a bundled Inter font (SIL Open Font License) and does not
request fonts from external sites. Chrome toolbar icons are included at standard
sizes.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch, atomic commit, and pull
request workflow.
