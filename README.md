<p align="center"><img src="build/icon.png" width="128" alt="KubeDesk"></p>

<h1 align="center">KubeDesk</h1>

<p align="center">Console desktop per macOS per gestire cluster Kubernetes: kind, EKS, AKS, GKE o qualsiasi kubeconfig.</p>

<p align="center">
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-arm64.dmg"><img src="https://img.shields.io/badge/Scarica_per_Mac-Apple_Silicon-111214?style=for-the-badge&logo=apple&logoColor=white" alt="Scarica per Mac con chip Apple"></a>
  <a href="https://github.com/Fedege98/kubedesk/releases/latest/download/KubeDesk-x64.dmg"><img src="https://img.shields.io/badge/Scarica_per_Mac-Intel-5d6066?style=for-the-badge&logo=apple&logoColor=white" alt="Scarica per Mac Intel"></a>
</p>

<p align="center">
  <a href="https://github.com/Fedege98/kubedesk/releases/latest">Ultima versione</a> · <a href="https://github.com/Fedege98/kubedesk/releases">Tutte le versioni</a>
</p>

## Installazione

1. Scarica il `.dmg` per il tuo Mac (menu Apple → *Informazioni su questo Mac*: "Chip Apple" o "Intel").
2. Aprilo e trascina **KubeDesk** in *Applicazioni*.
3. Al primo avvio: tasto destro sull'app → **Apri** → **Apri** (l'app non è firmata da Apple).
4. Se macOS dice che è "danneggiata", esegui una volta nel Terminale: `xattr -cr /Applications/KubeDesk.app`

Per una versione precedente: `https://github.com/Fedege98/kubedesk/releases/download/v1.0.1/KubeDesk-arm64.dmg` (cambia il numero di versione).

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

## Chat con Claude

Fuori dall'app Claude la chat usa una **chiave API Anthropic** (console.anthropic.com):
apri la chat, premi **Chiave API** e incollala. La chiave resta solo sul Mac, cifrata con il portachiavi
di macOS; le richieste sono a carico di chi la usa. Il modello si può cambiare nella stessa finestra.

## Pubblicarla su GitHub

Il workflow `.github/workflows/release.yml` compila il `.dmg` per Mac Apple Silicon e Intel e lo pubblica
nelle *Releases* ogni volta che fai push di un tag `v…`.

Nuova versione:

```bash
npm version patch          # 1.0.0 → 1.0.1, crea commit e tag v1.0.1
git push --follow-tags
```

Dopo circa 10 minuti i due `.dmg` sono in `https://github.com/<utente>/kubedesk/releases/latest`.
Chi la scarica segue i passaggi di "Primo avvio".

## Struttura

| File | Contenuto |
|---|---|
| `app/index.html` | Tutta l'interfaccia (la stessa pagina dell'app dentro Claude) |
| `preload.js` | Ponte tra la pagina e il sistema: espone `window.claude.use("desktop" \| "sample")` |
| `main.js` | Processo principale: comandi, terminale, file, menu, chiamate all'API di Anthropic |
| `scripts/copy-vendor.js` | Copia xterm in `app/vendor` dopo `npm install` |
| `build/icon.png` | Icona dell'app |

## Se `npm install` fallisce su node-pty

Controlla di avere gli Xcode Command Line Tools. Se l'errore persiste, prova la versione più recente:
`npm install node-pty@latest`.
