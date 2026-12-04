<p align="center"><img src="build/icon.png" width="128" alt="KubeDesk"></p>

<h1 align="center">KubeDesk</h1>

<p align="center">Console desktop per macOS, Linux e Windows (con WSL2) per gestire cluster Kubernetes: kind, EKS, AKS, GKE o qualsiasi kubeconfig.</p>

<p align="center">
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-arm64.dmg"><img src="https://img.shields.io/badge/Scarica_per_Mac-Apple_Silicon-111214?style=for-the-badge&logo=apple&logoColor=white" alt="Scarica per Mac con chip Apple"></a>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.dmg"><img src="https://img.shields.io/badge/Scarica_per_Mac-Intel-5d6066?style=for-the-badge&logo=apple&logoColor=white" alt="Scarica per Mac Intel"></a>
  <br>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.AppImage"><img src="https://img.shields.io/badge/Scarica_per_Linux-AppImage-ff4f00?style=for-the-badge&logo=linux&logoColor=white" alt="Scarica per Linux (AppImage)"></a>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.deb"><img src="https://img.shields.io/badge/Scarica_per_Linux-.deb-ff4f00?style=for-the-badge&logo=debian&logoColor=white" alt="Scarica per Linux (.deb)"></a>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-Setup-x64.exe"><img src="https://img.shields.io/badge/Scarica_per_Windows-WSL2-0078d4?style=for-the-badge&logo=windows&logoColor=white" alt="Scarica per Windows (richiede WSL2)"></a>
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

### Windows (con WSL2)

Su Windows KubeDesk esegue kubectl, helm, kind e il terminale **dentro WSL2**, il Linux integrato in Windows.

1. Se non hai WSL2: apri PowerShell come amministratore, esegui `wsl --install` e riavvia. Poi apri **Ubuntu** dal
   menu Start una volta per creare l'utente.
2. Dentro WSL installa le CLI che ti servono (almeno `kubectl`) e metti il kubeconfig in `~/.kube/config` di WSL.
   Per i cluster kind serve Docker: Docker Desktop con l'integrazione WSL attiva, oppure Docker installato in WSL.
3. Scarica ed esegui `KubeDesk-Setup-x64.exe`. L'app non è firmata: se compare "Windows ha protetto il PC",
   scegli *Ulteriori informazioni* → *Esegui comunque*.

Se hai più distribuzioni WSL, scegli quella da usare in *Impostazioni → Cluster, kind e CLI → WSL*.
I port-forward restano raggiungibili da Windows su `localhost`, grazie all'inoltro delle porte di WSL2.

## Cosa fa

- **Cluster:** panoramica, nodi, namespace, eventi e risorse custom (CRD) con le colonne definite dalla CRD.
  Le tabelle si aggiornano in tempo reale (`kubectl get --watch`) e reggono anche migliaia di elementi.
- **Workload, rete, configurazione:** pod, deployment, statefulset, daemonset, job, cronjob, service, ingress,
  configmap, secret, PVC e PV, con YAML (e differenze prima di applicare), describe, log, shell nei pod.
- **Helm:** release, valori, upgrade, cronologia e rollback; catalogo con repository e installazione.
- **Monitoraggio:** uso di CPU e memoria per nodo, namespace e pod; Prometheus con query PromQL e grafici; Grafana.
- **AI:** chat che legge il cluster in sola lettura e propone le modifiche come comandi da approvare (per `apply`
  mostra le differenze); **Diagnostica** in un clic sui pod e deployment con problemi; **Spiega** su eventi e YAML;
  oscuramento automatico di password, token e chiavi. Funziona con Claude o con un modello locale tramite Ollama.
- **Sviluppo locale:** cluster kind con registry locale, metrics-server e porte 80/443; **Build e deploy** da una
  cartella con Dockerfile al cluster in un clic; port-forward salvati che si riconnettono da soli.
- **Sicurezza:** contesti di produzione evidenziati, con conferma scrivendo il nome del contesto; modalità
  **sola lettura** per contesto; registro di ogni modifica in `~/.kubedesk/audit.log`.
- **Cloud:** aggiunta guidata di cluster EKS, AKS e GKE e installazione delle CLI.
- **Terminale** integrato a schede e avviso quando esce una nuova versione.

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

Per Windows, su un PC Windows con Node.js, Python 3.11 e gli strumenti di compilazione di Visual Studio:
`npm install && npm run dist:win` (l'installer esce in `dist/KubeDesk-Setup-x64.exe`).

## Chat e modelli AI

Nell'app desktop, dalla chat premi **Modello AI** e scegli:

- **Claude (API Anthropic):** incolla una chiave API creata su platform.claude.com → Settings → API keys. La chiave
  resta solo sul computer, cifrata; le richieste sono a carico di chi la usa.
- **Modello locale (Ollama):** con [Ollama](https://ollama.com) avviato, scegli un modello installato. I dati del
  cluster non escono dal computer. Serve un modello che supporti gli strumenti (tool calling).

Prima di inviare qualcosa al modello, l'app oscura password, token, chiavi private e credenziali negli URL
(disattivabile in *Impostazioni → Sicurezza*). Il contenuto dei Secret non viene mai letto dalla chat.

## Pubblicarla su GitHub

Il workflow `.github/workflows/release.yml` compila su GitHub il `.dmg` per Mac Apple Silicon (`macos-15`)
e Intel (`macos-15-intel`), l'AppImage e il `.deb` per Linux (`ubuntu-latest`) e l'installer per Windows (`windows-2022`, perché il runner `windows-latest` ha Visual Studio 2026 e il node-gyp attuale non lo riconosce), e lo pubblica nelle *Releases* ogni volta che fai push di un tag `v…`.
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

### Firma e notarizzazione Apple (opzionale)

Senza firma, al primo avvio macOS chiede di aprire l'app con tasto destro → Apri. Con un account Apple Developer
il workflow firma e notarizza da solo i `.dmg`: aggiungi questi segreti in *Settings → Secrets and variables →
Actions* del repository:

| Segreto | Contenuto |
|---|---|
| `MAC_CERT_P12` | Il certificato "Developer ID Application" esportato in `.p12`, codificato in base64 (`base64 -i cert.p12 \| pbcopy`) |
| `MAC_CERT_PASSWORD` | La password scelta durante l'esportazione del `.p12` |
| `APPLE_ID` | L'Apple ID dell'account sviluppatore |
| `APPLE_APP_SPECIFIC_PASSWORD` | Una password specifica per app, da appleid.apple.com |
| `APPLE_TEAM_ID` | Il Team ID dell'account sviluppatore |

Se i segreti non ci sono, il workflow continua a produrre `.dmg` non firmati.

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
