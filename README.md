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

## User guide

### 1. Connect a cluster

KubeDesk reads your kubeconfig (`~/.kube/config` by default). Pick the cluster in **Context** and the namespace
in **Namespace** at the top; **connected** confirms the cluster is reachable.

To add clusters or tools, open **Settings → Clusters, kind and CLI**:

- **CLIs used by the app**: shows which CLIs are installed and installs the missing ones.
- **Add a managed cluster**: fill in the EKS, AKS or GKE fields and press **Add**, then **Reload contexts**.
- **Kubeconfig**: point to another kubeconfig file.
- **kind clusters**: create a local cluster, optionally with a local registry and metrics-server.

![Settings: managed clusters, safety, kubeconfig and kind](docs/screenshots/settings.png)

### 2. Overview

**Overview** shows nodes, pods, deployments, namespaces and Helm releases at a glance, with CPU and memory per node,
pods with problems (with a **Diagnose** button) and the latest warnings (with an **Explain** button).

![Overview](docs/screenshots/overview.png)

### 3. Browse and manage resources

Pick a resource type in the sidebar (Pod, Deployment, Service, ConfigMap…). Tables marked **live** update by
themselves. Use **Actions** on a row for logs, shell, port-forward, YAML editing, describe, restart, scale or delete.
Logs let you pick the container and show the previous container's logs.

![Pod logs](docs/screenshots/pod-logs.png)

### 4. Install apps with Helm

**Helm catalog** lists your repositories and lets you add new ones (with shortcuts such as ingress-nginx and argo).
Search for a chart and press **Install**. **Helm releases** shows installed releases, with values, upgrade,
history and rollback.

![Helm catalog](docs/screenshots/helm-catalog.png)

### 5. Chat with the AI

Press **Claude** at the top to open the chat. It reads the selected cluster in read-only mode and proposes changes
as commands you confirm with **Run**.

In the desktop app, press **AI model** in the chat to choose the model:

- **Claude (Anthropic API):** paste an API key created at platform.claude.com → Settings → API keys. The key
  stays on the computer only, encrypted; requests are billed to whoever uses it.
- **Local model (Ollama):** with [Ollama](https://ollama.com) running, choose an installed model. Cluster data
  never leaves the computer. The model must support tool calling.

![Chat settings](docs/screenshots/chat-settings.png)

Before sending anything to the model, the app redacts passwords, tokens, private keys and credentials in URLs.
The chat never reads the contents of Secrets.

### 6. Work safely

- **Read-only / Changes allowed** (button at the top): in read-only mode every command that changes the selected
  context is blocked, including the ones the AI proposes.
- **Production contexts**: contexts whose name matches `prod|prd|production|live` (editable in
  **Settings → Clusters, kind and CLI → Safety**) get an orange bar, and every change asks you to type the context name.
- **Audit log**: every change that runs is recorded in `~/.kubedesk/audit.log` and shown in **Tools → Audit log**.

## Building from source

See [DEVELOPMENT.md](DEVELOPMENT.md).

## License

KubeDesk is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE).

- **Free** for personal use, study, research, hobby projects and for non-profit organizations,
  schools, universities and public institutions.
- **Commercial use** (including use inside a company, selling it, or including it in a paid product
  or service) requires a separate commercial license. Contact me through
  [GitHub](https://github.com/Fedege98).

Versions up to 1.0.2 were released under the MIT license and remain usable under those terms.
