# KubeDesk development

Notes for building and releasing KubeDesk. For installing and using the app, see the [README](README.md).

### Requirements on the Mac

- **Node.js 20 or later** (`brew install node`)
- **Xcode Command Line Tools** (`xcode-select --install`): needed to build the terminal (`node-pty`)
- To use the app: `kubectl`, and depending on your setup `helm`, `kind`, `aws`, `az`, `kubelogin`, `gcloud`
  (the app looks for them in `/opt/homebrew/bin` and `/usr/local/bin`; you can install them from *Settings → Clusters, kind and CLI*)

## Run it without building the dmg

```bash
npm install
npm start
```

## Build the .dmg

```bash
npm install
npm run dist
```

The `KubeDesk-*.dmg` file appears in the `dist/` folder. It is built for the architecture of the Mac
you build it on (Apple silicon or Intel).

### First launch (unsigned app)

The app is not signed with an Apple Developer certificate, so macOS blocks it on first launch:

1. Drag **KubeDesk** into *Applications*.
2. Right-click the app → **Open** → **Open**.
3. If macOS says the app is "damaged", run once:
   ```bash
   xattr -cr /Applications/KubeDesk.app
   ```

To distribute it without these steps you need an Apple Developer account: set `mac.identity`
in `package.json` and electron-builder notarization.

## Build for Linux with Docker

The `Dockerfile` builds the AppImage and `.deb` inside a container, without installing Node.js or other tools:

```bash
docker build --target out --output dist-linux .
```

The packages appear in `dist-linux/`. On a Mac with Apple silicon you get arm64 packages; for x64 ones
add `--platform linux/amd64` (slower, because it is emulated).

Without Docker, on a Linux machine: `npm install && npm run dist:linux`.

For Windows, on a Windows PC with Node.js, Python 3.11 and the Visual Studio build tools:
`npm install && npm run dist:win` (the installer ends up in `dist/KubeDesk-Setup-x64.exe`).

## Publishing on GitHub

The `.github/workflows/release.yml` workflow builds on GitHub the `.dmg` for Macs with Apple silicon (`macos-15`)
and Intel (`macos-15-intel`), the AppImage and `.deb` for Linux (`ubuntu-latest`) and the Windows installer (`windows-2022`, because the `windows-latest` runner has Visual Studio 2026, which the current node-gyp does not detect), and publishes them in *Releases* every time you push a `v…` tag.
The files have fixed names (`KubeDesk-arm64.dmg`, `KubeDesk-x64.dmg`), so the buttons at the top of this README
always download the latest version.

### New version

```bash
git add .
git commit -m "Description of the changes"
npm version patch          # 1.0.1 → 1.0.2: updates package.json, commits and creates the tag
git push --follow-tags     # starts the build (about 10 minutes)
gh run watch
```

`npm version minor` goes to 1.1.0, `npm version major` to 2.0.0. Always use `npm version`: the number in
`package.json` and the tag must match.

### Apple signing and notarization (optional)

Without signing, macOS asks on first launch to open the app with right-click → Open. With an Apple Developer account
the workflow signs and notarizes the `.dmg` files by itself: add these secrets in the repository's *Settings → Secrets and variables →
Actions*:

| Secret | Content |
|---|---|
| `MAC_CERT_P12` | The "Developer ID Application" certificate exported as `.p12`, base64-encoded (`base64 -i cert.p12 \| pbcopy`) |
| `MAC_CERT_PASSWORD` | The password chosen when exporting the `.p12` |
| `APPLE_ID` | The Apple ID of the developer account |
| `APPLE_APP_SPECIFIC_PASSWORD` | An app-specific password, from appleid.apple.com |
| `APPLE_TEAM_ID` | The Team ID of the developer account |

Without the secrets, the workflow keeps producing unsigned `.dmg` files.

### Links

| What | Link |
|---|---|
| Latest version | `https://github.com/Fedege98/kubedesk/releases/latest` |
| Specific version | `https://github.com/Fedege98/kubedesk/releases/tag/v1.0.1` |
| Direct download of a version | `https://github.com/Fedege98/kubedesk/releases/download/v1.0.1/KubeDesk-arm64.dmg` |
| All versions | `https://github.com/Fedege98/kubedesk/releases` |

### If the build fails

```bash
gh run list                  # list of builds
gh run view --log-failed     # error of the last failed build
```

After fixing and pushing the code, recreate the tag to start again (example with v1.0.1):

```bash
git tag -d v1.0.1 && git push origin :refs/tags/v1.0.1
git tag v1.0.1 && git push origin v1.0.1
```

The workflow uses Python 3.11: `node-gyp`, which builds the terminal (`node-pty`), needs the
`distutils` module, removed in Python 3.12.

## Structure

| File | Content |
|---|---|
| `app/index.html` | The whole interface (the same page as the app inside Claude) |
| `preload.js` | Bridge between the page and the system: exposes `window.claude.use("desktop" \| "sample")` |
| `main.js` | Main process: commands, terminal, files, menus, Anthropic API calls |
| `scripts/copy-vendor.js` | Copies xterm into `app/vendor` after `npm install` |
| `build/icon.png` | App icon |

## If `npm install` fails on node-pty

- **`ModuleNotFoundError: No module named 'distutils'`**: your Python is 3.12 or later. Install setuptools
  (`pip3 install setuptools`) or use Python 3.11:
  ```bash
  brew install python@3.11
  npm_config_python=$(brew --prefix python@3.11)/bin/python3.11 npm install
  ```
- **Build errors (make, clang)**: install the Xcode Command Line Tools with `xcode-select --install`.
- If the error persists, try the latest version: `npm install node-pty@latest`.

