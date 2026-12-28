# Third-party software

No third-party creative content (text, images, logos, fonts, data) is included in this packet. The following open-source packages are used as build, runtime or verification tools. Versions are pinned in the two lockfiles and were installed from the public npm registry for the recorded clean run.

## Direct dependencies

| Package | Version | Role | Licence | Notice file |
| --- | --- | --- | --- | --- |
| react | 18.3.1 | Reference UI runtime (bundled in `dist`) | MIT | [react-LICENSE.txt](licenses/react-LICENSE.txt) |
| react-dom | 18.3.1 | Reference DOM renderer (bundled in `dist`) | MIT | [react-dom-LICENSE.txt](licenses/react-dom-LICENSE.txt) |
| scheduler | 0.23.2 (transitive runtime) | React scheduling runtime (bundled through react-dom) | MIT | [scheduler-LICENSE.txt](licenses/scheduler-LICENSE.txt) |
| vite | 5.4.21 | Development server, preview server and production build | MIT | [vite-LICENSE.md](licenses/vite-LICENSE.md) |
| @vitejs/plugin-react | 4.3.4 | JSX transform for Vite | MIT | [vite-plugin-react-LICENSE.txt](licenses/vite-plugin-react-LICENSE.txt) |
| playwright | 1.49.1 | Browser automation / evaluator (root dev dependency) | Apache-2.0 | [playwright-LICENSE.txt](licenses/playwright-LICENSE.txt), [NOTICE](licenses/playwright-NOTICE.txt) |
| playwright-core | 1.49.1 | Browser protocol engine (transitive via playwright) | Apache-2.0 | [playwright-core-LICENSE.txt](licenses/playwright-core-LICENSE.txt), [NOTICE](licenses/playwright-core-NOTICE.txt) |

The browser used for the recorded run is the locally installed **Microsoft Edge** (Chromium channel), accessed through Playwright; no browser binary is redistributed in this repository. The Python packet and licence checks use only the Python standard library.

## Transitive packages

Both `package-lock.json` files lock the full dependency graphs (root tooling: 3 packages; reference site: 109 package entries including platform-specific optional binaries). Every non-root entry in both lockfiles carries a `license` field at the recorded install; `scripts/check_licenses.py` checks that fact and writes the resolved inventory to `license-report.json`. Vite's `LICENSE.md` also contains the notices for the bundled build-time tools it ships.

## Fonts

There are **no font files** in this repository and no web-font requests at runtime. The reference uses system font stacks declared in CSS: display — Iowan Old Style, Palatino Linotype, Book Antiqua, Palatino, Georgia, serif; body — Avenir Next, Segoe UI, Helvetica Neue, Arial, sans-serif. Their appearance varies by operating system; no font binary is redistributed.

## What is not included

- No paid assets, stock photography, UI kits, icon packs, third-party illustrations, real bookshop logos or reviews.
- No external services, APIs, trackers, payment or email providers.
- No browser binaries, Node.js runtime, Python runtime or npm packages are committed; install them from the pinned manifests/lockfiles.

## Notice files

The files under `licenses/` were copied unmodified from the installed packages at the versions above. They are third-party material and remain under their respective licences; the MIT licence in `LICENSE-ORIGINAL.md` does not override them.
