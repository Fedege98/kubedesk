<p align="center"><img src="build/icon.png" width="128" alt="KubeDesk"></p>

<h1 align="center">KubeDesk</h1>

<p align="center">Console desktop per macOS e Linux per gestire cluster Kubernetes: kind, EKS, AKS, GKE o qualsiasi kubeconfig.</p>

<p align="center">
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-arm64.dmg"><img src="https://img.shields.io/badge/Scarica_per_Mac-Apple_Silicon-111214?style=for-the-badge&logo=apple&logoColor=white" alt="Scarica per Mac con chip Apple"></a>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.dmg"><img src="https://img.shields.io/badge/Scarica_per_Mac-Intel-5d6066?style=for-the-badge&logo=apple&logoColor=white" alt="Scarica per Mac Intel"></a>
  <br>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.AppImage"><img src="https://img.shields.io/badge/Scarica_per_Linux-AppImage-ff4f00?style=for-the-badge&logo=linux&logoColor=white" alt="Scarica per Linux (AppImage)"></a>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.deb"><img src="https://img.shields.io/badge/Scarica_per_Linux-.deb-ff4f00?style=for-the-badge&logo=debian&logoColor=white" alt="Scarica per Linux (.deb)"></a>
</p>

<p align="center">
  <a href="https://github.com/Fedege98/kubedesk/releases/latest">Ultima versione</a> · <a href="https://github.com/Fedege98/kubedesk/releases">Tutte le versioni</a>
</p>

## Installazione

### macOS

1. Scarica il `.dmg` per il tuo Mac (menu Apple → *Informazioni su questo Mac*: "Chip Apple" o "Intel").
2. Aprilo e trascina **KubeDesk** in *Applicazioni*.
3. Al primo avvio: tasto destro sull'app → **Apri** → **Apri** (l'app non è firmata da Apple).
4. Se macOS dice che è "danneggiata", esegui una volta nel Terminale: `xattr -cr /Applications/KubeDesk.app`

Per una versione precedente: `https://github.com/Fedege98/kubedesk/releases/download/v1.0.1/KubeDesk-arm64.dmg` (cambia il numero di versione).

### Linux

- **AppImage** (qualsiasi distribuzione):
  ```bash
  chmod +x KubeDesk-x64.AppImage
  ./KubeDesk-x64.AppImage
  ```
  Su Ubuntu 22.04 e successive può servire `sudo apt install libfuse2`.
- **.deb** (Debian, Ubuntu e derivate):
  ```bash
  sudo apt install ./KubeDesk-x64.deb
  ```

Su Linux l'app cerca le CLI in `/usr/local/bin`, `/usr/bin`, `/home/linuxbrew/.linuxbrew/bin` e `/snap/bin`.

## Cosa fa

Risorse del cluster (pod, deployment, service, ingress, secret…), release e catalogo Helm, terminale integrato,
shell nei pod, port-forward, monitoraggio di CPU e memoria, Prometheus e Grafana, una chat con Claude che legge
il cluster, e la gestione di cluster kind ed EKS/AKS/GKE.

## Sviluppo

### Requisiti sul Mac

