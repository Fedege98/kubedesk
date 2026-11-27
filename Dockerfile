# Compila KubeDesk per Linux (AppImage e .deb) dentro un container, senza installare nulla sul computer.
#
#   docker build --target out --output dist-linux .
#
# I pacchetti finiscono nella cartella dist-linux/.
# Per i Mac ARM (Apple Silicon) aggiungi --platform linux/amd64 se vuoi i pacchetti x64,
# oppure lascialo così per ottenere i pacchetti arm64.

FROM node:22-bookworm AS build

# Strumenti per compilare node-pty (il terminale): Python con distutils, make, g++
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-distutils make g++ \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Prima le dipendenze, così Docker le riusa se cambia solo il codice
COPY package.json package-lock.json ./
COPY scripts ./scripts
COPY app ./app
RUN npm ci

COPY . .
RUN npx electron-builder --linux AppImage deb --publish never

# Stadio finale: contiene solo i pacchetti, da estrarre con --output
FROM scratch AS out
COPY --from=build /app/dist/*.AppImage /app/dist/*.deb /
