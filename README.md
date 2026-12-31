# Mom’s Shopping List

[Open the list](https://jhusain.github.io/mom-shopping-list/) · [Download the Chrome extension](https://jhusain.github.io/mom-shopping-list/mom-shopping-list.zip)

Check an item to start at one. Type a quantity or use − and +. Unchecking a product or setting its quantity to zero removes it. Clear cart resets all selections, including filtered items.

Both versions currently save quantities only on the device. The extension and the website each have their own list. On the first load after 72 hours away, the app discards its previous quantities. It never clears unrelated browser data. The standalone site imports checkmarks from the old website as one each on first use.

**Loblaws cart integration is pending.** An authenticated quantity request and the supported removal semantics still need verification. The packaged list makes no cart requests. Use Details to open a product at Loblaws.

## Chromebook installation

1. Download the ZIP, open Files, and extract it into a permanent folder.
2. In Chrome, open `chrome://extensions` and enable Developer mode.
3. Choose **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Open https://www.loblaws.ca/en or click the extension icon. Use **Open Loblaws** for the regular store.

For updates, replace the contents of that same folder and click Reload on the extension card. Keeping the folder path preserves the unpacked extension’s identity.

## Build

Run `python3 build.py` with Python 3.9 or newer. The shared files live in `app/`. The extension adds the Manifest V3 files in `extension/`. The build writes `dist/site/`, `dist/extension/`, and `dist/mom-shopping-list.zip`.

GitHub Actions packages every source branch push. On main it also publishes the site and ZIP to the root of the gh-pages branch. Pages serves that branch. The download is a ZIP with the manifest at the root.