- **Node.js 20 o successivo** (`brew install node`)
- **Xcode Command Line Tools** (`xcode-select --install`): servono per compilare il terminale (`node-pty`)
- Per usare l'app: `kubectl`, e a seconda dei casi `helm`, `kind`, `aws`, `az`, `kubelogin`, `gcloud`
  (l'app li cerca in `/opt/homebrew/bin` e `/usr/local/bin`; da *Impostazioni → Cluster, kind e CLI* puoi installarli)

## Provarla senza creare il dmg

```bash
npm install
npm start
```

## Creare il .dmg

```bash
npm install
npm run dist
```

Il file `KubeDesk-1.0.0*.dmg` compare nella cartella `dist/`. Viene creato per l'architettura del Mac
su cui lo compili (Apple Silicon o Intel).

### Primo avvio (app non firmata)

L'app non è firmata con un certificato Apple Developer, quindi macOS la blocca al primo avvio:

1. Trascina **KubeDesk** in *Applicazioni*.
2. Tasto destro sull'app → **Apri** → **Apri**.
3. Se macOS dice che l'app è "danneggiata", esegui una volta:
   ```bash
   xattr -cr /Applications/KubeDesk.app
   ```

Per distribuirla senza questi passaggi serve un account Apple Developer: imposta `mac.identity`
in `package.json` e la notarizzazione di electron-builder.

## Compilare per Linux con Docker

Il `Dockerfile` compila AppImage e `.deb` dentro un container, senza installare Node.js o altri strumenti:

```bash
docker build --target out --output dist-linux .
```

I pacchetti compaiono in `dist-linux/`. Su un Mac con chip Apple ottieni pacchetti arm64; per quelli x64
aggiungi `--platform linux/amd64` (più lento, perché emulato).

Senza Docker, su una macchina Linux: `npm install && npm run dist:linux`.

## Chat con Claude

Fuori dall'app Claude la chat usa una **chiave API Anthropic** (console.anthropic.com):
apri la chat, premi **Chiave API** e incollala. La chiave resta solo sul Mac, cifrata con il portachiavi
di macOS; le richieste sono a carico di chi la usa. Il modello si può cambiare nella stessa finestra.

## Pubblicarla su GitHub

Il workflow `.github/workflows/release.yml` compila su GitHub il `.dmg` per Mac Apple Silicon (`macos-15`)
e Intel (`macos-15-intel`) e l'AppImage e il `.deb` per Linux (`ubuntu-latest`), e lo pubblica nelle *Releases* ogni volta che fai push di un tag `v…`.
I file hanno nomi fissi (`KubeDesk-arm64.dmg`, `KubeDesk-x64.dmg`), così i pulsanti in cima a questo README
scaricano sempre l'ultima versione.

### Nuova versione

```bash
git add .
git commit -m "Descrizione delle modifiche"
npm version patch          # 1.0.1 → 1.0.2: aggiorna package.json, fa il commit e crea il tag
git push --follow-tags     # parte la compilazione (circa 10 minuti)
gh run watch
```

`npm version minor` passa a 1.1.0, `npm version major` a 2.0.0. Usa sempre `npm version`: il numero nel
`package.json` e quello del tag devono coincidere.

### Link

| Cosa | Link |
|---|---|
| Ultima versione | `https://github.com/Fedege98/kubedesk/releases/latest` |
| Versione precisa | `https://github.com/Fedege98/kubedesk/releases/tag/v1.0.1` |
| Download diretto di una versione | `https://github.com/Fedege98/kubedesk/releases/download/v1.0.1/KubeDesk-arm64.dmg` |
| Tutte le versioni | `https://github.com/Fedege98/kubedesk/releases` |

### Se la compilazione fallisce

```bash
gh run list                  # elenco delle compilazioni
gh run view --log-failed     # errore dell'ultima compilazione fallita
```

Dopo aver corretto e caricato il codice, ricrea il tag per ripartire (esempio con v1.0.1):

```bash
git tag -d v1.0.1 && git push origin :refs/tags/v1.0.1
git tag v1.0.1 && git push origin v1.0.1
```

Il workflow usa Python 3.11: `node-gyp`, che compila il terminale (`node-pty`), ha bisogno del modulo
`distutils`, rimosso da Python 3.12.

## Struttura

| File | Contenuto |
|---|---|
| `app/index.html` | Tutta l'interfaccia (la stessa pagina dell'app dentro Claude) |
| `preload.js` | Ponte tra la pagina e il sistema: espone `window.claude.use("desktop" \| "sample")` |
| `main.js` | Processo principale: comandi, terminale, file, menu, chiamate all'API di Anthropic |
| `scripts/copy-vendor.js` | Copia xterm in `app/vendor` dopo `npm install` |
| `build/icon.png` | Icona dell'app |

## Se `npm install` fallisce su node-pty

- **`ModuleNotFoundError: No module named 'distutils'`**: il tuo Python è 3.12 o successivo. Installa setuptools
  (`pip3 install setuptools`) oppure usa Python 3.11:
  ```bash
  brew install python@3.11
  npm_config_python=$(brew --prefix python@3.11)/bin/python3.11 npm install
  ```
- **Errori di compilazione (make, clang)**: installa gli Xcode Command Line Tools con `xcode-select --install`.
- Se l'errore persiste, prova la versione più recente: `npm install node-pty@latest`.

## Licenza

KubeDesk è distribuito con la [PolyForm Noncommercial License 1.0.0](LICENSE).

- **Gratis** per uso personale, studio, ricerca, progetti hobbistici e per organizzazioni no-profit,
  scuole, università ed enti pubblici.
- **Uso commerciale** (anche solo l'uso all'interno di un'azienda, la vendita o l'inclusione in un prodotto
  o servizio a pagamento): serve una licenza commerciale separata. Contattami tramite
  [GitHub](https://github.com/Fedege98).

Le versioni fino alla 1.0.2 erano state pubblicate con licenza MIT e restano utilizzabili con quei termini.
