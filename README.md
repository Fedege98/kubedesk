<p align="center"><img src="build/icon.png" width="128" alt="KubeDesk"></p>

<h1 align="center">KubeDesk</h1>

<p align="center">Desktop console for macOS, Linux and Windows (with WSL2) to manage Kubernetes clusters: kind, EKS, AKS, GKE or any kubeconfig.</p>

<p align="center">
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-arm64.dmg"><img src="https://img.shields.io/badge/Download_for_Mac-Apple_Silicon-111214?style=for-the-badge&logo=apple&logoColor=white" alt="Download for Mac with Apple silicon"></a>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.dmg"><img src="https://img.shields.io/badge/Download_for_Mac-Intel-5d6066?style=for-the-badge&logo=apple&logoColor=white" alt="Download for Intel Mac"></a>
  <br>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.AppImage"><img src="https://img.shields.io/badge/Download_for_Linux-AppImage-ff4f00?style=for-the-badge&logo=linux&logoColor=white" alt="Download for Linux (AppImage)"></a>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.deb"><img src="https://img.shields.io/badge/Download_for_Linux-.deb-ff4f00?style=for-the-badge&logo=debian&logoColor=white" alt="Download for Linux (.deb)"></a>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-Setup-x64.exe"><img src="https://img.shields.io/badge/Download_for_Windows-WSL2-0078d4?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows (requires WSL2)"></a>
</p>

<p align="center">
  <a href="https://github.com/Fedege98/kubedesk/releases/latest">Latest version</a> · <a href="https://github.com/Fedege98/kubedesk/releases">All versions</a>
</p>

## Installation

### macOS

1. Download the `.dmg` for your Mac (Apple menu → *About This Mac*: "Apple" chip or "Intel").
2. Open it and drag **KubeDesk** into *Applications*.
3. On first launch: right-click the app → **Open** → **Open** (the app is not signed by Apple).
4. If macOS says the app is "damaged", run this once in Terminal: `xattr -cr /Applications/KubeDesk.app`

For an older version: `https://github.com/Fedege98/kubedesk/releases/download/v1.0.1/KubeDesk-arm64.dmg` (change the version number).

### Linux

- **AppImage** (any distribution):
  ```bash
  chmod +x KubeDesk-x64.AppImage
  ./KubeDesk-x64.AppImage
  ```
  On Ubuntu 22.04 and later you may need `sudo apt install libfuse2`.
- **.deb** (Debian, Ubuntu and derivatives):
  ```bash
  sudo apt install ./KubeDesk-x64.deb
  ```

On Linux the app looks for the CLIs in `/usr/local/bin`, `/usr/bin`, `/home/linuxbrew/.linuxbrew/bin` and `/snap/bin`.

### Windows (with WSL2)

On Windows, KubeDesk runs kubectl, helm, kind and the terminal **inside WSL2**, the Linux built into Windows.

1. If you don't have WSL2: open PowerShell as administrator, run `wsl --install` and restart. Then open **Ubuntu** from
   the Start menu once to create your user.
2. Inside WSL install the CLIs you need (at least `kubectl`) and put your kubeconfig in WSL's `~/.kube/config`.
   kind clusters need Docker: Docker Desktop with WSL integration enabled, or Docker installed in WSL.
3. Download and run `KubeDesk-Setup-x64.exe`. The app is not signed: if "Windows protected your PC" appears,
   choose *More info* → *Run anyway*.

If you have several WSL distributions, pick the one to use in *Settings → Clusters, kind and CLI → WSL*.
Port-forwards stay reachable from Windows on `localhost`, thanks to WSL2 port forwarding.

## Features

- **Cluster:** overview, nodes, namespaces, events and custom resources (CRDs) with the columns the CRD defines.
  Tables update live (`kubectl get --watch`) and handle thousands of items.
- **Workloads, network, config:** pods, deployments, statefulsets, daemonsets, jobs, cronjobs, services, ingresses,
  configmaps, secrets, PVCs and PVs, with YAML (and a diff before applying), describe, logs, shell into pods.
- **Helm:** releases, values, upgrade, history and rollback; catalog with repositories and install.
- **Monitoring:** CPU and memory usage per node, namespace and pod; Prometheus with PromQL queries and charts; Grafana.
- **AI:** a chat that reads the cluster read-only and proposes changes as commands for you to approve (for `apply`
  it shows the diff); one-click **Diagnose** on failing pods and deployments; **Explain** on events and YAML;
  automatic redaction of passwords, tokens and keys. Works with Claude or with a local model through Ollama.
- **Local development:** kind clusters with a local registry, metrics-server and ports 80/443; one-click
  **Build and deploy** from a folder with a Dockerfile to the cluster; saved port-forwards that reconnect by themselves.
- **Safety:** production contexts highlighted, with confirmation by typing the context name; **read-only** mode
  per context; every change recorded in `~/.kubedesk/audit.log`.
- **Cloud:** guided setup of EKS, AKS and GKE clusters and installation of the CLIs.
- Built-in tabbed **terminal**, and a notice when a new version is out.

## Development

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

## Chat and AI models

In the desktop app, press **AI model** in the chat and choose:

- **Claude (Anthropic API):** paste an API key created at platform.claude.com → Settings → API keys. The key
  stays on the computer only, encrypted; requests are billed to whoever uses it.
- **Local model (Ollama):** with [Ollama](https://ollama.com) running, choose an installed model. Cluster data
  never leaves the computer. The model must support tool calling.

Before sending anything to the model, the app redacts passwords, tokens, private keys and credentials in URLs
(can be turned off in *Settings → Safety*). The chat never reads the contents of Secrets.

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

## License

KubeDesk is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE).

- **Free** for personal use, study, research, hobby projects and for non-profit organizations,
  schools, universities and public institutions.
- **Commercial use** (including use inside a company, selling it, or including it in a paid product
  or service) requires a separate commercial license. Contact me through
  [GitHub](https://github.com/Fedege98).

Versions up to 1.0.2 were released under the MIT license and remain usable under those terms.
